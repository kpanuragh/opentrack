# Activity Tracker - Feature Completion Implementation Plan

> **Goal:** Complete all core tracking features (Activities, Code Activities, Finances) with full CRUD operations and modern UI by end of session.

**Architecture:** Feature-focused implementation with modal-based forms for create/edit operations, following established patterns from Projects page.

**Tech Stack:** React 18 + TypeScript, Express.js backend, PostgreSQL database, Zod validation

---

## Feature Checklist

- [x] **Projects** - Full CRUD with create/edit modals, filters
- [ ] **Activities** - Create/edit modal, delete, category filtering
- [ ] **Code Activities** - Create/edit modal, status tracking
- [ ] **Finances** - Create/edit modal, category filtering, transaction types
- [ ] **Analytics** - Dashboard with summary cards and charts
- [ ] **Commits** - Display and analysis

---

## Task 1: Implement Activities Module

**Files:**
- Modify: `frontend/src/pages/Activities.tsx`
- Use: `backend/src/routes/activities.ts` (already exists)

### Implementation Steps:

1. **Add state management** for activity form
   - showCreateModal, editingActivity, form fields (name, category, start_time, end_time, etc.)

2. **Implement modal handlers**
   - handleCreateActivity() - POST to /api/activities
   - handleUpdateActivity() - PUT to /api/activities/:id
   - handleEditActivity() - Open modal with existing data

3. **Wire up buttons**
   - "Log Activity" button → opens create modal
   - "Log your first activity" button → same
   - Edit button → calls handleEditActivity
   - Delete button → already implemented

4. **Create form fields in modal**
   - Activity name (text)
   - Category (select/text)
   - Start time (datetime)
   - End time (datetime)
   - Description (textarea)
   - Energy level (1-10 slider)
   - Mood (select)
   - Tags (comma-separated)

5. **Test**
   - Create activity with all required fields
   - Verify API call succeeds
   - Edit existing activity
   - Delete activity

---

## Task 2: Implement Code Activities Module

**Files:**
- Modify: `frontend/src/pages/CodeActivities.tsx` (create if needed)
- Use: `backend/src/routes/codeActivities.ts` (already exists)

### Implementation Steps:

1. **Create CodeActivities page structure** similar to Activities

2. **Add state for form fields**
   - project_id (required)
   - activity_type (coding, r&d, research, refactor, review, other)
   - description (optional)
   - duration_minutes (optional)
   - start_time (optional)
   - end_time (optional)
   - status (in-progress, completed, paused)
   - priority (optional)
   - effort_level (1-10)
   - complexity (1-10)

3. **Implement CRUD handlers**
   - Create/update/delete operations

4. **Add project selector**
   - Fetch projects list
   - Display as dropdown in modal

5. **Test**
   - Create code activity for a project
   - Verify all fields save correctly

---

## Task 3: Implement Finances Module

**Files:**
- Modify: `frontend/src/pages/Finances.tsx`
- Use: `backend/src/routes/finances.ts` (already exists)

### Implementation Steps:

1. **Add modal for create/edit**
   - Similar structure to Activities

2. **Implement form fields**
   - Amount (number)
   - Type (expense/income)
   - Category (select)
   - Description (optional)
   - Vendor/Client (optional)
   - Payment method (optional)
   - Transaction date (datetime)
   - Is recurring (boolean)
   - Recurring frequency (optional)
   - Project ID (optional)
   - Tax category (optional)

3. **Add filtering**
   - Filter by type (all/expense/income)
   - Filter by category
   - Filter by date range

4. **Add summary display**
   - Total income
   - Total expenses
   - Net profit/loss

5. **Test**
   - Create expense/income
   - Verify calculations are correct
   - Test filtering

---

## Task 4: Implement Analytics Dashboard

**Files:**
- Modify: `frontend/src/pages/Analytics.tsx`
- Use: `backend/src/routes/analytics.ts` (already exists)

### Implementation Steps:

1. **Create summary cards**
   - Total projects
   - Total activities logged
   - Total work hours
   - Total expenses
   - Total income

2. **Add basic charts** (or data visualization)
   - Activities by category (pie chart)
   - Time tracking trends (line chart)
   - Expense breakdown (bar chart)
   - Income vs expenses (comparison)

3. **Add date range selector**
   - Filter data by custom date range

4. **Display project statistics**
   - Top projects by time tracked
   - Project profitability (if billable)

5. **Test**
   - Verify all data loads correctly
   - Check calculations are accurate

---

## Task 5: Implement Commits Page

**Files:**
- Modify: `frontend/src/pages/Commits.tsx`
- Use: `backend/src/routes/commits.ts` (already exists)

### Implementation Steps:

1. **Display commits in timeline**
   - Repository name
   - Commit hash (short)
   - Commit message
   - Author
   - Timestamp

2. **Add filtering**
   - Filter by repository
   - Filter by date range
   - Search in commit messages

3. **Add analytics**
   - Commit frequency
   - Most active repositories
   - Code churn statistics

4. **Test**
   - Verify commits load from API
   - Check filtering works

---

## Testing Checklist

- [ ] Activities: Create, read, update, delete, filter by category
- [ ] Code Activities: Create with project selection, status tracking
- [ ] Finances: Create (expense/income), filter, calculate totals
- [ ] Analytics: Dashboard loads, calculations are correct
- [ ] Commits: Display, filter, search
- [ ] All buttons responsive and styled correctly
- [ ] Form validation shows errors appropriately
- [ ] No API errors or 429 rate limiting issues
- [ ] Modal animations smooth
- [ ] Mobile responsive on all pages

---

## Success Criteria

✅ All CRUD operations work end-to-end
✅ Modern UI with consistent styling
✅ Form validation prevents invalid data
✅ Analytics dashboard provides insights
✅ No console errors or warnings
✅ All buttons are functional
✅ Responsive design works on mobile/tablet
✅ API integration is complete and tested

