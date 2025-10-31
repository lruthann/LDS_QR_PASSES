# Vehicle Pass Management System

## Overview

This is a fully functional automated vehicle pass management system designed for VIP lodge members. The system enables users to request single-use vehicle passes through both a Telegram bot interface and web dashboard, generates QR codes for verification, and provides an administrative interface for managing users and passes. The primary use case is controlling vehicle access to restricted areas with mobile-first verification capabilities.

**Project Status:** ✅ Completed and fully functional
- All core features implemented and tested
- Backend API fully operational
- Frontend connected to live data
- Telegram bot integration complete
- E2E tests passing

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (October 31, 2025)

### Latest Update (October 31, 2025 - 08:40)
- **Enhanced Duplicate Detection - COMPLETED**: Improved car number matching to prevent duplicates
  - Now checks by **first 6 characters** of car number (excluding region code)
  - Example: `с022кр` and `с022кр116` are now considered duplicates
  - Prevents same car base number from getting multiple passes on same date
  - Works across both admin panel and Telegram bot
  - Error message: "Пропуск для этого автомобиля на указанную дату уже существует"

### Previous Update (October 31, 2025 - 05:32)
- **Pass Deletion Feature - COMPLETED**: Administrators can now delete passes from database
  - Delete button (trash icon) added to each pass in the table
  - Confirmation dialog before deletion to prevent accidental deletions
  - Shows car number in confirmation message for clarity
  - Direct DELETE API implementation bypassing React Query for reliability
  - Automatically deletes related records from used_passes table via CASCADE
  - Page auto-refreshes after successful deletion to show updated data
  - All UI text in Russian: "Удалить пропуск?", "Вы уверены, что хотите удалить пропуск для автомобиля [номер]?"
  - Protected by admin authentication - only authenticated admins can delete
  - **Technical note**: Resolved Replit Cartographer Service Worker caching issue by implementing direct fetch API call

### Previous Update (October 31, 2025 - 03:40)
- **Fixed Duplicate Pass Detection**: Enhanced validation to prevent duplicate passes system-wide
  - Previous logic: checked duplicates only for same user + same car + same date
  - New logic: checks duplicates for same car + same date (regardless of user)
  - Prevents creating multiple passes for the same vehicle on the same date
  - Works across both admin panel and Telegram bot
  - Error message: "Пропуск для этого автомобиля на указанную дату уже существует"
  - Business rule: One vehicle can only have one pass per date, even if requested by different users

### Previous Update (October 31, 2025 - 03:20)
- **PDF Filename Format**: Implemented structured filename format for PDF passes
  - Format: `propusk_[lodge#]_[pass#]_[date].pdf`
  - Example: `propusk_01_01_311025.pdf` (lodge 01, 1st pass, October 31, 2025)
  - Lodge number: padded to 2 digits from user's vipLodgeNumber
  - Pass number: sequential number (01 or 02) for passes on the same date
  - Date format: DDMMYY (31/10/25 → 311025)
  - Applied to both web admin panel and Telegram bot
  - Fixed issue with Cyrillic characters in HTTP headers causing PDF download failures

### Previous Update (October 29, 2025 - 15:20)
- **Complete Russian Localization**: All UI text and messages now in Russian
  - Pass creation form fully translated: ФИО владельца, Гос. номер, Марка автомобиля, Телефон владельца, Дата пропуска
  - All Zod validation messages in Russian: "ФИО должно содержать минимум 2 символа", "Гос. номер обязателен", etc.
  - Toast notifications in Russian: "Пропуск создан успешно", "Ошибка создания пропуска"
  - Page titles and descriptions in Russian: "Пропуска", "Управление всеми пропусками"
  - Button labels in Russian: "Новый пропуск", "Создать пропуск", "Экспорт CSV"
  - Backend error messages in Russian: "Достигнут лимит: максимум 2 пропуска на одну дату"

