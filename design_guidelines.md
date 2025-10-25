# Design Guidelines: Vehicle Pass Management System

## Design Approach

**Selected Approach:** Design System - Material Design
**Justification:** This utility-focused application prioritizes clarity, efficiency, and mobile accessibility. Material Design provides robust patterns for form validation, status displays, and data-dense interfaces essential for pass verification and admin functions.

## Core Design Principles

1. **Immediate Clarity** - Status information must be instantly recognizable
2. **Mobile-First** - Verification interface primarily accessed on mobile devices
3. **Efficiency** - Minimize steps for common tasks
4. **Data Integrity** - Clear visual hierarchy for critical information

---

## Typography

**Font Family:** Roboto (via Google Fonts CDN)
- Primary: Roboto (400, 500, 700 weights)
- Monospace: Roboto Mono (for license plates, QR codes)

**Hierarchy:**
- **H1:** text-4xl font-bold (Verification status headlines)
- **H2:** text-2xl font-semibold (Section headers, admin panels)
- **H3:** text-xl font-medium (Card titles, data labels)
- **Body:** text-base font-normal (General content)
- **Small:** text-sm (Metadata, timestamps)
- **License Plates:** text-2xl font-mono font-bold tracking-wider uppercase

---

## Layout System

**Spacing Units:** Tailwind 2, 4, 6, 8, 12, 16, 24
- **Component padding:** p-4 (mobile), p-6 (tablet), p-8 (desktop)
- **Section spacing:** space-y-8 (forms), space-y-6 (lists)
- **Card gaps:** gap-4 (grids), gap-6 (major sections)

**Containers:**
- Verification page: max-w-md mx-auto (centered, mobile-optimized)
- Admin dashboard: max-w-7xl mx-auto
- Forms: max-w-2xl mx-auto

**Grid System:**
- Admin tables: Full-width responsive tables with horizontal scroll on mobile
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Form layouts: Single column with logical grouping

---

## Component Library

### 1. Verification Page Components

**Status Display (Primary Feature):**
- **Valid Pass:**
  - Large success icon (Heroicons check-circle, size w-24 h-24)
  - License plate in monospace, large text
  - Supporting info: Owner name, car brand, VIP lodge number
  - Timestamp of verification
  
- **Invalid/Used Pass:**
  - Large error icon (Heroicons x-circle, size w-24 h-24)
  - "Access Denied" message in prominent type
  - No vehicle details displayed

**Layout Structure:**
```
- Centered card (rounded-lg shadow-lg)
- Icon at top (mb-6)
- Status text (mb-4)
- Vehicle details card (p-6 border rounded-md)
- Metadata section (mt-8 pt-6 border-t)
```

### 2. Admin Dashboard Components

**Navigation:**
- Top bar with logo, user info, logout
- Sidebar navigation: Dashboard, Pass Requests, Users, Reports
- Mobile: Hamburger menu with slide-out drawer

**Data Tables:**
- Sticky headers on scroll
- Row hover states
- Action buttons per row (View, Edit, Delete)
- Pagination controls at bottom
- Filters and search bar above table

**Table Columns:**
- Pass Requests: ID, Date, User, License Plate, Car Brand, Status, Actions
- Users: ID, Name, Telegram ID, VIP Lodge, Passes Count, Actions
- Status badges: Inline pills with appropriate styling

**Dashboard Cards:**
- Stats overview (Total Passes, Active Today, Used Passes)
- Recent activity feed
- Quick actions panel

### 3. Form Components

**Pass Request Forms (in admin panel):**
- Grouped sections with clear labels
- Input fields: h-12 px-4 rounded-md border
- Label spacing: mb-2 above inputs
- Field spacing: space-y-4 between fields
- Required field indicators (asterisk)
- Validation messages below fields (text-sm)

**Input Types:**
- Text inputs for name, license plate
- Phone with formatting guidance
- Date picker for pass date
- Dropdowns for car brands

**Buttons:**
- Primary action: px-6 py-3 rounded-md font-medium
- Secondary: px-4 py-2 border rounded-md
- Icon buttons: w-10 h-10 rounded-full (for actions)

### 4. PDF Pass Design

**Layout:**
- Portrait orientation, A4 size
- Header with system logo and title
- Large QR code (centered, 200x200px minimum)
- License plate prominently displayed
- Details grid: Owner | Car Brand | Date | VIP Lodge
- Footer with usage instructions

---

## Responsive Breakpoints

- **Mobile (base):** Single column, full-width cards, stacked navigation
- **Tablet (md: 768px):** Two-column layouts, expanded tables
- **Desktop (lg: 1024px):** Full sidebar, multi-column grids, maximum data density

---

## Accessibility

- Minimum touch target: 44x44px for all interactive elements
- Focus indicators: 2px outline with offset
- ARIA labels for icons and status displays
- Semantic HTML: proper heading hierarchy, landmark regions
- Error messages linked to form fields
- High contrast maintained throughout (verified with WCAG AA)

---

## Icon Library

**Heroicons (via CDN)**
- Navigation: menu, x-mark, chevrons
- Status: check-circle (success), x-circle (error), exclamation-triangle (warning)
- Actions: pencil, trash, eye, download, printer
- Data: user-group, document-text, chart-bar
- Forms: magnifying-glass, calendar

---

## Animations

**Minimal and Purposeful:**
- Status reveal: Fade-in + scale (300ms ease-out) on verification page
- Table row hover: Subtle background transition (150ms)
- Modal/drawer appearance: Slide-in (250ms ease-out)
- No scroll-triggered animations
- No decorative animations

---

## Images

This system requires minimal imagery:
- **System logo** in header (SVG, ~120px width)
- **QR codes** (generated, 200x200px minimum for scanning reliability)
- **No hero images** - All pages are functional interfaces

For verification page, prioritize instant loading and clear status display over visual aesthetics.