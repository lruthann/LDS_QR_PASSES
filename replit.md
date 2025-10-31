# Vehicle Pass Management System

## Overview

This project is an automated vehicle pass management system for VIP lodge members. It allows users to request single-use vehicle passes via a Telegram bot or a web dashboard. The system generates QR codes for verification and provides an administrative interface for managing users and passes. Its main purpose is to control vehicle access to restricted areas with mobile-first verification.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend uses React with TypeScript, Vite, Wouter for routing, and TanStack Query for state management. It leverages shadcn/ui with Radix UI primitives and Tailwind CSS for styling, following a Material Design approach with a focus on mobile-first responsiveness. Key UI patterns include dashboards, form-based pass requests, QR code display/verification, and administrative tables.

### Backend Architecture

The backend is built with Node.js, Express.js, and TypeScript, using ESM. Drizzle ORM interacts with a Neon serverless PostgreSQL database. The RESTful API includes authentication routes for administrators, protected CRUD endpoints for users and passes, and public endpoints for pass verification and the Telegram webhook. Core services handle storage, QR code generation, PDF generation (QR-only), CSV generation, and Telegram bot integration. Business logic includes input validation, duplicate pass detection (same car, same date), a limit of 2 passes per user per date, and single-use QR code enforcement.

### Data Storage

The system uses a PostgreSQL database (Neon) with three main tables:
- `users`: Stores VIP lodge member details, including `telegramId` and `vipLodgeNumber`.
- `passRequests`: Stores vehicle pass applications, including `carNumber`, `passDate`, and a unique `qrCode`.
- `usedPasses`: Tracks verified and used passes to prevent double-use.

### UI/UX Decisions

- **Color Scheme**: Follows Material Design principles.
- **Typography**: Uses Roboto for primary text and Roboto Mono for license plates and QR codes.
- **Responsiveness**: Mobile-first design with specific breakpoints for tablets and desktop.
- **Localization**: Fully localized to Russian for all UI text, messages, and validation errors.

## External Dependencies

### Third-Party Services

-   **Telegram Bot API**: Used for user interaction, registration, and pass requests via `node-telegram-bot-api`.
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