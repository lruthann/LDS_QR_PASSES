import TelegramBot from "node-telegram-bot-api";
import { storage } from "./storage";
import { qrService } from "./qr-service";

// Conversation state types
type ConversationStep = 
  | 'REGISTER_FULLNAME' | 'REGISTER_LODGE' | 'REGISTER_PHONE'
  | 'REQUEST_CARNUMBER' | 'REQUEST_CARBRAND' | 'REQUEST_DATE';

interface ConversationState {
  step: ConversationStep;
  data: {
    fullName?: string;
    vipLodgeNumber?: string;
    phoneNumber?: string;
    carNumber?: string;
    carBrand?: string;
    passDate?: string;
  };
}

export class TelegramBotService {
  private bot: TelegramBot | null = null;
  private token: string = "";
  private conversations: Map<number, ConversationState> = new Map();

  initialize(token: string) {
    if (!token) {
      console.warn("Telegram bot token not provided, bot will not be initialized");
      return;
    }

    try {
      this.token = token;
      console.log("Initializing Telegram bot with token:", token.substring(0, 10) + "...");
      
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
      const me = await this.bot.getMe();
      console.log("Bot info:", JSON.stringify(me, null, 2));
      
      const webhookUrl = `https://${domain}/api/telegram/webhook`;
      
      await this.bot.deleteWebHook();
      await this.bot.setWebHook(webhookUrl);
      console.log(`Telegram webhook set to: ${webhookUrl}`);
      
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
      const chatId = message.chat.id;

      const conversation = this.conversations.get(chatId);
      
      // Handle commands
      if (text.startsWith('/start')) {
        this.conversations.delete(chatId);
        await this.handleStart(message);
      } else if (text.startsWith('/help')) {
        this.conversations.delete(chatId);
        await this.handleHelp(message);
      } else if (text.startsWith('/cancel')) {
        this.conversations.delete(chatId);
        await this.bot.sendMessage(chatId, "❌ Операция отменена.");
      } else if (text.startsWith('/register')) {
        await this.handleRegisterStart(message);
      } else if (text.startsWith('/request')) {
        await this.handleRequestStart(message);
      } else if (text.startsWith('/mypasses')) {
        this.conversations.delete(chatId);
        await this.handleMyPasses(message);
      } else if (conversation) {
        await this.handleConversationStep(message, conversation);
      } else {
        await this.bot.sendMessage(
          chatId,
          "Используйте команды:\n/register - Регистрация\n/request - Запрос пропуска\n/mypasses - Мои пропуска\n/help - Справка"
        );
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
      `📋 *Система управления пропусками*\n\n` +
      `*Команды:*\n` +
      `/register - Регистрация в системе\n` +
      `Бот попросит вас ввести ФИО, номер VIP-ложи и телефон\n\n` +
      `/request - Запросить пропуск на автомобиль\n` +
      `Бот пошагово спросит: гос. номер → марку авто → дату\n` +
      `ФИО и телефон берутся из вашей регистрации\n\n` +
      `/mypasses - Просмотреть ваши пропуска\n\n` +
      `/cancel - Отменить текущую операцию\n\n` +
      `*Ограничения:*\n` +
      `• Максимум 2 пропуска на одну дату\n` +
      `• Один автомобиль = один пропуск на дату`,
      { parse_mode: 'Markdown' }
    );
  }

  // Registration flow
  private async handleRegisterStart(msg: TelegramBot.Message) {
    if (!this.bot) return;

    const chatId = msg.chat.id;
    const telegramId = `@${msg.from?.username || msg.from?.id}`;

    try {
      const existing = await storage.getUserByTelegramId(telegramId);
      if (existing) {
        await this.bot.sendMessage(chatId, "Вы уже зарегистрированы!");
        return;
      }

      this.conversations.set(chatId, {
        step: 'REGISTER_FULLNAME',
        data: {
          // Store telegram ID for later use
          phoneNumber: telegramId  // Temporarily store telegram ID here
        }
      });

      await this.bot.sendMessage(chatId, "👤 Введите ваше ФИО:");
    } catch (error) {
      console.error("Register start error:", error);
      await this.bot.sendMessage(chatId, "❌ Ошибка. Попробуйте снова.");
    }
  }

  // Request pass flow
  private async handleRequestStart(msg: TelegramBot.Message) {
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

      this.conversations.set(chatId, {
        step: 'REQUEST_CARNUMBER',
        data: {}
      });

      await this.bot.sendMessage(chatId, "🚗 Введите государственный номер автомобиля:");
    } catch (error) {
      console.error("Request start error:", error);
      await this.bot.sendMessage(chatId, "❌ Ошибка. Попробуйте снова.");
    }
  }

