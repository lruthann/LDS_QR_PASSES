import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { telegramBotService } from "./telegram-bot";

const app = express();

// Trust proxy for proper HTTPS detection in production
if (process.env.NODE_ENV === "production") {
  app.set('trust proxy', 1);
}

declare module "express-session" {
  interface SessionData {
    isAdmin: boolean;
  }
}

app.use(
  session({
    secret: process.env.SESSION_SECRET || "development-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  })
);

if (process.env.TELEGRAM_LDS_PASS_BOT_TOKEN) {
  telegramBotService.initialize(process.env.TELEGRAM_LDS_PASS_BOT_TOKEN);
}

declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, async () => {
    log(`serving on port ${port}`);
    
    // Setup Telegram webhook after server starts
    if (process.env.TELEGRAM_LDS_PASS_BOT_TOKEN) {
      // Get domain - REPLIT_DOMAINS works in both dev and production
      const domains = process.env.REPLIT_DOMAINS || process.env.REPLIT_DEV_DOMAIN;
      const domain = domains?.split(',')[0]; // Use first domain if multiple
      
      if (domain) {
        setTimeout(async () => {
          try {
            log(`Setting up Telegram webhook for domain: ${domain}`);
            await telegramBotService.setupWebhook(domain);
          } catch (error) {
            log(`Failed to setup Telegram webhook: ${error}`);
          }
        }, 2000);
      } else {
        log('⚠️  No domain found for Telegram webhook.');
      }
    }
  });
})();
