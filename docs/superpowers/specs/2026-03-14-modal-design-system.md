# Modal Design System - Professional UX Specification

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a professional, accessible modal design system with light/dark theme support that works consistently across all pages (Finances, Activities, CodeActivities, Projects).

**Architecture:** CSS-based component system using CSS custom properties for theming, with semantic HTML structure. Modal supports flexible form layouts, validation states, and smooth animations. Single implementation used across all modal instances in the application.

**Tech Stack:** Tailwind CSS, CSS custom properties, React state management, CSS animations

---

## Color System (CSS Custom Properties)

### Light Theme (Default)
```css
:root {
  --modal-backdrop: rgba(0, 0, 0, 0.4);
  --modal-bg: #ffffff;
  --modal-border: #e5e7eb;
  --modal-shadow: 0 20px 60px rgba(0, 0, 0, 0.15), 0 8px 16px rgba(0, 0, 0, 0.08);
  --modal-header-bg: #f9fafb;
  --modal-footer-bg: #f9fafb;
  --text-primary: #1f2937;
  --text-secondary: #6b7280;
  --text-muted: #9ca3af;
  --input-bg: #ffffff;
  --input-border: #d1d5db;
  --input-border-focus: #3b82f6;
}
```

### Dark Theme
```css
@media (prefers-color-scheme: dark) {
  :root {
    --modal-backdrop: rgba(0, 0, 0, 0.6);
    --modal-bg: #1f2937;
    --modal-border: #374151;
    --modal-shadow: 0 20px 60px rgba(0, 0, 0, 0.5), 0 8px 16px rgba(0, 0, 0, 0.3);
    --modal-header-bg: #111827;
    --modal-footer-bg: #111827;
    --text-primary: #f3f4f6;
    --text-secondary: #d1d5db;
    --text-muted: #9ca3af;
    --input-bg: #374151;
    --input-border: #4b5563;
    --input-border-focus: #60a5fa;
  }
}
```

---

## Component Structure

### Modal Container
- **Fixed positioning** with `inset: 0` covering full viewport
- **Flexbox centering** for vertical/horizontal alignment
- **Z-index: 50** for proper stacking context
- **Backdrop blur** with fade-in animation (150ms)
- **Modal element** with slide-up animation (250ms)
- **Max-width: 600px** for optimal readability
- **90vh max-height** for scrollable content

### Header Section
- **Padding:** 1.5rem (24px) for generous whitespace
- **Background:** `var(--modal-header-bg)` (light gray/dark theme)
- **Border-bottom:** 1px solid separator
- **Flexbox layout:** Title on left, close button on right
- **Title:** 1.5rem bold, `var(--text-primary)`
- **Close button:** 40x40px touch target, smooth hover transition

### Body/Form Section
- **Padding:** 1.5rem
- **Overflow-y:** auto for scrollable content (when needed)
- **Form grid:** 2-column on desktop, 1-column on mobile
- **Field groups:** For organizing related fields with visual separation
- **Gap:** 1rem between fields

### Footer/Actions Section
- **Padding:** 1.5rem
- **Background:** `var(--modal-footer-bg)`
- **Border-top:** 1px solid separator
- **Flex layout:** Buttons right-aligned, or stacked on mobile
- **Button gap:** 1rem spacing

---

## Form Field Styling

### Labels
- **Font-size:** 0.875rem (14px)
- **Font-weight:** 500
- **Color:** `var(--text-primary)`
- **Margin-bottom:** 0.5rem
- **Required indicator:** Red asterisk `*` with margin-left 0.25rem

### Inputs, Selects, Textareas
- **Padding:** 0.75rem (12px)
- **Background:** `var(--input-bg)`
- **Border:** 1px solid `var(--input-border)`
- **Border-radius:** 0.5rem (8px)
- **Font-size:** 0.95rem
- **Color:** `var(--text-primary)`
- **Transition:** all 150ms ease

### Focus State
- **Border-color:** `var(--input-border-focus)` (blue)
- **Box-shadow:** `0 0 0 3px rgba(59, 130, 246, 0.1)` (subtle glow)
- **No outline** (handled by border + shadow)
- **Dark mode adjustment:** `rgba(96, 165, 250, 0.15)`

### Placeholder Text
- **Color:** `var(--text-muted)` (gray)

### Textareas
- **Resize:** vertical only
- **Min-height:** 100px

---

## Validation States

### Error State
- **Border-color:** #ef4444 (red)
- **Box-shadow:** `0 0 0 3px rgba(239, 68, 68, 0.1)`
- **Error message:** 0.8rem, color #ef4444, margin-top 0.25rem
- **Display:** Flex with gap for optional icon

### Success State
- **Message color:** #10b981 (green)
- **Font-size:** 0.8rem

### Help Text
- **Color:** `var(--text-muted)`
- **Font-size:** 0.8rem
- **Margin-top:** 0.25rem

