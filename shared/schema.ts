import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  isPremium: boolean("is_premium").default(false),
  premiumExpiresAt: timestamp("premium_expires_at"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const tempEmails = pgTable("temp_emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  email: text("email").notNull().unique(),
  customName: text("custom_name"), // For premium users
  expiresAt: timestamp("expires_at").notNull(),
  isActive: boolean("is_active").default(true),
  extensionsUsed: integer("extensions_used").default(0),
  maxExtensions: integer("max_extensions").default(2),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const emails = pgTable("emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tempEmailId: varchar("temp_email_id").notNull(),
  fromAddress: text("from_address").notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(), // Encrypted in production
  isRead: boolean("is_read").default(false),
  receivedAt: timestamp("received_at").default(sql`now()`),
});

export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  amount: integer("amount").notNull(), // in cents
  currency: text("currency").default("USD"),
  planType: text("plan_type").notNull(), // "monthly" or "yearly"
  paymentProvider: text("payment_provider").default("uddoktapay"),
  paymentId: text("payment_id"),
  status: text("status").default("pending"), // pending, completed, failed
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const adViews = pgTable("ad_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tempEmailId: varchar("temp_email_id").notNull(),
  ipAddress: text("ip_address"),
  viewedAt: timestamp("viewed_at").default(sql`now()`),
});

export const rateLimits = pgTable("rate_limits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ipAddress: text("ip_address").notNull(),
  emailsGenerated: integer("emails_generated").default(0),
  resetAt: timestamp("reset_at").notNull(),
});

// Relations
export const userRelations = relations(users, ({ many }) => ({
  tempEmails: many(tempEmails),
  payments: many(payments),
}));

export const tempEmailRelations = relations(tempEmails, ({ one, many }) => ({
  user: one(users, { fields: [tempEmails.userId], references: [users.id] }),
  emails: many(emails),
  adViews: many(adViews),
}));

export const emailRelations = relations(emails, ({ one }) => ({
  tempEmail: one(tempEmails, { fields: [emails.tempEmailId], references: [tempEmails.id] }),
}));

export const paymentRelations = relations(payments, ({ one }) => ({
  user: one(users, { fields: [payments.userId], references: [users.id] }),
}));

export const adViewRelations = relations(adViews, ({ one }) => ({
  tempEmail: one(tempEmails, { fields: [adViews.tempEmailId], references: [tempEmails.id] }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertTempEmailSchema = createInsertSchema(tempEmails).omit({
  id: true,
  createdAt: true,
});

export const insertEmailSchema = createInsertSchema(emails).omit({
  id: true,
  receivedAt: true,
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
});

export const insertAdViewSchema = createInsertSchema(adViews).omit({
  id: true,
  viewedAt: true,
});

export const insertRateLimitSchema = createInsertSchema(rateLimits).omit({
  id: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type TempEmail = typeof tempEmails.$inferSelect;
export type InsertTempEmail = z.infer<typeof insertTempEmailSchema>;
export type Email = typeof emails.$inferSelect;
export type InsertEmail = z.infer<typeof insertEmailSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type AdView = typeof adViews.$inferSelect;
export type InsertAdView = z.infer<typeof insertAdViewSchema>;
export type RateLimit = typeof rateLimits.$inferSelect;
export type InsertRateLimit = z.infer<typeof insertRateLimitSchema>;
