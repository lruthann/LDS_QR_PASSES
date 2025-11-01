# Vehicle Pass Management System

## Overview

This project is an automated vehicle pass management system for VIP lodge members. It allows users to request single-use vehicle passes via a step-by-step Telegram bot dialog or a web dashboard. The system generates QR codes for verification and provides an administrative interface for managing users and passes. Its main purpose is to control vehicle access to restricted areas with mobile-first verification.

## Recent Changes (November 1, 2025)

### Critical QR Scanner Fixes (Latest)
- **Fixed UUID extraction bug**: QR scanner now correctly extracts QR code from URLs containing multiple UUIDs (domain ID vs. actual QR code)
- **Smart pattern matching**: Prioritizes UUID after `/verify/` path, falls back to last UUID in string
- **Scanner timing improvements**: Added 1.5-second warmup period after camera start and 2-second minimum interval between scans
- **Prevents premature scanning**: Ignores empty/short scans and duplicate rapid scans

### Authentication & Verification Improvements
- **Admin login cache fix**: Added query cache invalidation after successful login to prevent redirect loops
- **Universal verification API**: `/api/verify/:code` now accepts both QR codes and pass IDs
- **Enhanced CSV export**: Added QR code column to pass exports for easier manual verification
- **Password security audit**: Removed password field from all API responses and CSV exports

### Role-Based Architecture Migration (October 31, 2025)
- **Unified users table with role-based system**: Migrated from separate `controllers` table to single `users` table with `role` field ("user", "controller", "admin")
- **Username/password authentication**: Added `username` and `password` fields to users table for controllers and admins with bcrypt hashing
- **Flexible field requirements**: VIP members (role="user") require `telegramId`, `vipLodgeNumber`, `phoneNumber`; Controllers/admins require `username`, `password`
- **Updated admin interface**: Users page now supports creating all three user types with role-specific form fields
- **Controller authentication API**: `/api/controller/login` validates username/password and checks role (controller or admin only)

### Telegram Bot Improvements
- Completely refactored Telegram bot to use step-by-step dialog system with conversation state management
- Registration now asks sequentially: ФИО → VIP lodge number → phone number
- Pass requests now ask sequentially: car number → brand → date
- User data (fullName, phoneNumber) automatically used when creating passes
- Added `/cancel` command to abort current operation
- Improved field validation: car numbers must contain digits, car brands cannot contain excessive digits

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend uses React with TypeScript, Vite, Wouter for routing, and TanStack Query for state management. It leverages shadcn/ui with Radix UI primitives and Tailwind CSS for styling, following a Material Design approach with a focus on mobile-first responsiveness. Key UI patterns include dashboards, form-based pass requests, QR code display/verification, and administrative tables.

### Backend Architecture

The backend is built with Node.js, Express.js, and TypeScript, using ESM. Drizzle ORM interacts with a Neon serverless PostgreSQL database. The RESTful API includes authentication routes for administrators, protected CRUD endpoints for users and passes, and public endpoints for pass verification and the Telegram webhook. Core services handle storage, QR code generation, PDF generation (QR-only), CSV generation, and Telegram bot integration. Business logic includes input validation, duplicate pass detection (same car, same date), a limit of 2 passes per user per date, and single-use QR code enforcement.

### Data Storage

The system uses a PostgreSQL database (Neon) with three main tables:
- `users`: Unified table for all system users with role-based access:
  - **VIP members** (role="user"): `telegramId`, `vipLodgeNumber`, `fullName`, `phoneNumber`
  - **Controllers** (role="controller"): `username`, `password`, `fullName`
  - **Admins** (role="admin"): `username`, `password`, `fullName`
  - All fields except `fullName` and `role` are optional to support different user types
- `passRequests`: Stores vehicle pass applications, including `carNumber`, `carBrand`, `passDate`, `fullName`, `ownerPhone`, and a unique `qrCode`.
- `usedPasses`: Tracks verified and used passes to prevent double-use.

### UI/UX Decisions

- **Color Scheme**: Follows Material Design principles.
- **Typography**: Uses Roboto for primary text and Roboto Mono for license plates and QR codes.
- **Responsiveness**: Mobile-first design with specific breakpoints for tablets and desktop.
- **Localization**: Fully localized to Russian for all UI text, messages, and validation errors.

## External Dependencies

### Third-Party Services

-   **Telegram Bot API**: Used for user interaction via a step-by-step dialog system. Registration asks for name → VIP lodge → phone. Pass requests ask for car number → brand → date, automatically using registration data (name, phone) via `node-telegram-bot-api`.
-   **Neon Database**: Serverless PostgreSQL for data storage, accessed via `@neondatabase/serverless`.

### Key Libraries

-   **QR Code Generation**: `qrcode` library for creating QR code images.
-   **PDF Generation**: `jsPDF` for generating downloadable PDF passes containing only the QR code.
-   **Form Validation**: `Zod` for runtime schema validation, integrated with `@hookform/resolvers`.
-   **UI Components**: `Radix UI` primitives and `shadcn/ui` components for building the user interface.

### Environment Variables

-   `DATABASE_URL`
-   `TELEGRAM_LDS_PASS_BOT_TOKEN`
-   `ADMIN_QR_PASSWORD`
-   `SESSION_SECRET`
-   `REPLIT_DEV_DOMAIN`
-   `NODE_ENV`