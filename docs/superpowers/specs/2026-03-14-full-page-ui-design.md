# Full Page UI Design System - Minimal Professional

> **For agentic workers:** REQUIRED: Use superpowers:writing-plans to create implementation plan after user approval.

**Goal:** Implement cohesive, minimal professional UI design across all application pages (Dashboard, Projects, Activities, CodeActivities, Finances, Commits, Analytics) extending the professional modal design system to full pages.

**Architecture:** Left sidebar navigation + top header with responsive design. All pages use consistent typography, spacing, colors, and component styles matching the modal design system. CSS-driven with semantic HTML structure and full light/dark theme support.

**Tech Stack:** Tailwind CSS, CSS custom properties (existing), React, semantic HTML

---

## Design Philosophy

**Core Principles:**
1. **Whitespace over density** - Generous padding and margins, focus on content
2. **Subtle interactions** - Gentle hover effects, smooth transitions, no jarring movements
3. **Consistency** - All pages match professional modal aesthetic
4. **Accessibility** - Proper contrast, clear focus states, keyboard navigation
5. **Performance** - Clean CSS, no heavy animations, skeleton screens instead of spinners

---

## Layout Structure

### Top Header (Fixed)
- **Height:** 64px
- **Background:** `var(--modal-bg)` (white/dark gray)
- **Border-bottom:** 1px solid `var(--modal-border)`
- **Shadow:** Subtle (0 1px 3px rgba(0,0,0,0.08))
- **Content:**
  - Left: Hamburger icon (mobile only, hidden on desktop ≥768px)
  - Center/Right: Logo (mobile shows only icon), spacing, theme toggle, notifications, user menu
  - Padding: 16px 24px
  - Z-index: 40

### Left Sidebar (Fixed)
- **Width:** 260px (desktop), 80px (collapsed/mobile)
- **Background:** `var(--modal-header-bg)` (light gray/dark)
- **Border-right:** 1px solid `var(--modal-border)`
- **Height:** 100vh minus top header
- **Top position:** 64px (below header)
- **Z-index:** 30
- **Scrollable:** Yes, with hidden scrollbar
- **Padding:** 16px vertical for logo section

**Logo Section:**
- Padding: 24px 16px
- Border-bottom: 1px solid `var(--modal-border)`
- Logo: 32x32px (full width sidebar), icon-only when collapsed

**Navigation Items:**
- Each item: 48px height, 16px horizontal padding, 12px vertical padding
- Icon: 20x20px, margin-right 12px
- Text: 14px, `var(--text-primary)` color
- Spacing between items: 4px
- Hover: background `rgba(0,0,0,0.05)` (light) / `rgba(255,255,255,0.1)` (dark)
- Active state:
  - Left border: 4px solid `var(--input-border-focus)` (blue)
  - Background: `rgba(59,130,246,0.1)` (subtle blue)
  - Text color: `var(--text-primary)` (stays same)

**Bottom Section:**
- Settings item at bottom with divider above (1px border)
- Logout item below settings
- Same hover/active styles

### Main Content Area
- **Left margin:** 260px (desktop), 0 (mobile when sidebar hidden)
- **Top margin:** 64px (below header)
- **Padding:** 32px on desktop, 16px on mobile
- **Background:** `var(--modal-bg)`
- **Min-height:** calc(100vh - 64px)

### Responsive Breakpoints
- **Mobile (<640px):**
  - Sidebar: Hidden by default, toggle with hamburger
  - Header: Full width
  - Content padding: 16px
  - Single column layout

- **Tablet (640px-1024px):**
  - Sidebar: 80px (collapsed by default, expandable)
  - Header: Full width
  - Content padding: 24px
  - Single/two column layout

- **Desktop (≥1024px):**
  - Sidebar: 260px (always visible)
  - Header: Full width minus sidebar
  - Content padding: 32px
  - Multi-column layout

---

## Typography

### Font Family
- Primary: Inter (400, 500, 600, 700 weights)
- Fallback: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto'
- Already imported in existing CSS

### Font Sizes & Weights
- **Page Title:** 32px, 700 weight, `var(--text-primary)`
- **Section Header:** 24px, 700 weight, `var(--text-primary)`
- **Card Title:** 20px, 600 weight, `var(--text-primary)`
- **Body Text:** 16px, 400 weight, `var(--text-secondary)`
- **Small Text:** 14px, 400 weight, `var(--text-secondary)`
- **Labels:** 14px, 500 weight, `var(--text-primary)`
- **Help Text:** 12px, 400 weight, `var(--text-muted)`

### Line Height
- **Headings:** 1.2
- **Body:** 1.5
- **Form labels:** 1.4

### Letter Spacing
- **Headings:** 0.3px
- **Body:** 0.3px
- **Labels:** 0.25px