---

## Button Styling

### Primary Action Button
- **Background:** Linear gradient `#3b82f6` → `#2563eb`
- **Color:** White
- **Box-shadow:** `0 4px 12px rgba(59, 130, 246, 0.3)`
- **Hover:** Darker gradient + stronger shadow + translateY(-1px)
- **Active:** Reset translateY

### Secondary/Cancel Button
- **Background:** `var(--modal-header-bg)` (light gray/dark)
- **Color:** `var(--text-primary)`
- **Border:** 1px solid `var(--modal-border)`
- **Hover:** Subtle background change + border adjustment

### Danger Button
- **Background:** #ef4444 (red)
- **Color:** White
- **Box-shadow:** `0 4px 12px rgba(239, 68, 68, 0.2)`
- **Hover:** #dc2626 + stronger shadow + translateY(-1px)

---

## Animations

### Fade In (Backdrop)
- **Duration:** 150ms
- **Easing:** cubic-bezier(0.4, 0, 0.2, 1)
- **From:** opacity 0
- **To:** opacity 1

### Slide Up (Modal)
- **Duration:** 250ms
- **Easing:** cubic-bezier(0.34, 1.56, 0.64, 1) (spring-like)
- **From:** translateY(20px) + opacity 0
- **To:** translateY(0) + opacity 1

### Button Hover (Transform)
- **Duration:** 150ms
- **Transform:** translateY(-1px) on hover

### Color/Border Transitions
- **Duration:** 150ms
- **Easing:** ease

---

## Responsive Breakpoints

### Mobile (<640px)
- **Modal width:** 100% (full width)
- **Modal height:** 100vh (full height, rounded top corners)
- **Header padding:** 1rem (reduced)
- **Body padding:** 1rem
- **Form grid:** Single column
- **Footer buttons:** Stack vertically, reversed order (Primary on bottom)
- **Title font-size:** 1.25rem (reduced from 1.5rem)

### Tablet & Desktop (≥640px)
- **Modal width:** 90% max 600px
- **Modal height:** 90vh (max height, centered)
- **Padding:** 1.5rem (all sections)
- **Form grid:** 2 columns
- **Footer buttons:** Horizontal, right-aligned

---

## Accessibility Requirements

- **Focus management:** Clear focus indicators (border + shadow)
- **Color contrast:** WCAG AA compliant (4.5:1 text, 3:1 UI elements)
- **Touch targets:** Minimum 40x40px (close button, form controls)
- **Keyboard navigation:** Tab through form fields, Escape closes modal
- **Labels:** Associated with inputs via `for` attribute
- **Required fields:** Marked with `*` and aria-required
- **Error announcements:** Role="alert" for validation messages

---

## Implementation Details

### HTML Structure
```html
<div class="modal-wrapper">
  <div class="modal">
    <div class="modal-header">
      <h2>Modal Title</h2>
      <button class="modal-close" aria-label="Close">×</button>
    </div>
    <div class="modal-body">
      <form class="modal-form">
        <div class="form-grid">
          <div class="form-field">
            <label for="field1">Label <span class="required">*</span></label>
            <input id="field1" type="text" placeholder="Placeholder" />
            <div class="form-error" role="alert">Error message</div>
          </div>
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <div class="modal-actions">
        <button class="btn btn-secondary">Cancel</button>
        <button class="btn btn-primary">Save</button>
      </div>
    </div>
  </div>
</div>
```

### CSS Organization
- **Theme variables** in `:root` and `@media (prefers-color-scheme: dark)`
- **Modal container** styles (wrapper, modal, animations)
- **Header section** styles
- **Body section** styles (form layout, fields)
- **Footer section** styles
- **Button styles** (primary, secondary, danger)
- **Validation states** (error, success, help text)
- **Responsive media queries** at end

### Reusability
- CSS classes apply to all modal instances
- React component receives title, content, handlers
- Form fields rendered using same class naming convention
- Works across all pages without duplication

---

## Pages Affected

1. **Finances.tsx** - Transaction modal
2. **Activities.tsx** - Activity modal
3. **CodeActivities.tsx** - Code activity modal
4. **Projects.tsx** - Project modal

All modals will use the new design system classes and inherit the theming automatically.

---

## Success Criteria

✅ Modal renders with smooth animations on open
✅ Form fields display with proper spacing and visual hierarchy
✅ Focus states clearly indicate keyboard navigation
✅ Error messages display with distinct styling
✅ Light and dark themes switch automatically based on system preference
✅ Responsive layout works on mobile, tablet, desktop
✅ Buttons have proper hover/active states
✅ Close button works via click and Escape key
✅ All validation states visible and clear
✅ Touch targets meet 40x40px minimum
✅ Color contrast meets WCAG AA standards
✅ No layout shifts or reflows on animation