- **History Cleared**: All pass request records deleted (7 records removed from database)
  - Fresh start for production use
  - Existing users (2) preserved in database

- **Admin Pass Creation**: Fully functional admin interface for creating passes
  - Form with all required fields visible in Pass Requests page
  - Automatic QR code generation on submission
  - Automatic PDF download with QR code after creation
  - Download button available for each pass in the table
  - Uses first available user ID for pass creation

### Previous Updates
- **Admin Authentication System**: Implemented secure access control for admin panel
  - Password-based authentication using ADMIN_QR_PASSWORD secret
  - Session management with express-session (24-hour cookie expiration)
  - Login page at `/login` with Russian interface
  - Protected routes with requireAuth middleware for all admin operations
  - Logout button in header to clear session
  - Auto-redirect to login for unauthenticated users
  - Public routes remain accessible: verify QR codes, Telegram webhook

- **Duplicate Pass Detection**: Added validation to prevent duplicate pass requests
  - System now checks if user already requested a pass for the same car on the same date
  - Shows clear message: "Вы уже направляли запрос на пропуск для этого автомобиля на указанную дату"
  - Applied to both Telegram bot and web API
  - Works before the 2-passes-per-date limit check

- **Simplified PDF Pass Format**: PDF now contains only QR code for scanning
  - PDF passes display only the QR code (no text labels to avoid font issues)
  - QR code is centered and large (150mm x 150mm) for easy scanning
  - CSV exports still available with full Cyrillic support for data viewing
  - Telegram bot sends PDF with QR code for verification
  - Updated `/api/passes/:id/download` endpoint to serve PDF with QR only

### Completed Implementation
1. **Database Schema**: Created PostgreSQL tables (users, pass_requests, used_passes) with proper relationships and constraints
2. **Backend Services**: 
   - Storage layer with full CRUD operations
   - QR code generation service (server-side UUID generation)
   - PDF generation service for QR-only passes (no text)
   - CSV generation service for data exports with full Cyrillic support
   - Telegram bot integration with commands: /register, /request, /mypasses, /help
3. **API Routes**: RESTful endpoints for users, passes, verification, statistics, and CSV exports
4. **Frontend Pages**: Dashboard, Pass Requests, Users, and Verify Pass pages all connected to live backend
5. **Business Logic**: 2-passes-per-date limit enforced, single-use QR codes, pass verification flow

### Key Fixes
- Fixed pass creation to generate QR codes server-side (removed client-side requirement)
- Updated validation schemas to omit auto-generated fields (qrCode, status, id, timestamps)
- Simplified PDF to show only QR code (no text) to avoid font issues with Cyrillic
- CSV exports available for viewing pass data with full Cyrillic support

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React with TypeScript (client-side rendering)
- Vite as the build tool and development server
- Wouter for client-side routing
- TanStack Query (React Query) for server state management
- shadcn/ui component library with Radix UI primitives
- Tailwind CSS for styling with Material Design principles

**Design System:**
- Material Design approach focusing on clarity and mobile accessibility
- Roboto font family for primary typography, Roboto Mono for license plates and QR codes
- New York style variant from shadcn/ui
- Custom CSS variables for theming with light/dark mode support
- Mobile-first responsive design with specific breakpoints for tablets and desktop

**Key UI Patterns:**
- Dashboard with statistics cards and recent activity tables
- Form-based pass request workflow with validation
- QR code display and verification interface
- Administrative tables for users and pass requests
- Modal dialogs for creating new records

### Backend Architecture

**Technology Stack:**
- Node.js with Express.js server
- TypeScript throughout the backend
- ESM (ES Modules) for all imports
- Drizzle ORM for database interactions
- Neon serverless PostgreSQL as the database provider

**API Structure:**
- RESTful API endpoints under `/api/*` prefix
- **Authentication endpoints:**
  - POST `/api/auth/login` - Admin login with password
  - POST `/api/auth/logout` - Clear admin session
  - GET `/api/auth/status` - Check authentication status
