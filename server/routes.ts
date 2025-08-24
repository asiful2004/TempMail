import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { insertUserSchema, insertTempEmailSchema, insertEmailSchema, insertPaymentSchema } from "@shared/schema";
import { z } from "zod";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

// Extend Express Request interface
interface AuthRequest extends Request {
  user?: {
    userId: string;
    username: string;
  };
  rateLimit?: {
    ipAddress: string;
    emailsGenerated: number;
    resetAt: Date;
  };
}

// Middleware for JWT authentication
function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
}

// Rate limiting middleware
async function checkRateLimit(req: AuthRequest, res: Response, next: NextFunction) {
  const ip = req.ip || req.connection.remoteAddress || '';
  const now = new Date();

  let rateLimit = await storage.getRateLimit(ip);
  
  if (!rateLimit || rateLimit.resetAt < now) {
    // Create or reset rate limit
    const resetAt = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now
    if (rateLimit) {
      rateLimit = await storage.updateRateLimit(ip, { emailsGenerated: 0, resetAt });
    } else {
      rateLimit = await storage.createRateLimit({ ipAddress: ip, emailsGenerated: 0, resetAt });
    }
  }

  // Check if limit exceeded - More generous limits for better UX
  // Free users: 20 emails per hour, Premium users: unlimited
  const userId = req.headers.authorization && req.user ? req.user.userId : null;
  const user = userId ? await storage.getUser(userId) : null;
  const emailLimit = user?.isPremium ? 1000 : 20; // Effectively unlimited for premium
  
  if ((rateLimit.emailsGenerated || 0) >= emailLimit) {
    return res.status(429).json({ 
      error: `Rate limit exceeded. ${user?.isPremium ? 'Please contact support.' : 'Free users can generate up to 20 emails per hour.'} Try again later.`,
      resetAt: rateLimit.resetAt
    });
  }

  req.rateLimit = rateLimit;
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth routes
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const data = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(data.username) || await storage.getUserByEmail(data.email);
      if (existingUser) {
        return res.status(400).json({ error: "User already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(data.password, 10);
      
      const user = await storage.createUser({
        ...data,
        password: hashedPassword
      });

      const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET);
      
      res.json({ 
        user: { id: user.id, username: user.username, email: user.email, isPremium: user.isPremium },
        token 
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(400).json({ error: "Invalid registration data" });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      
      const user = await storage.getUserByUsername(username);
      if (!user || !await bcrypt.compare(password, user.password)) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET);
      
      res.json({ 
        user: { id: user.id, username: user.username, email: user.email, isPremium: user.isPremium },
        token 
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.get('/api/auth/me', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUser(req.user!.userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      res.json({ 
        user: { id: user.id, username: user.username, email: user.email, isPremium: user.isPremium }
      });
    } catch (error) {
      console.error('Auth me error:', error);
      res.status(500).json({ error: "Failed to get user" });
    }
  });

  // Temp email routes - Generate new temporary email
  app.post('/api/temp-emails/generate', checkRateLimit, async (req: AuthRequest, res: Response) => {
    try {
      const ip = req.ip || req.connection.remoteAddress || '';
      const userId = req.headers.authorization && req.user ? req.user.userId : null;
      const user = userId ? await storage.getUser(userId) : null;
      
      // Get current active emails
      const activeEmails = await storage.getUserActiveTempEmails(userId, ip);
      
      // For FREE users: Only 1 active email allowed (delete previous)
      if (!user || !user.isPremium) {
        // Delete all existing active emails for free users
        for (const email of activeEmails) {
          await storage.expireTempEmail(email.id);
        }
      } else {
        // For PREMIUM users: Maximum 5 active emails
        if (activeEmails.length >= 5) {
          return res.status(400).json({ 
            error: "Maximum active emails reached. Premium users can have up to 5 active emails." 
          });
        }
      }

      // Generate random email with aronode.com domain
      const randomString = Math.random().toString(36).substring(2, 8);
      const domain = process.env.DOMAIN || "aronode.com";
      const emailAddress = `temp_${randomString}@${domain}`;
      
      // Email duration: Free users get 10 minutes, premium users get 24 hours
      const durationMinutes = user?.isPremium ? (24 * 60) : 10;
      const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);

      const tempEmail = await storage.createTempEmail({
        userId,
        email: emailAddress,
        expiresAt,
        extensionsUsed: 0,
        maxExtensions: user?.isPremium ? 5 : 2 // Premium: 5 extensions, Free: 2 extensions
      });

      // Update rate limit counter
      if (req.rateLimit) {
        await storage.updateRateLimit(req.rateLimit.ipAddress, {
          emailsGenerated: (req.rateLimit.emailsGenerated || 0) + 1
        });
      }

      res.json(tempEmail);
    } catch (error) {
      console.error('Generate email error:', error);
      res.status(500).json({ error: "Failed to generate email" });
    }
  });

  app.post('/api/temp-emails/custom', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const { customName } = req.body;
      
      const user = await storage.getUser(req.user!.userId);
      if (!user?.isPremium) {
        return res.status(403).json({ error: "Premium subscription required" });
      }

      // Check if custom name is available
      const domain = process.env.DOMAIN || "aronode.com";
      const emailAddress = `${customName}@${domain}`;
      const existing = await storage.getTempEmailByAddress(emailAddress);
      if (existing && existing.isActive) {
        return res.status(400).json({ error: "Email address already in use" });
      }

      // Check premium user email limit (5 active emails)
      const activeEmails = await storage.getUserActiveTempEmails(req.user!.userId);
      if (activeEmails.length >= 5) {
        return res.status(400).json({ error: "Maximum active emails reached (5)" });
      }

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      const tempEmail = await storage.createTempEmail({
        userId: req.user!.userId,
        email: emailAddress,
        customName,
        expiresAt,
        extensionsUsed: 0,
        maxExtensions: 5
      });

      res.json(tempEmail);
    } catch (error) {
      console.error('Custom email error:', error);
      res.status(500).json({ error: "Failed to create custom email" });
    }
  });

  app.get('/api/temp-emails/active', async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.headers.authorization ? req.user?.userId : null;
      const ip = req.ip || req.connection.remoteAddress;
      
      const activeEmails = await storage.getUserActiveTempEmails(userId, userId ? undefined : ip);
      res.json(activeEmails);
    } catch (error) {
      console.error('Get active emails error:', error);
      res.status(500).json({ error: "Failed to get active emails" });
    }
  });

  app.post('/api/temp-emails/:id/extend', async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const ip = req.ip || req.connection.remoteAddress;
      
      const tempEmail = await storage.getTempEmail(id);
      if (!tempEmail || !tempEmail.isActive) {
        return res.status(404).json({ error: "Email not found" });
      }

      if ((tempEmail.extensionsUsed || 0) >= (tempEmail.maxExtensions || 2)) {
        return res.status(400).json({ error: "Maximum extensions reached" });
      }

      // Create ad view record
      await storage.createAdView({
        tempEmailId: id,
        ipAddress: ip
      });

      // Extend by 10 minutes for free users, 12 hours for premium
      const extensionMinutes = tempEmail.userId ? (12 * 60) : 10;
      const newExpiresAt = new Date(tempEmail.expiresAt.getTime() + extensionMinutes * 60 * 1000);

      const updatedEmail = await storage.updateTempEmail(id, {
        expiresAt: newExpiresAt,
        extensionsUsed: (tempEmail.extensionsUsed || 0) + 1
      });

      res.json(updatedEmail);
    } catch (error) {
      console.error('Extend email error:', error);
      res.status(500).json({ error: "Failed to extend email" });
    }
  });

  // Email routes
  app.get('/api/emails/:tempEmailId', async (req: Request, res: Response) => {
    try {
      const { tempEmailId } = req.params;
      
      const tempEmail = await storage.getTempEmail(tempEmailId);
      if (!tempEmail) {
        return res.status(404).json({ error: "Temp email not found" });
      }

      const emails = await storage.getEmailsByTempEmailId(tempEmailId);
      res.json(emails);
    } catch (error) {
      console.error('Get emails error:', error);
      res.status(500).json({ error: "Failed to get emails" });
    }
  });

  app.post('/api/emails/:tempEmailId', async (req: Request, res: Response) => {
    try {
      const { tempEmailId } = req.params;
      const emailData = insertEmailSchema.parse({
        ...req.body,
        tempEmailId
      });
      
      const tempEmail = await storage.getTempEmail(tempEmailId);
      if (!tempEmail || !tempEmail.isActive) {
        return res.status(404).json({ error: "Temp email not found or expired" });
      }

      const email = await storage.createEmail(emailData);
      res.json(email);
    } catch (error) {
      console.error('Create email error:', error);
      res.status(400).json({ error: "Failed to create email" });
    }
  });

  app.patch('/api/emails/:id/read', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const email = await storage.markEmailAsRead(id);
      
      if (!email) {
        return res.status(404).json({ error: "Email not found" });
      }
      
      res.json(email);
    } catch (error) {
      console.error('Mark email read error:', error);
      res.status(500).json({ error: "Failed to mark email as read" });
    }
  });

  // Payment routes
  app.post('/api/payments/create', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const { planType, amount } = req.body;
      
      const payment = await storage.createPayment({
        userId: req.user!.userId,
        amount: amount * 100, // Convert to cents
        planType,
        paymentProvider: "uddoktapay",
        status: "pending"
      });

      // In a real implementation, you would integrate with UddoktaPay API here
      // For now, we'll simulate the payment process
      const paymentUrl = `https://sandbox.uddoktapay.com/payment/${payment.id}`;
      
      res.json({ 
        payment,
        paymentUrl,
        message: "Redirect to UddoktaPay for payment completion"
      });
    } catch (error) {
      console.error('Create payment error:', error);
      res.status(500).json({ error: "Failed to create payment" });
    }
  });

  app.post('/api/payments/:id/complete', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status, paymentId } = req.body;
      
      const payment = await storage.updatePayment(id, {
        status,
        paymentId
      });

      if (!payment) {
        return res.status(404).json({ error: "Payment not found" });
      }

      // If payment successful, upgrade user to premium
      if (status === "completed") {
        const expiresAt = payment.planType === "yearly" 
          ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        await storage.updateUser(payment.userId, {
          isPremium: true,
          premiumExpiresAt: expiresAt
        });
      }

      res.json(payment);
    } catch (error) {
      console.error('Complete payment error:', error);
      res.status(500).json({ error: "Failed to complete payment" });
    }
  });

  // Cleanup expired emails periodically
  setInterval(async () => {
    try {
      await storage.cleanupExpiredEmails();
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  }, 60000); // Every minute

  const httpServer = createServer(app);
  return httpServer;
}
