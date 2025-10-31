import { type User, type InsertUser, type PassRequest, type InsertPassRequest, type UsedPass, type InsertUsedPass, type Controller, type InsertController } from "@shared/schema";
import { users, passRequests, usedPasses, controllers } from "@shared/schema";
import { db } from "./db";
import { eq, and, sql } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByTelegramId(telegramId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  deleteUser(id: string): Promise<void>;
  
  createPassRequest(pass: InsertPassRequest): Promise<PassRequest>;
  getPassRequest(id: string): Promise<PassRequest | undefined>;
  getPassRequestByQRCode(qrCode: string): Promise<PassRequest | undefined>;
  getDuplicatePassRequest(carNumber: string, passDate: string): Promise<PassRequest | undefined>;
  getAllPassRequests(): Promise<PassRequest[]>;
  getPassRequestsByUserId(userId: string): Promise<PassRequest[]>;
  getPassRequestsByDate(date: string): Promise<PassRequest[]>;
  getPassCountByUserAndDate(userId: string, date: string): Promise<number>;
  getPassesByUserAndDate(userId: string, date: string): Promise<PassRequest[]>;
  deletePassRequest(id: string): Promise<void>;
  
  markPassAsUsed(passId: string, verifiedBy?: string): Promise<UsedPass>;
  isPassUsed(passId: string): Promise<boolean>;
  getAllUsedPasses(): Promise<UsedPass[]>;
  
  createController(controller: InsertController): Promise<Controller>;
  getControllerByUsername(username: string): Promise<Controller | undefined>;
  getAllControllers(): Promise<Controller[]>;
  deleteController(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByTelegramId(telegramId: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.telegramId, telegramId)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async createPassRequest(insertPass: Omit<InsertPassRequest, 'qrCode'> & { qrCode: string, status?: string }): Promise<PassRequest> {
    const result = await db.insert(passRequests).values(insertPass as any).returning();
    return result[0];
  }

  async getPassRequest(id: string): Promise<PassRequest | undefined> {
    const result = await db.select().from(passRequests).where(eq(passRequests.id, id)).limit(1);
    return result[0];
  }

  async getPassRequestByQRCode(qrCode: string): Promise<PassRequest | undefined> {
    const result = await db.select().from(passRequests).where(eq(passRequests.qrCode, qrCode)).limit(1);
    return result[0];
  }

  async getDuplicatePassRequest(carNumber: string, passDate: string): Promise<PassRequest | undefined> {
    // Check by first 6 characters of car number (without region code)
    const carNumberPrefix = carNumber.substring(0, 6).toLowerCase();
    
    const allPassesOnDate = await db
      .select()
      .from(passRequests)
      .where(eq(passRequests.passDate, passDate));
    
    // Find any pass where first 6 characters match
    const duplicate = allPassesOnDate.find(pass => 
      pass.carNumber.substring(0, 6).toLowerCase() === carNumberPrefix
    );
    
    return duplicate;
  }

  async getAllPassRequests(): Promise<PassRequest[]> {
    return await db.select().from(passRequests);
  }

  async getPassRequestsByUserId(userId: string): Promise<PassRequest[]> {
    return await db.select().from(passRequests).where(eq(passRequests.userId, userId));
  }

  async getPassRequestsByDate(date: string): Promise<PassRequest[]> {
    return await db.select().from(passRequests).where(eq(passRequests.passDate, date));
  }

  async getPassCountByUserAndDate(userId: string, date: string): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(passRequests)
      .where(and(eq(passRequests.userId, userId), eq(passRequests.passDate, date)));
    return Number(result[0]?.count || 0);
  }

  async getPassesByUserAndDate(userId: string, date: string): Promise<PassRequest[]> {
    return await db
      .select()
      .from(passRequests)
      .where(and(eq(passRequests.userId, userId), eq(passRequests.passDate, date)));
  }

  async deletePassRequest(id: string): Promise<void> {
    // First delete any used_passes records that reference this pass
    await db.delete(usedPasses).where(eq(usedPasses.passId, id));
    // Then delete the pass request itself
    await db.delete(passRequests).where(eq(passRequests.id, id));
  }

  async markPassAsUsed(passId: string, verifiedBy?: string): Promise<UsedPass> {
    const result = await db.insert(usedPasses).values({ passId, verifiedBy }).returning();
    return result[0];
  }

  async isPassUsed(passId: string): Promise<boolean> {
    const result = await db.select().from(usedPasses).where(eq(usedPasses.passId, passId)).limit(1);
    return result.length > 0;
  }

  async getAllUsedPasses(): Promise<UsedPass[]> {
    return await db.select().from(usedPasses);
  }

  async createController(insertController: InsertController): Promise<Controller> {
    const result = await db.insert(controllers).values(insertController).returning();
    return result[0];
  }

  async getControllerByUsername(username: string): Promise<Controller | undefined> {
    const result = await db.select().from(controllers).where(eq(controllers.username, username)).limit(1);
    return result[0];
  }

  async getAllControllers(): Promise<Controller[]> {
    return await db.select().from(controllers);
  }

  async deleteController(id: string): Promise<void> {
    await db.delete(controllers).where(eq(controllers.id, id));
  }
}

export const storage = new DatabaseStorage();
