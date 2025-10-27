import TelegramBot from "node-telegram-bot-api";
import { storage } from "./storage";
import { qrService } from "./qr-service";
import { pdfService } from "./pdf-service";

export class TelegramBotService {
  private bot: TelegramBot | null = null;
  private token: string = "";

  initialize(token: string) {
    if (!token) {
      console.warn("Telegram bot token not provided, bot will not be initialized");
      return;
    }

    try {
      this.token = token;
      console.log("Initializing Telegram bot with token:", token.substring(0, 10) + "...");
      
      // Use webhook instead of polling for Replit
      this.bot = new TelegramBot(token);

      console.log("Telegram bot initialized successfully (webhook mode)");
    } catch (error) {
      console.error("Failed to initialize Telegram bot:", error);
    }
  }

  async setupWebhook(domain: string) {
    if (!this.bot || !this.token) {
      console.warn("Bot not initialized, cannot setup webhook");
      return;
    }

    try {
      // First check if bot is working
      const me = await this.bot.getMe();
      console.log("Bot info:", JSON.stringify(me, null, 2));
      
      const webhookUrl = `https://${domain}/api/telegram/webhook`;
      
      // Delete existing webhook first
      await this.bot.deleteWebHook();
      
      // Set new webhook
      await this.bot.setWebHook(webhookUrl);
      console.log(`Telegram webhook set to: ${webhookUrl}`);
      
      // Verify webhook info
      const info = await this.bot.getWebHookInfo();
      console.log("Webhook info:", JSON.stringify(info, null, 2));
      
      if (info.last_error_message) {
        console.error("❌ Webhook error:", info.last_error_message);
      }
    } catch (error) {
      console.error("Failed to setup webhook:", error);
    }
  }

  async handleWebhookUpdate(update: any) {
    if (!this.bot) return;

    try {
      const message = update.message;
      if (!message) return;

      console.log(`Telegram message from ${message.from?.username || message.from?.id}: ${message.text}`);

      const text = message.text || "";

      if (text.startsWith('/start')) {
        await this.handleStart(message);
      } else if (text.startsWith('/help')) {
        await this.handleHelp(message);
      } else if (text.startsWith('/register')) {
        await this.handleRegister(message);
      } else if (text.startsWith('/request')) {
        await this.handleRequestPass(message);
      } else if (text.startsWith('/mypasses')) {
        await this.handleMyPasses(message);
      }
    } catch (error) {
      console.error("Error handling webhook update:", error);
    }
  }

  private async handleStart(msg: TelegramBot.Message) {
    if (!this.bot) return;

    const chatId = msg.chat.id;
    await this.bot.sendMessage(
      chatId,
      `Welcome to Vehicle Pass Management System!\n\n` +
      `Available commands:\n` +
      `/register - Register as a new user\n` +
      `/request - Request a new vehicle pass\n` +
      `/mypasses - View your passes\n` +
      `/help - Show this help message`
    );
  }

  private async handleHelp(msg: TelegramBot.Message) {
    if (!this.bot) return;

    const chatId = msg.chat.id;
    await this.bot.sendMessage(
      chatId,
      `Vehicle Pass Management System\n\n` +
      `Commands:\n` +
      `/register - Register with your full name and VIP lodge number\n` +
      `Format: /register Full Name, VIP-XX\n\n` +
      `/request - Request a new vehicle pass\n` +
      `Format: /request Full Name, License Plate, Car Brand, Phone, YYYY-MM-DD\n` +
      `Example: /request Ivan Petrov, ABC 1234, Toyota Camry, +7 999 123-45-67, 2025-10-25\n\n` +
      `/mypasses - View all your passes\n\n` +
      `Note: You can request maximum 2 passes per date.`
    );
  }

