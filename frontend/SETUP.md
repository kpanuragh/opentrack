# Frontend Setup Guide

## Project Overview

This is a comprehensive React + TypeScript frontend for the Activity Tracker application. It provides a modern, responsive web dashboard for managing projects, activities, finances, and analyzing productivity metrics.

## Tech Stack

- React 18+ with TypeScript
- React Router for navigation
- Tailwind CSS for styling
- Axios for API calls
- Recharts for data visualization
- React Hook Form for form handling
- Vite as the build tool

## Folder Structure

```
frontend/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Layout.tsx
│   │   ├── ProtectedRoute.tsx
│   │   └── Sidebar.tsx
│   ├── pages/               # Page components for routes
│   │   ├── Activities.tsx
│   │   ├── Analytics.tsx
│   │   ├── Commits.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Finances.tsx
│   │   ├── Login.tsx
│   │   ├── NotFound.tsx
│   │   ├── Projects.tsx
│   │   └── Register.tsx
│   ├── services/            # API service modules
│   │   ├── activityService.ts
│   │   ├── analyticsService.ts
│   │   ├── api.ts
│   │   ├── authService.ts
│   │   ├── commitService.ts
│   │   └── financeService.ts
│   ├── context/             # React context for state
│   │   └── AuthContext.tsx
│   ├── types/               # TypeScript interfaces
│   │   └── index.ts
│   ├── utils/               # Utility functions
│   │   └── format.ts
│   ├── App.tsx              # Main app component with routing
│   ├── main.tsx             # React entry point
│   └── index.css            # Global styles with Tailwind
├── public/                  # Static assets
├── .env                     # Environment variables
├── .env.example             # Example env file
├── vite.config.ts           # Vite configuration
├── tailwind.config.js       # Tailwind configuration
├── postcss.config.js        # PostCSS configuration
└── tsconfig.json            # TypeScript configuration
```

## Installation & Setup

### Prerequisites
- Node.js 16+
- npm or yarn

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Configure Environment Variables
Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

Update `.env` with your backend API URL:
```env
VITE_API_URL=http://localhost:3000/api
VITE_APP_NAME=Activity Tracker
```

### 3. Start Development Server
```bash
npm run dev
```

The application will be available at `http://localhost:5173/`

## Available Commands

### Development
```bash
npm run dev          # Start development server with hot reload
npm run build        # Build for production
npm run preview      # Preview production build locally
npm run lint         # Run ESLint
```

## Feature Overview

### Authentication
- **Login Page** (`/login`) - User authentication with email/password
- **Register Page** (`/register`) - New user registration
- **Protected Routes** - All dashboard routes require authentication
- **JWT Token Storage** - Tokens stored in localStorage with auto-refresh on 401

### Dashboard (`/`)
- Overview statistics (projects, commits, income/expenses)
- Recent activities list
- Recent projects overview
- Financial summary

### Projects (`/projects`)
- View all projects with filtering by status
- Create/Edit/Delete projects
- Project details (budget, billing rate, tech stack, tags)
- Budget tracking

### Activities (`/activities`)
- Log and track activities
- Filter by category and date
- View activity details (duration, mood, energy level, tags)
- Create/Edit/Delete activities

### Finances (`/finances`)
- Track income and expenses
- Filter by type and category
- View transaction details
- Summary cards (total income, expenses, net)
- Create/Edit/Delete transactions

### Commits (`/commits`)
- View git commits by repository
- Commit analysis (type, category, tags)
- Filter by repository and date
- Copy commit hash to clipboard

### Analytics (`/analytics`)
- Contribution heatmap visualization
- Commits by day of week (bar chart)
- Commits by hour of day (line chart)
- Work sessions tracking
- Commit analysis (type and category breakdown with pie charts)

## API Integration

All API calls are made through service modules in `src/services/`:

### AuthService
- `login(email, password)` - User login
- `register(email, password)` - User registration
- `logout()` - Clear stored credentials
- `getCurrentUser()` - Get stored user data
- `isAuthenticated()` - Check auth status

### ProjectService
- `getProjects(filters)` - Get user's projects
- `getProject(id)` - Get single project
- `createProject(data)` - Create new project
- `updateProject(id, data)` - Update project
- `deleteProject(id)` - Delete project
- `getProjectExpenses(id)` - Get project expenses
- `getProjectBudgetSummary(id)` - Get budget info

### ActivityService
- `getActivities(filters)` - Get activities
- `getActivity(id)` - Get single activity
- `createActivity(data)` - Create activity
- `updateActivity(id, data)` - Update activity
- `deleteActivity(id)` - Delete activity
- `getCodeActivities(filters)` - Get code activities
- `createCodeActivity(data)` - Create code activity