  // Handle conversation steps
  private async handleConversationStep(msg: TelegramBot.Message, conversation: ConversationState) {
    if (!this.bot) return;

    const chatId = msg.chat.id;
    const text = msg.text?.trim() || "";

    if (!text) {
      await this.bot.sendMessage(chatId, "❌ Пожалуйста, введите корректные данные.");
      return;
    }

    switch (conversation.step) {
      case 'REGISTER_FULLNAME':
        await this.handleRegisterFullName(chatId, text, conversation);
        break;
      case 'REGISTER_LODGE':
        await this.handleRegisterLodge(chatId, text, conversation);
        break;
      case 'REGISTER_PHONE':
        await this.handleRegisterPhone(chatId, text, conversation, msg);
        break;
      case 'REQUEST_CARNUMBER':
        await this.handleRequestCarNumber(chatId, text, conversation, msg);
        break;
      case 'REQUEST_CARBRAND':
        await this.handleRequestCarBrand(chatId, text, conversation);
        break;
      case 'REQUEST_DATE':
        await this.handleRequestDate(chatId, text, conversation, msg);
        break;
    }
  }

  // Registration step handlers
  private async handleRegisterFullName(chatId: number, text: string, conversation: ConversationState) {
    if (!this.bot) return;

    conversation.data.fullName = text;
    conversation.step = 'REGISTER_LODGE';
    
    await this.bot.sendMessage(chatId, "🏢 Введите номер вашей VIP-ложи (например, VIP-01):");
  }

  private async handleRegisterLodge(chatId: number, text: string, conversation: ConversationState) {
    if (!this.bot) return;

    conversation.data.vipLodgeNumber = text;
    conversation.step = 'REGISTER_PHONE';
    
    await this.bot.sendMessage(chatId, "📱 Введите ваш номер телефона (например, +7 999 123-45-67):");
  }

  private async handleRegisterPhone(chatId: number, text: string, conversation: ConversationState, msg: TelegramBot.Message) {
    if (!this.bot) return;

    const phone = text;
    const telegramId = `@${msg.from?.username || msg.from?.id}`;
    const userData = conversation.data;
    
    try {
      await storage.createUser({
        fullName: userData.fullName!,
        telegramId,
        vipLodgeNumber: userData.vipLodgeNumber!,
        phoneNumber: phone,
        role: "user",
      });

      await this.bot.sendMessage(
        chatId,
        `✅ Регистрация успешна!\n\n` +
        `Имя: ${userData.fullName}\n` +
        `VIP-ложа: ${userData.vipLodgeNumber}\n` +
        `Телефон: ${phone}\n\n` +
        `Теперь вы можете запросить пропуск с помощью /request`
      );

      this.conversations.delete(chatId);
    } catch (error) {
      console.error("Registration completion error:", error);
      await this.bot.sendMessage(chatId, "❌ Ошибка регистрации. Попробуйте /register снова.");
      this.conversations.delete(chatId);
    }
  }

  // Request pass step handlers
  private async handleRequestCarNumber(chatId: number, text: string, conversation: ConversationState, msg: TelegramBot.Message) {
    if (!this.bot) return;

    // Validate car number
    const hasDigit = /\d/.test(text);
    if (!hasDigit) {
      await this.bot.sendMessage(
        chatId,
        "❌ Гос. номер должен содержать цифры. Попробуйте снова:"
      );
      return;
    }

    conversation.data.carNumber = text;
    conversation.step = 'REQUEST_CARBRAND';
    
    await this.bot.sendMessage(chatId, "🚙 Введите марку автомобиля (например, Toyota Camry):");
  }

  private async handleRequestCarBrand(chatId: number, text: string, conversation: ConversationState) {
    if (!this.bot) return;

    // Validate car brand
    const brandHasTooManyDigits = (text.match(/\d/g) || []).length > 2;
    if (brandHasTooManyDigits) {
      await this.bot.sendMessage(
        chatId,
        "❌ Марка автомобиля не может содержать номер. Попробуйте снова:"
      );
      return;
    }

    conversation.data.carBrand = text;
    conversation.step = 'REQUEST_DATE';
    
    await this.bot.sendMessage(chatId, "📅 Введите дату пропуска (формат: ГГГГ-ММ-ДД, например 2025-11-01):");
  }