  private async handleRegister(msg: TelegramBot.Message) {
    if (!this.bot) return;

    const chatId = msg.chat.id;
    const text = msg.text || "";
    const parts = text.replace("/register", "").trim().split(",").map(p => p.trim());

    if (parts.length < 2) {
      await this.bot.sendMessage(
        chatId,
        `Invalid format. Please use:\n/register Full Name, VIP-XX`
      );
      return;
    }

    const [fullName, vipLodgeNumber] = parts;
    const telegramId = `@${msg.from?.username || msg.from?.id}`;

    try {
      const existing = await storage.getUserByTelegramId(telegramId);
      if (existing) {
        await this.bot.sendMessage(chatId, "You are already registered!");
        return;
      }

      const user = await storage.createUser({
        fullName,
        telegramId,
        vipLodgeNumber,
        role: "user",
      });

      await this.bot.sendMessage(
        chatId,
        `✅ Registration successful!\n\nName: ${user.fullName}\nVIP Lodge: ${user.vipLodgeNumber}\n\nYou can now request vehicle passes using /request`
      );
    } catch (error) {
      console.error("Registration error:", error);
      await this.bot.sendMessage(chatId, "❌ Registration failed. Please try again.");
    }
  }

  private async handleRequestPass(msg: TelegramBot.Message) {
    if (!this.bot) return;

    const chatId = msg.chat.id;
    const text = msg.text || "";
    const parts = text.replace("/request", "").trim().split(",").map(p => p.trim());

    if (parts.length < 5) {
      await this.bot.sendMessage(
        chatId,
        `Invalid format. Please use:\n/request Full Name, License Plate, Car Brand, Phone, YYYY-MM-DD\n\nExample:\n/request Ivan Petrov, ABC 1234, Toyota Camry, +7 999 123-45-67, 2025-10-25`
      );
      return;
    }

    const [fullName, carNumber, carBrand, ownerPhone, passDate] = parts;
    const telegramId = `@${msg.from?.username || msg.from?.id}`;

    try {
      const user = await storage.getUserByTelegramId(telegramId);
      if (!user) {
        await this.bot.sendMessage(
          chatId,
          "❌ You need to register first. Use /register"
        );
        return;
      }

      const passCount = await storage.getPassCountByUserAndDate(user.id, passDate);
      if (passCount >= 2) {
        await this.bot.sendMessage(
          chatId,
          "❌ You have already requested 2 passes for this date. Maximum limit reached."
        );
        return;
      }

      const qrData = await qrService.generateQRCode(user.id);
      
      const pass = await storage.createPassRequest({
        userId: user.id,
        fullName,
        carNumber,
        carBrand,
        ownerPhone,
        passDate,
        qrCode: qrData.code,
        status: "approved",
      } as any);

      const pdfBuffer = await pdfService.generatePassPDF(pass);

      await this.bot.sendMessage(
        chatId,
        `✅ Pass approved!\n\nLicense Plate: ${carNumber}\nCar: ${carBrand}\nDate: ${passDate}\n\nYour pass is attached below.`
      );

      await this.bot.sendDocument(chatId, pdfBuffer, {}, {
        filename: `pass-${carNumber}.pdf`,
        contentType: 'application/pdf',
      });

    } catch (error) {
      console.error("Pass request error:", error);
      await this.bot.sendMessage(chatId, "❌ Failed to create pass. Please try again.");
    }
  }

  private async handleMyPasses(msg: TelegramBot.Message) {
    if (!this.bot) return;

    const chatId = msg.chat.id;
    const telegramId = `@${msg.from?.username || msg.from?.id}`;

    try {
      const user = await storage.getUserByTelegramId(telegramId);
      if (!user) {
        await this.bot.sendMessage(
          chatId,
          "❌ You need to register first. Use /register"
        );
        return;
      }

      const passes = await storage.getPassRequestsByUserId(user.id);

      if (passes.length === 0) {
        await this.bot.sendMessage(chatId, "You don't have any passes yet. Use /request to create one.");
        return;
      }

      const passList = passes.map((p, i) => 
        `${i + 1}. ${p.carNumber} - ${p.carBrand}\n   Date: ${p.passDate}\n   Status: ${p.status}`
      ).join('\n\n');

      await this.bot.sendMessage(
        chatId,
        `Your passes:\n\n${passList}`
      );
    } catch (error) {
      console.error("My passes error:", error);
      await this.bot.sendMessage(chatId, "❌ Failed to fetch passes. Please try again.");
    }
  }
}

export const telegramBotService = new TelegramBotService();
