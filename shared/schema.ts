import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fullName: text("full_name").notNull(),
  telegramId: text("telegram_id").notNull().unique(),
  vipLodgeNumber: text("vip_lodge_number").notNull(),
  phoneNumber: text("phone_number").notNull().default(""),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const passRequests = pgTable("pass_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  fullName: text("full_name").notNull(),
  carNumber: text("car_number").notNull(),
  carBrand: text("car_brand").notNull(),
  ownerPhone: text("owner_phone").notNull(),
  passDate: text("pass_date").notNull(),
  status: text("status").notNull().default("approved"),
  qrCode: text("qr_code").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const usedPasses = pgTable("used_passes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  passId: varchar("pass_id").notNull().references(() => passRequests.id),
  usedAt: timestamp("used_at").notNull().defaultNow(),
  verifiedBy: text("verified_by"),
});

export const controllers = pgTable("controllers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertPassRequestSchema = createInsertSchema(passRequests)
  .omit({
    id: true,
    createdAt: true,
    qrCode: true,
    status: true,
  })
  .refine(
    (data) => /\d/.test(data.carNumber),
    {
      message: "Гос. номер должен содержать хотя бы одну цифру",
      path: ["carNumber"],
    }
  )
  .refine(
    (data) => (data.carBrand.match(/\d/g) || []).length <= 2,
    {
      message: "Марка автомобиля не может содержать номер. Проверьте порядок полей",
      path: ["carBrand"],
    }
  );

export const insertUsedPassSchema = createInsertSchema(usedPasses).omit({
  id: true,
  usedAt: true,
});

export const insertControllerSchema = createInsertSchema(controllers).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertPassRequest = z.infer<typeof insertPassRequestSchema>;
export type PassRequest = typeof passRequests.$inferSelect;
export type InsertUsedPass = z.infer<typeof insertUsedPassSchema>;
export type UsedPass = typeof usedPasses.$inferSelect;
export type InsertController = z.infer<typeof insertControllerSchema>;
export type Controller = typeof controllers.$inferSelect;