  private async handleRequestDate(chatId: number, text: string, conversation: ConversationState, msg: TelegramBot.Message) {
    if (!this.bot) return;

    const telegramId = `@${msg.from?.username || msg.from?.id}`;
    
    try {
      const user = await storage.getUserByTelegramId(telegramId);
      if (!user) {
        await this.bot.sendMessage(chatId, "❌ Пользователь не найден. Используйте /register");
        this.conversations.delete(chatId);
        return;
      }

      const passDate = text;
      
      // Validate date format (YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(passDate)) {
        await this.bot.sendMessage(
          chatId,
          "❌ Неверный формат даты. Используйте ГГГГ-ММ-ДД (например, 2025-11-01):"
        );
        return;
      }
      
      // Validate date is valid
      const dateObj = new Date(passDate);
      if (isNaN(dateObj.getTime())) {
        await this.bot.sendMessage(
          chatId,
          "❌ Указана некорректная дата. Попробуйте снова (например, 2025-11-01):"
        );
        return;
      }

      const { carNumber, carBrand } = conversation.data;

      // Check for duplicate pass
      const duplicatePass = await storage.getDuplicatePassRequest(carNumber!, passDate);
      if (duplicatePass) {
        await this.bot.sendMessage(
          chatId,
          "❌ Пропуск для этого автомобиля на указанную дату уже существует."
        );
        this.conversations.delete(chatId);
        return;
      }

      // Check 2 passes limit
      const passCount = await storage.getPassCountByUserAndDate(user.id, passDate);
      if (passCount >= 2) {
        await this.bot.sendMessage(
          chatId,
          "❌ Вы уже запросили 2 пропуска на эту дату. Достигнут максимальный лимит."
        );
        this.conversations.delete(chatId);
        return;
      }

      // Create pass using user data from registration
      const qrData = await qrService.generateQRCode(user.id);
      
      const pass = await storage.createPassRequest({
        userId: user.id,
        fullName: user.fullName,
        carNumber: carNumber!,
        carBrand: carBrand!,
        ownerPhone: user.phoneNumber,
        passDate,
        qrCode: qrData.code,
        status: "approved",
      } as any);

      // Get pass number
      const userPassesOnDate = await storage.getPassesByUserAndDate(user.id, passDate);
      const passNumber = userPassesOnDate.findIndex(p => p.id === pass.id) + 1;

      // Format filename
      const [year, month, day] = passDate.split('-');
      const formattedDate = `${day}${month}${year.slice(2)}`;
      const lodgeNum = user.vipLodgeNumber.toString().padStart(2, '0');
      const passNum = passNumber.toString().padStart(2, '0');
      const filename = `propusk_${lodgeNum}_${passNum}_${formattedDate}.pdf`;

      const { pdfService } = await import("./pdf-service");
      const pdfBuffer = await pdfService.generatePassPDF(pass);

      await this.bot.sendMessage(
        chatId,
        `✅ Пропуск одобрен!\n\n` +
        `Гос. номер: ${carNumber}\n` +
        `Автомобиль: ${carBrand}\n` +
        `Дата: ${passDate}\n\n` +
        `Ваш пропуск с QR-кодом во вложении ниже.`
      );

      await this.bot.sendDocument(chatId, pdfBuffer, {}, {
        filename,
        contentType: 'application/pdf',
      });

      this.conversations.delete(chatId);
    } catch (error) {
      console.error("Pass creation error:", error);
      await this.bot.sendMessage(chatId, "❌ Не удалось создать пропуск. Попробуйте /request снова.");
      this.conversations.delete(chatId);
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
        await this.bot.sendMessage(chatId, "У вас пока нет пропусков.");
        return;
      }

      const statusMap: Record<string, string> = {
        'pending': '⏳ Ожидание',
        'approved': '✅ Одобрен',
        'rejected': '❌ Отклонен',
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
      await this.bot.sendMessage(chatId, "❌ Не удалось получить пропуска.");
    }
  }

  getBot() {
    return this.bot;
  }
}

export const telegramBotService = new TelegramBotService();
