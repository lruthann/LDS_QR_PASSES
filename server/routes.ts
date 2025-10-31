import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { qrService } from "./qr-service";
import { telegramBotService } from "./telegram-bot";
import { insertUserSchema, insertPassRequestSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcryptjs";

const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (req.session?.isAdmin) {
    return next();
  }
  return res.status(401).json({ error: "Необходима авторизация" });
};

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { password } = req.body;
      const adminPassword = process.env.ADMIN_QR_PASSWORD;

      if (!adminPassword) {
        return res.status(500).json({ error: "Пароль администратора не настроен" });
      }

      if (password === adminPassword) {
        req.session.isAdmin = true;
        return res.json({ success: true });
      }

      return res.status(401).json({ error: "Неверный пароль" });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ error: "Ошибка входа" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Ошибка выхода" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/status", async (req, res) => {
    res.json({ isAuthenticated: req.session?.isAdmin === true });
  });

  app.get("/api/users", requireAuth, async (_req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      const usersWithPassCounts = await Promise.all(
        allUsers.map(async (user) => {
          const passes = await storage.getPassRequestsByUserId(user.id);
          const { password, ...userWithoutPassword } = user;
          return {
            ...userWithoutPassword,
            passesCount: passes.length,
          };
        })
      );
      res.json(usersWithPassCounts);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Ошибка загрузки пользователей" });
    }
  });

  app.post("/api/users", requireAuth, async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      // Validate role-specific required fields
      if (validatedData.role === "user") {
        if (!validatedData.telegramId || !validatedData.vipLodgeNumber || !validatedData.phoneNumber) {
          return res.status(400).json({ 
            error: "Для пользователя требуется Telegram ID, номер ВИП ложи и телефон" 
          });
        }
      } else if (validatedData.role === "controller" || validatedData.role === "admin") {
        if (!validatedData.username || !validatedData.password) {
          return res.status(400).json({ 
            error: "Для контролера/администратора требуется логин и пароль" 
          });
        }
      }
      
      // Check for duplicate telegram ID if provided
      if (validatedData.telegramId) {
        const existing = await storage.getUserByTelegramId(validatedData.telegramId);
        if (existing) {
          return res.status(409).json({ error: "Пользователь с таким Telegram ID уже существует" });
        }
      }

      // Check for duplicate username if provided
      if (validatedData.username) {
        const existing = await storage.getUserByUsername(validatedData.username);
        if (existing) {
          return res.status(409).json({ error: "Пользователь с таким логином уже существует" });
        }
      }

      // Hash password for controllers and admins
      if (validatedData.password) {
        const hashedPassword = await bcrypt.hash(validatedData.password, 10);
        validatedData.password = hashedPassword;
      }

      const user = await storage.createUser(validatedData);
      
      // Don't return password in response
      const { password, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Неверные данные", details: error.errors });
      }
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Ошибка создания пользователя" });
    }
  });

  app.delete("/api/users/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteUser(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ error: "Ошибка удаления пользователя" });
    }
  });

  app.get("/api/passes", requireAuth, async (_req, res) => {
    try {
      const passes = await storage.getAllPassRequests();
      res.json(passes);
    } catch (error) {
      console.error("Error fetching passes:", error);
      res.status(500).json({ error: "Ошибка загрузки пропусков" });
    }
  });

  app.get("/api/passes/:id", requireAuth, async (req, res) => {
    try {
      const pass = await storage.getPassRequest(req.params.id);
      if (!pass) {
        return res.status(404).json({ error: "Пропуск не найден" });
      }
      res.json(pass);
    } catch (error) {
      console.error("Error fetching pass:", error);
      res.status(500).json({ error: "Ошибка загрузки пропуска" });
    }
  });

  app.post("/api/passes", requireAuth, async (req, res) => {
    try {
      const validatedData = insertPassRequestSchema.parse(req.body);
      
      // Check for duplicate pass request (same car on same date, regardless of user)
      const duplicatePass = await storage.getDuplicatePassRequest(
        validatedData.carNumber,
        validatedData.passDate
      );
      
      if (duplicatePass) {
        return res.status(400).json({ 
          error: "Пропуск для этого автомобиля на указанную дату уже существует" 
        });
      }
      
      // Check for 2 passes per date limit
      const passCount = await storage.getPassCountByUserAndDate(
        validatedData.userId,
        validatedData.passDate
      );
      
      if (passCount >= 2) {
        return res.status(400).json({ 
          error: "Достигнут лимит: максимум 2 пропуска на одну дату" 
        });
      }

      const qrData = await qrService.generateQRCode(validatedData.userId);
      
      const pass = await storage.createPassRequest({
        ...validatedData,
        qrCode: qrData.code,
      } as any);

      res.status(201).json({
        ...pass,
        qrCodeDataUrl: qrData.dataUrl,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Неверные данные", details: error.errors });
      }
      console.error("Error creating pass:", error);
      res.status(500).json({ error: "Ошибка создания пропуска" });
    }
  });

  app.delete("/api/passes/:id", requireAuth, async (req, res) => {
    try {
      const pass = await storage.getPassRequest(req.params.id);
      if (!pass) {
        return res.status(404).json({ error: "Пропуск не найден" });
      }

      await storage.deletePassRequest(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting pass:", error);
      res.status(500).json({ error: "Ошибка удаления пропуска" });
    }
  });

  app.get("/api/verify/:qrCode", async (req, res) => {
    try {
      const code = req.params.qrCode;
      
      // Try to find by QR code first
      let pass = await storage.getPassRequestByQRCode(code);
      
      // If not found, try to find by pass ID
      if (!pass) {
        pass = await storage.getPassRequest(code);
      }
      
      if (!pass) {
        return res.json({
          isValid: false,
          message: "Пропуск не найден",
        });
      }

      const isUsed = await storage.isPassUsed(pass.id);
      
      if (isUsed) {
        return res.json({
          isValid: false,
          message: "Пропуск уже использован",
        });
      }

      res.json({
        isValid: true,
        pass: {
          id: pass.id,
          carNumber: pass.carNumber,
          carBrand: pass.carBrand,
          fullName: pass.fullName,
          passDate: pass.passDate,
        },
      });
    } catch (error) {
      console.error("Error verifying pass:", error);
      res.status(500).json({ error: "Ошибка проверки пропуска" });
    }
  });

  app.post("/api/verify/:qrCode/use", async (req, res) => {
    try {
      console.log("=== MARKING PASS AS USED ===");
      console.log("QR Code:", req.params.qrCode);
      console.log("Request body:", req.body);
      
      const code = req.params.qrCode;
      
      // Try to find by QR code first
      let pass = await storage.getPassRequestByQRCode(code);
      
      // If not found, try to find by pass ID
      if (!pass) {
        pass = await storage.getPassRequest(code);
      }
      
      console.log("Pass found:", pass ? `Yes (ID: ${pass.id})` : "No");
      
      if (!pass) {
        console.log("ERROR: Pass not found for code:", code);
        return res.status(404).json({ error: "Пропуск не найден" });
      }

      const isUsed = await storage.isPassUsed(pass.id);
      
      console.log("Is pass already used:", isUsed);
      
      if (isUsed) {
        return res.status(400).json({ error: "Пропуск уже использован" });
      }

      const verifiedBy = req.body.verifiedBy || req.headers['user-agent'];
      console.log("Verified by:", verifiedBy);
      
      const usedPass = await storage.markPassAsUsed(pass.id, verifiedBy);
      
      console.log("Pass marked as used successfully");
      res.json(usedPass);
    } catch (error) {
      console.error("Error marking pass as used:", error);
      res.status(500).json({ error: "Ошибка отметки пропуска" });
    }
  });

  app.get("/api/stats", requireAuth, async (_req, res) => {
    try {
      const allPasses = await storage.getAllPassRequests();
      const allUsers = await storage.getAllUsers();
      const allUsedPasses = await storage.getAllUsedPasses();
      
      const today = new Date().toISOString().split('T')[0];
      const todayPasses = allPasses.filter(p => p.passDate === today);

      res.json({
        totalPasses: allPasses.length,
        activeToday: todayPasses.length,
        usedPasses: allUsedPasses.length,
        totalUsers: allUsers.length,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Ошибка загрузки статистики" });
    }
  });

  app.get("/api/export/passes", requireAuth, async (_req, res) => {
    try {
      const passes = await storage.getAllPassRequests();
      
      const statusMap: Record<string, string> = {
        'pending': 'ожидает',
        'approved': 'одобрен',
        'rejected': 'отклонён',
        'used': 'использован'
      };
      
      const csv = [
        'ID,QR-код,ID пользователя,ФИО,Гос. номер,Марка авто,Телефон,Дата,Статус,Создан',
        ...passes.map(p => 
          `"${p.id}","${p.qrCode}","${p.userId}","${p.fullName}","${p.carNumber}","${p.carBrand}","${p.ownerPhone}","${p.passDate}","${statusMap[p.status] || p.status}","${p.createdAt}"`
        )
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename=propuski.csv');
      res.send('\ufeff' + csv); // UTF-8 BOM for Excel
    } catch (error) {
      console.error("Error exporting passes:", error);
      res.status(500).json({ error: "Ошибка экспорта пропусков" });
    }
  });

  app.get("/api/export/users", requireAuth, async (_req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      const usersWithPassCounts = await Promise.all(
        allUsers.map(async (user) => {
          const passes = await storage.getPassRequestsByUserId(user.id);
          const { password, ...userWithoutPassword } = user;
          return {
            ...userWithoutPassword,
            passesCount: passes.length,
          };
        })
      );
      
      const roleMap: Record<string, string> = {
        'admin': 'администратор',
        'user': 'пользователь'
      };
      
      const csv = [
        'ID,ФИО,Telegram ID,VIP-ложа,Роль,Количество пропусков,Создан',
        ...usersWithPassCounts.map(u => 
          `"${u.id}","${u.fullName}","${u.telegramId}","${u.vipLodgeNumber}","${roleMap[u.role] || u.role}","${u.passesCount}","${u.createdAt}"`
        )
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename=polzovateli.csv');
      res.send('\ufeff' + csv); // UTF-8 BOM for Excel
    } catch (error) {
      console.error("Error exporting users:", error);
      res.status(500).json({ error: "Ошибка экспорта пользователей" });
    }
  });

  app.get("/api/passes/:id/download", requireAuth, async (req, res) => {
    try {
      const pass = await storage.getPassRequest(req.params.id);
      if (!pass) {
        return res.status(404).json({ error: "Пропуск не найден" });
      }

      // Get user data for lodge number
      const user = await storage.getUser(pass.userId);
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }

      // Get all passes for this user on this date to determine pass number
      const userPassesOnDate = await storage.getPassesByUserAndDate(pass.userId, pass.passDate);
      const passNumber = userPassesOnDate.findIndex(p => p.id === pass.id) + 1;

      // Format date as DDMMYY
      const [year, month, day] = pass.passDate.split('-');
      const formattedDate = `${day}${month}${year.slice(2)}`;

      // Format filename: propusk_[lodge]_[passNum]_[date]
      const lodgeNum = (user.vipLodgeNumber || '00').toString().padStart(2, '0');
      const passNum = passNumber.toString().padStart(2, '0');
      const filename = `propusk_${lodgeNum}_${passNum}_${formattedDate}.pdf`;

      const { pdfService } = await import("./pdf-service");
      const pdfBuffer = await pdfService.generatePassPDF(pass);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ error: "Ошибка генерации PDF" });
    }
  });

  app.post("/api/telegram/webhook", async (req, res) => {
    try {
      console.log("Telegram webhook received:", JSON.stringify(req.body).substring(0, 100));
      await telegramBotService.handleWebhookUpdate(req.body);
      res.sendStatus(200);
    } catch (error) {
      console.error("Error handling Telegram webhook:", error);
      res.sendStatus(500);
    }
  });

  // Controller authentication
  const requireController = (req: Request, res: Response, next: NextFunction) => {
    if (req.session?.controllerId) {
      return next();
    }
    return res.status(401).json({ error: "Необходима авторизация контролера" });
  };

  app.post("/api/controller/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: "Введите имя пользователя и пароль" });
      }

      const user = await storage.getUserByUsername(username);
      
      if (!user || !user.password) {
        return res.status(401).json({ error: "Неверное имя пользователя или пароль" });
      }

      // Verify password using bcrypt
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        return res.status(401).json({ error: "Неверное имя пользователя или пароль" });
      }

      // Check if user is controller or admin
      if (user.role !== 'controller' && user.role !== 'admin') {
        return res.status(403).json({ error: "Доступ запрещен. Необходима роль контролера или администратора" });
      }

      req.session.controllerId = user.id;
      req.session.controllerName = user.fullName;
      
      return res.json({ 
        success: true,
        controller: {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          role: user.role
        }
      });
    } catch (error) {
      console.error("Controller login error:", error);
      return res.status(500).json({ error: "Ошибка входа" });
    }
  });

  app.post("/api/controller/logout", async (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Ошибка выхода" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/controller/status", async (req, res) => {
    if (req.session?.controllerId) {
      return res.json({ 
        isAuthenticated: true,
        controller: {
          id: req.session.controllerId,
          fullName: req.session.controllerName
        }
      });
    }
    res.json({ isAuthenticated: false });
  });

  const httpServer = createServer(app);

  return httpServer;
}