- **Protected admin endpoints (require authentication):**
  - CRUD operations for users (`/api/users`)
  - Pass request management (`/api/passes`)
  - Statistics aggregation (`/api/stats`)
  - CSV generation for downloadable passes (`/api/passes/:id/download`)
  - Bulk CSV exports (`/api/export/passes`, `/api/export/users`)
- **Public endpoints (no authentication required):**
  - Pass verification endpoints (`/api/verify/:code`)
  - Telegram webhook (`/api/telegram/webhook`)

**Core Services:**
- `storage.ts` - Database abstraction layer implementing IStorage interface
- `qr-service.ts` - QR code generation using the qrcode library
- `pdf-service.ts` - PDF document generation with QR code only (no text)
- `csv-service.ts` - CSV document generation with full UTF-8 Cyrillic support
- `telegram-bot.ts` - Telegram bot integration for user interactions

**Business Logic:**
- Duplicate pass detection: prevents requesting a pass for the same car on the same date
- Users limited to 2 passes per date (different cars allowed)
- Automatic QR code generation upon pass approval
- Pass verification system with single-use enforcement
- Role-based access (user vs admin)

### Data Storage

**Database Schema (PostgreSQL via Drizzle ORM):**

1. **users** table:
   - Stores VIP lodge member information
   - Fields: id (UUID), fullName, telegramId (unique), vipLodgeNumber, role, createdAt
   - Telegram ID used as unique identifier for bot integration

2. **passRequests** table:
   - Stores vehicle pass applications
   - Fields: id (UUID), userId (FK), fullName, carNumber, carBrand, ownerPhone, passDate, status, qrCode, createdAt
   - QR code stored as unique verification token

3. **usedPasses** table:
   - Tracks which passes have been verified and used
   - Fields: id (UUID), passId (FK), usedAt, verifiedBy
   - Prevents double-use of passes

**Database Connection:**
- Neon serverless PostgreSQL with WebSocket support
- Connection pooling via @neondatabase/serverless
- Environment variable `DATABASE_URL` required for connection

### External Dependencies

**Third-Party Services:**

1. **Telegram Bot API**
   - Integration via node-telegram-bot-api
   - Bot token required via `TELEGRAM_BOT_TOKEN` environment variable
   - Handles user registration and pass requests through chat interface
   - Commands: /start, /help, /register, /request, /mypasses

2. **Neon Database**
   - Serverless PostgreSQL hosting
   - WebSocket-based connection for serverless environments
   - Requires `DATABASE_URL` environment variable

**Key Libraries:**

1. **QR Code Generation:**
   - qrcode library for generating verification QR codes
   - Generates both data URLs and buffers for embedding in PDFs

2. **PDF Generation:**
   - jsPDF for creating downloadable pass documents
   - Embeds QR codes, vehicle information, and owner details

3. **Form Validation:**
   - Zod for runtime schema validation
   - @hookform/resolvers for React Hook Form integration
   - Validation schemas derived from Drizzle schemas using drizzle-zod

4. **UI Components:**
   - Extensive use of Radix UI primitives for accessibility
   - shadcn/ui components built on top of Radix
   - class-variance-authority for component variant styling

**Development Tools:**
- Replit-specific plugins for development environment (cartographer, dev-banner, runtime-error-modal)
- TypeScript with strict mode enabled
- ESBuild for production server bundling
- Drizzle Kit for database schema migrations

**Environment Variables Required:**
- `DATABASE_URL` - PostgreSQL connection string
- `TELEGRAM_LDS_PASS_BOT_TOKEN` - Telegram bot authentication token
- `ADMIN_QR_PASSWORD` - Admin panel password for web interface
- `SESSION_SECRET` - Secret key for session encryption
- `REPLIT_DEV_DOMAIN` - Used for QR code verification URLs and Telegram webhook
- `NODE_ENV` - Environment mode (development/production)