---

## Spacing System

**Base Unit:** 8px

**Common Padding Values:**
- xs: 8px
- sm: 12px
- md: 16px
- lg: 24px
- xl: 32px
- 2xl: 48px

**Common Margin Values:** Same as padding

**Component Spacing:**
- Card internal padding: 24px
- Form field gap: 8px between label and input
- Form fields gap: 16px between fields
- List item padding: 16px (top/bottom), 24px (left/right)
- List item divider: 1px
- Section gap: 32px
- Component gap: 24px

---

## Colors (Using CSS Variables)

### Light Theme
```css
--modal-bg: #ffffff;
--modal-header-bg: #f9fafb;
--modal-border: #e5e7eb;
--text-primary: #1f2937;
--text-secondary: #6b7280;
--text-muted: #9ca3af;
--input-bg: #ffffff;
--input-border: #d1d5db;
--input-border-focus: #3b82f6;
--color-blue: #3b82f6;
--color-green: #10b981;
--color-amber: #f59e0b;
--color-red: #ef4444;
```

### Dark Theme
```css
--modal-bg: #1f2937;
--modal-header-bg: #111827;
--modal-border: #374151;
--text-primary: #f3f4f6;
--text-secondary: #d1d5db;
--text-muted: #9ca3af;
--input-bg: #374151;
--input-border: #4b5563;
--input-border-focus: #60a5fa;
--color-blue: #60a5fa;
--color-green: #34d399;
--color-amber: #fbbf24;
--color-red: #f87171;
```

---

## Components

### Cards
- **Background:** `var(--modal-bg)`
- **Border:** 1px solid `var(--modal-border)`
- **Border-radius:** 12px
- **Padding:** 24px
- **Shadow:** 0 2px 8px rgba(0,0,0,0.08)
- **Hover:**
  - Shadow: 0 4px 12px rgba(0,0,0,0.12)
  - No scale, no transform
  - Transition: 150ms ease
- **Spacing between cards:** 16px

### List Items
- **Padding:** 16px 24px (vertical/horizontal)
- **Border-bottom:** 1px solid `var(--modal-border)` (except last item)
- **Hover:** background `rgba(0,0,0,0.03)` (light) / `rgba(255,255,255,0.05)` (dark)
- **Transition:** 150ms ease
- **Cursor:** pointer

### Buttons
- **Primary:**
  - Background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)
  - Color: white
  - Padding: 12px 24px
  - Height: 40px
  - Border-radius: 8px
  - Shadow: 0 4px 12px rgba(59,130,246,0.3)
  - Hover: darker gradient, stronger shadow, translateY(-1px)
  - Active: translateY(0)

- **Secondary:**
  - Background: `var(--modal-header-bg)`
  - Color: `var(--text-primary)`
  - Border: 1px solid `var(--modal-border)`
  - Hover: subtle background change

- **Danger:**
  - Background: #ef4444
  - Color: white
  - Same sizing as primary

### Form Fields
- **Label:**
  - Font-size: 14px, weight 500
  - Margin-bottom: 8px
  - Color: `var(--text-primary)`

- **Input/Select/Textarea:**
  - Padding: 12px
  - Background: `var(--input-bg)`
  - Border: 1px solid `var(--input-border)`
  - Border-radius: 8px
  - Font-size: 14px
  - Transition: 150ms ease

- **Focus state:**
  - Border-color: `var(--input-border-focus)`
  - Box-shadow: 0 0 0 3px rgba(59,130,246,0.1)
  - No outline

- **Error state:**
  - Border-color: #ef4444
  - Box-shadow: 0 0 0 3px rgba(239,68,68,0.1)
  - Error message: 12px, color #ef4444, margin-top 4px

### Dividers
- **Color:** `var(--modal-border)`
- **Weight:** 1px
- **Margin:** 24px 0

### Tags/Badges
- **Padding:** 6px 12px
- **Border-radius:** 6px
- **Font-size:** 12px
- **Background:** varies by status
- **Status badge colors:**
  - Success (green): bg #d1fae5, text #065f46
  - Warning (amber): bg #fef3c7, text #78350f
  - Error (red): bg #fee2e2, text #7f1d1d
  - Info (blue): bg #dbeafe, text #1e3a8a

---

## Page Templates

### Dashboard Page
- **Header section:** "Welcome back, [Name]" (optional personalization)
- **Quick stats cards:** 3-4 metric cards in a row
  - Total hours worked
  - Tasks completed
  - Money earned (if applicable)
  - Personal metric

- **Recent Activity section:**
  - Header: "Recent Activity" + "View All" link
  - List of 5-10 recent items
  - Each item: title, timestamp, optional metadata
  - Hover effect on rows

- **Layout:** Cards on desktop (2-3 columns), single column on mobile

