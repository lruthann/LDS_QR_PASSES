import TelegramBot from "node-telegram-bot-api";
import { storage } from "./storage";
import { qrService } from "./qr-service";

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
      `Добро пожаловать в систему управления пропусками!\n\n` +
      `Доступные команды:\n` +
      `/register - Регистрация нового пользователя\n` +
      `/request - Запросить пропуск на автомобиль\n` +
      `/mypasses - Просмотреть мои пропуска\n` +
      `/help - Показать справку`
    );
  }

  private async handleHelp(msg: TelegramBot.Message) {
    if (!this.bot) return;

    const chatId = msg.chat.id;
    await this.bot.sendMessage(
      chatId,
      `Система управления пропусками\n\n` +
      `Команды:\n` +
      `/register - Регистрация с указанием ФИО и номера VIP-ложи\n` +
      `Формат: /register ФИО, VIP-XX\n\n` +
      `/request - Запрос пропуска на автомобиль\n` +
      `Формат: /request ФИО, Гос. номер, Марка авто, Телефон, ГГГГ-ММ-ДД\n` +
      `Пример: /request Иван Петров, А123БВ, Toyota Camry, +7 999 123-45-67, 2025-10-25\n\n` +
      `/mypasses - Просмотр всех моих пропусков\n\n` +
      `Примечание: Вы можете запросить максимум 2 пропуска на одну дату.`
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
        `Неверный формат. Используйте:\n/register ФИО, VIP-XX`
      );
      return;
    }

    const [fullName, vipLodgeNumber] = parts;
    const telegramId = `@${msg.from?.username || msg.from?.id}`;

    try {
      const existing = await storage.getUserByTelegramId(telegramId);
      if (existing) {
        await this.bot.sendMessage(chatId, "Вы уже зарегистрированы!");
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
        `✅ Регистрация успешна!\n\nИмя: ${user.fullName}\nVIP-ложа: ${user.vipLodgeNumber}\n\nТеперь вы можете запросить пропуск с помощью /request`
      );
    } catch (error) {
      console.error("Registration error:", error);
      await this.bot.sendMessage(chatId, "❌ Ошибка регистрации. Пожалуйста, попробуйте снова.");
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
        `Неверный формат. Используйте:\n/request ФИО, Гос. номер, Марка авто, Телефон, ГГГГ-ММ-ДД\n\nПример:\n/request Иван Петров, А123БВ, Toyota Camry, +7 999 123-45-67, 2025-10-25`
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
          "❌ Сначала необходимо зарегистрироваться. Используйте /register"
        );
        return;
      }

      // Validate car number format (must contain at least one digit)
      const hasDigit = /\d/.test(carNumber);
      if (!hasDigit) {
        await this.bot.sendMessage(
          chatId,
          "❌ Неверный формат гос. номера. Номер автомобиля должен содержать цифры.\n\nПроверьте порядок полей:\n/request ФИО, Гос. номер, Марка авто, Телефон, ГГГГ-ММ-ДД"
        );
        return;
      }

      // Validate car brand format (should not be just numbers or license plate pattern)
      const brandHasTooManyDigits = (carBrand.match(/\d/g) || []).length > 2;
      if (brandHasTooManyDigits) {
        await this.bot.sendMessage(
          chatId,
          "❌ Неверный формат марки автомобиля. Похоже, вы указали гос. номер вместо марки.\n\nПроверьте порядок полей:\n/request ФИО, Гос. номер, Марка авто, Телефон, ГГГГ-ММ-ДД"
        );
        return;
      }

      // Check for duplicate pass request (same car on same date)
      const duplicatePass = await storage.getDuplicatePassRequest(carNumber, passDate);
      if (duplicatePass) {
        await this.bot.sendMessage(
          chatId,
          "❌ Пропуск для этого автомобиля на указанную дату уже существует. Один автомобиль не может получить два пропуска на одну дату."
        );
        return;
      }

      // Check for 2 passes per date limit
      const passCount = await storage.getPassCountByUserAndDate(user.id, passDate);
      if (passCount >= 2) {
        await this.bot.sendMessage(
          chatId,
          "❌ Вы уже запросили 2 пропуска на эту дату. Достигнут максимальный лимит."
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

      // Get all passes for this user on this date to determine pass number
      const userPassesOnDate = await storage.getPassesByUserAndDate(user.id, passDate);
      const passNumber = userPassesOnDate.findIndex(p => p.id === pass.id) + 1;

      // Format date as DDMMYY
      const [year, month, day] = passDate.split('-');
      const formattedDate = `${day}${month}${year.slice(2)}`;

      // Format filename: propusk_[lodge]_[passNum]_[date]
      const lodgeNum = user.vipLodgeNumber.toString().padStart(2, '0');
      const passNum = passNumber.toString().padStart(2, '0');
      const filename = `propusk_${lodgeNum}_${passNum}_${formattedDate}.pdf`;

      const { pdfService } = await import("./pdf-service");
      const pdfBuffer = await pdfService.generatePassPDF(pass);

      await this.bot.sendMessage(
        chatId,
        `✅ Пропуск одобрен!\n\nГос. номер: ${carNumber}\nАвтомобиль: ${carBrand}\nДата: ${passDate}\n\nВаш пропуск с QR-кодом во вложении ниже.`
      );

      await this.bot.sendDocument(chatId, pdfBuffer, {}, {
        filename: filename,
        contentType: 'application/pdf',
      });

    } catch (error) {
      console.error("Pass request error:", error);
      await this.bot.sendMessage(chatId, "❌ Не удалось создать пропуск. Пожалуйста, попробуйте снова.");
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
          "❌ Сначала необходимо зарегистрироваться. Используйте /register"
        );
        return;
      }

      const passes = await storage.getPassRequestsByUserId(user.id);

      if (passes.length === 0) {
        await this.bot.sendMessage(chatId, "У вас пока нет пропусков. Используйте /request для создания пропуска.");
        return;
      }

      const statusMap: Record<string, string> = {
        'pending': 'ожидает',
        'approved': 'одобрен',
        'rejected': 'отклонён',
        'used': 'использован'
      };

      const passList = passes.map((p, i) => 
        `${i + 1}. ${p.carNumber} - ${p.carBrand}\n   Дата: ${p.passDate}\n   Статус: ${statusMap[p.status] || p.status}`
      ).join('\n\n');

      await this.bot.sendMessage(
        chatId,
        `Ваши пропуска:\n\n${passList}`
      );
    } catch (error) {
      console.error("My passes error:", error);
      await this.bot.sendMessage(chatId, "❌ Не удалось получить пропуска. Пожалуйста, попробуйте снова.");
    }
  }
}

export const telegramBotService = new TelegramBotService();