### FinanceService
- `getFinances(filters)` - Get financial transactions
- `getFinance(id)` - Get single transaction
- `createFinance(data)` - Create transaction
- `updateFinance(id, data)` - Update transaction
- `deleteFinance(id)` - Delete transaction
- `getSummary()` - Get summary stats
- `getDailySummary(date)` - Get daily summary
- `getCategoryBreakdown()` - Get category breakdown

### CommitService
- `getCommits(filters)` - Get commits
- `getCommit(id)` - Get single commit
- `getRepositories()` - Get repositories
- `getRepository(id)` - Get single repository
- `createRepository(data)` - Create repository
- `updateRepository(id, data)` - Update repository

### AnalyticsService
- `getContributionHeatmap()` - Get heatmap data
- `getCommitsByDayOfWeek()` - Get day stats
- `getCommitsByHourOfDay()` - Get hour stats
- `getWorkSessions()` - Get work session data
- `getCommitAnalysis()` - Get commit analysis
- `getDashboardStats()` - Get dashboard overview

## Authentication Flow

1. User visits `/login` or `/register`
2. Credentials sent to backend
3. JWT token returned and stored in localStorage
4. Token automatically attached to all subsequent requests
5. If 401 response received, user redirected to login
6. Logout clears token and user data from localStorage

## Protected Routes

All dashboard routes use the `ProtectedRoute` component which:
- Checks if user is authenticated
- Redirects unauthenticated users to `/login`
- Shows loading spinner while checking auth status
- Wraps page content in Layout component with Sidebar

## Styling

The application uses Tailwind CSS for styling with:
- Utility-first approach for rapid development
- Dark grey sidebar with blue accent colors
- Responsive grid layouts
- Card-based component design
- Consistent spacing and typography

### Color Scheme
- Primary: Blue (#3b82f6)
- Secondary: Purple (#8b5cf6)
- Success: Green (#10b981)
- Warning: Amber (#f59e0b)
- Danger: Red (#ef4444)
- Dark: Gray (#1f2937)

## Forms and Validation

React Hook Form is integrated for:
- Login/Register forms
- Activity creation
- Project creation
- Finance transaction entry
- Repository management

Validation includes:
- Required field checks
- Email format validation
- Password strength requirements
- Custom error messages

## Data Visualization

Recharts is used for:
- Bar charts (commits by day of week)
- Line charts (commits by hour)
- Pie charts (commits by type/category)
- Responsive container support

## Error Handling

- API errors display in error banners
- Form validation errors show inline
- Network errors handled with user-friendly messages
- 401/403 responses redirect to login
- Loading states prevent UI interactions

## Performance Optimization

- Code splitting with React lazy loading
- Component-based architecture for reusability
- Efficient state management with React hooks
- Optimized builds with Vite

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Troubleshooting

### Dev server won't start
- Check Node.js version (16+)
- Delete `node_modules` and `.vite`, run `npm install`
- Check port 5173 is available

### Build fails with TypeScript errors
- Run `npm run lint` to check all errors
- Ensure all type imports use `type` keyword for strict mode
- Check tsconfig.json for correct settings

### API calls failing
- Verify backend is running on configured URL
- Check VITE_API_URL in .env matches backend
- Check browser console for CORS errors
- Verify authentication token is being sent

### Styling issues
- Clear browser cache
- Rebuild CSS: `npm run build`
- Check Tailwind config includes correct content paths

## Deployment

### Production Build
```bash
npm run build
```

This generates optimized files in `dist/` directory.

### Environment Variables for Production
Update `.env` with production API URL before building.

### Hosting
The built `dist/` folder can be deployed to:
- Vercel
- Netlify
- AWS S3 + CloudFront
- GitHub Pages (with router config)
- Any static hosting service

## Contributing

### Code Style
- Use TypeScript for type safety
- Follow component naming (PascalCase)
- Use functional components with hooks
- Keep components under 400 lines
- Extract reusable logic to custom hooks

### Adding New Pages
1. Create component in `src/pages/ComponentName.tsx`
2. Import in `App.tsx`
3. Add route to Routes section
4. Add navigation link to Sidebar if needed
5. Create corresponding service if needed

### Adding New API Endpoints
1. Create method in appropriate service
2. Use `api` client from `api.ts`
3. Type response with interface from `types/index.ts`
4. Add error handling
5. Export as default instance method

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review API endpoint documentation
3. Check TypeScript types match backend API
4. Enable browser DevTools to debug