### Projects Page
- **Header section:**
  - Title: "Projects"
  - Buttons: "New Project" (primary)
  - Filters: Status (All, Active, Completed), Is Billable checkbox

- **Content:**
  - List/grid of projects
  - Each project shows:
    - Project name
    - Status badge
    - Hours worked
    - Last activity date
    - Optional earnings/budget info
  - Click to open project detail (modal or page)

- **Layout:** Card grid on desktop (2 columns), single column on mobile

### Activities/CodeActivities/Finances Pages
- **Header section:**
  - Title: "Activities" / "Code Activities" / "Transactions"
  - Buttons: "Log Activity" / "Log Code Work" / "New Transaction"
  - Filters: relevant to page type

- **Content:**
  - List of items (cards or minimal list rows)
  - Each item shows key information
  - Hover actions: Edit, Delete (or inline buttons)
  - Click to expand/edit (opens modal)

- **Layout:** List format, one item per row for better readability

### Analytics Page
- **Header section:**
  - Title: "Analytics"
  - Time period selector: This Week / This Month / This Year
  - Export button (optional)

- **Content:**
  - Summary metrics at top (4 cards)
  - Charts/graphs with whitespace
  - Data table if needed
  - Clean, professional data visualization

- **Layout:** Full width, charts responsively sized

---

## Animations & Transitions

### Timing
- **Fast (150ms):** Color changes, shadow, opacity
- **Medium (250ms):** Page transitions, modal open
- **Slow (300ms):** Complex animations (only if necessary)

### Easing
- **Smooth (ease):** Color, shadow, opacity
- **Spring (cubic-bezier(0.34, 1.56, 0.64, 1)):** Modal entrance
- **Linear:** Progress indicators only

### Specific Animations
- **Card hover:** Shadow increase only (no scale/transform)
- **Button hover:** Slight opacity change + color + translateY(-1px)
- **Input focus:** Border color + shadow (no scale)
- **Page transition:** Fade-in 200ms
- **Modal:** Fade backdrop + slide-up modal (existing)
- **Hover effects:** 150ms transition

### No Heavy Animations
- NO flip effects
- NO particle effects
- NO complex transitions
- Minimal motion (respects prefers-reduced-motion)

---

## Accessibility

### Focus Management
- Tab order follows visual order
- Focus ring: 3px blue outline (existing focus-ring class)
- Visible on all interactive elements

### Color Contrast
- Text to background: 4.5:1 minimum (WCAG AA)
- Interactive elements: 3:1 minimum
- Verify in both light and dark themes

### Semantic HTML
- Use proper heading hierarchy (h1, h2, h3)
- Form labels with htmlFor attribute
- Buttons with proper type attribute
- Links with href attribute
- Use <section>, <nav>, <main>, <aside> appropriately

### Keyboard Navigation
- All interactive elements keyboard accessible
- Sidebar toggleable with keyboard
- Modals closable with Escape key
- No keyboard traps

### Motion
- Respect `prefers-reduced-motion` media query
- Animations disable if user prefers reduced motion
- Focus visible with reduced motion enabled

---

## Implementation Notes

### CSS Organization
1. **Existing CSS variables** - Keep all existing theme variables
2. **Layout classes** - New sidebar, header, content classes
3. **Component updates** - Extend existing card, button, form styles
4. **Responsive styles** - Mobile-first media queries at 640px, 768px, 1024px
5. **Animation classes** - Transition classes for consistency

### HTML Structure
- Semantic layout: `<header>`, `<nav>`, `<aside>`, `<main>`
- Proper nesting and hierarchy
- Accessible form elements
- Skip links (optional but recommended)

### React Updates
- Update Layout component to include new sidebar/header
- Keep existing page components, just update styling
- No component logic changes, only CSS
- Maintain existing state management

### Dark Mode
- Extend existing `@media (prefers-color-scheme: dark)` usage
- All new colors use CSS variables
- Test all pages in both themes
- No hardcoded colors in new CSS

---

## Files to Modify

1. **`frontend/src/index.css`** - Add layout, sidebar, header styles
2. **`frontend/src/components/Layout.tsx`** - Update to include new header/sidebar
3. **`frontend/src/pages/*.tsx`** - Update all pages to use new layout (minimal changes)

---

## Success Criteria

✅ All pages have consistent minimal professional appearance
✅ Sidebar navigation works on all screen sizes
✅ Top header responsive and accessible
✅ Cards and components match modal design aesthetic
✅ Light and dark themes work properly
✅ Spacing and typography consistent across pages
✅ Animations smooth and performant
✅ Responsive on mobile, tablet, desktop
✅ Accessible with keyboard navigation
✅ Zero TypeScript errors
✅ Build completes successfully
✅ No visual regression from existing functionality
