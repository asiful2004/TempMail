import { 
  users, 
  tempEmails, 
  emails, 
  payments, 
  adViews, 
  rateLimits,
  type User, 
  type InsertUser,
  type TempEmail,
  type InsertTempEmail,
  type Email,
  type InsertEmail,
  type Payment,
  type InsertPayment,
  type AdView,
  type InsertAdView,
  type RateLimit,
  type InsertRateLimit
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gt, count, sql } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;

  // TempEmail methods
  createTempEmail(tempEmail: InsertTempEmail): Promise<TempEmail>;
  getTempEmail(id: string): Promise<TempEmail | undefined>;
  getTempEmailByAddress(email: string): Promise<TempEmail | undefined>;
  getUserActiveTempEmails(userId?: string, ipAddress?: string): Promise<TempEmail[]>;
  updateTempEmail(id: string, updates: Partial<TempEmail>): Promise<TempEmail | undefined>;
  expireTempEmail(id: string): Promise<void>;
  cleanupExpiredEmails(): Promise<void>;

  // Email methods
  createEmail(email: InsertEmail): Promise<Email>;
  getEmailsByTempEmailId(tempEmailId: string): Promise<Email[]>;
  markEmailAsRead(id: string): Promise<Email | undefined>;

  // Payment methods
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: string, updates: Partial<Payment>): Promise<Payment | undefined>;
  getUserPayments(userId: string): Promise<Payment[]>;

  // Ad views
  createAdView(adView: InsertAdView): Promise<AdView>;
  getAdViewsCount(tempEmailId: string): Promise<number>;

  // Rate limiting
  getRateLimit(ipAddress: string): Promise<RateLimit | undefined>;
  updateRateLimit(ipAddress: string, updates: Partial<RateLimit>): Promise<RateLimit>;
  createRateLimit(rateLimit: InsertRateLimit): Promise<RateLimit>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  // TempEmail methods
  async createTempEmail(tempEmail: InsertTempEmail): Promise<TempEmail> {
    const [email] = await db.insert(tempEmails).values(tempEmail).returning();
    return email;
  }

  async getTempEmail(id: string): Promise<TempEmail | undefined> {
    const [email] = await db.select().from(tempEmails).where(eq(tempEmails.id, id));
    return email || undefined;
  }

  async getTempEmailByAddress(email: string): Promise<TempEmail | undefined> {
    const [tempEmail] = await db.select().from(tempEmails).where(eq(tempEmails.email, email));
    return tempEmail || undefined;
  }

  async getUserActiveTempEmails(userId?: string, ipAddress?: string): Promise<TempEmail[]> {
    const baseConditions = [
      eq(tempEmails.isActive, true),
      gt(tempEmails.expiresAt, new Date())
    ];

    if (userId) {
      baseConditions.push(eq(tempEmails.userId, userId));
    }

    return await db.select().from(tempEmails)
      .where(and(...baseConditions))
      .orderBy(desc(tempEmails.createdAt));
  }

  async updateTempEmail(id: string, updates: Partial<TempEmail>): Promise<TempEmail | undefined> {
    const [email] = await db.update(tempEmails).set(updates).where(eq(tempEmails.id, id)).returning();
    return email || undefined;
  }

  async expireTempEmail(id: string): Promise<void> {
    await db.update(tempEmails).set({ isActive: false }).where(eq(tempEmails.id, id));
  }

  async cleanupExpiredEmails(): Promise<void> {
    await db.update(tempEmails)
      .set({ isActive: false })
      .where(and(
        eq(tempEmails.isActive, true),
        sql`${tempEmails.expiresAt} < NOW()`
      ));
  }

  // Email methods
  async createEmail(email: InsertEmail): Promise<Email> {
    const [newEmail] = await db.insert(emails).values(email).returning();
    return newEmail;
  }

  async getEmailsByTempEmailId(tempEmailId: string): Promise<Email[]> {
    return await db.select().from(emails)
      .where(eq(emails.tempEmailId, tempEmailId))
      .orderBy(desc(emails.receivedAt));
  }

  async markEmailAsRead(id: string): Promise<Email | undefined> {
    const [email] = await db.update(emails).set({ isRead: true }).where(eq(emails.id, id)).returning();
    return email || undefined;
  }

  // Payment methods
  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [newPayment] = await db.insert(payments).values(payment).returning();
    return newPayment;
  }

  async updatePayment(id: string, updates: Partial<Payment>): Promise<Payment | undefined> {
    const [payment] = await db.update(payments).set(updates).where(eq(payments.id, id)).returning();
    return payment || undefined;
  }

  async getUserPayments(userId: string): Promise<Payment[]> {
    return await db.select().from(payments)
      .where(eq(payments.userId, userId))
      .orderBy(desc(payments.createdAt));
  }

  // Ad views
  async createAdView(adView: InsertAdView): Promise<AdView> {
    const [view] = await db.insert(adViews).values(adView).returning();
    return view;
  }

  async getAdViewsCount(tempEmailId: string): Promise<number> {
    const [result] = await db.select({ count: count() })
      .from(adViews)
      .where(eq(adViews.tempEmailId, tempEmailId));
    return result.count;
  }

  // Rate limiting
  async getRateLimit(ipAddress: string): Promise<RateLimit | undefined> {
    const [rateLimit] = await db.select().from(rateLimits).where(eq(rateLimits.ipAddress, ipAddress));
    return rateLimit || undefined;
  }

  async updateRateLimit(ipAddress: string, updates: Partial<RateLimit>): Promise<RateLimit> {
    const [rateLimit] = await db.update(rateLimits).set(updates).where(eq(rateLimits.ipAddress, ipAddress)).returning();
    return rateLimit;
  }

  async createRateLimit(rateLimit: InsertRateLimit): Promise<RateLimit> {
    const [newRateLimit] = await db.insert(rateLimits).values(rateLimit).returning();
    return newRateLimit;
  }
}

export const storage = new DatabaseStorage();
