/**
 * Application constants including HTTP status codes, error messages, and enums
 */

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export const ERROR_MESSAGES = {
  // Authentication
  INVALID_CREDENTIALS: 'Invalid email or password',
  USER_NOT_FOUND: 'User not found',
  USER_ALREADY_EXISTS: 'User with this email already exists',
  UNAUTHORIZED: 'Unauthorized. Please provide a valid token',
  INVALID_TOKEN: 'Invalid or expired token',

  // Activity
  ACTIVITY_NOT_FOUND: 'Activity not found',
  INVALID_ACTIVITY_DATA: 'Invalid activity data provided',
  INVALID_DATE_RANGE: 'End time must be after start time',

  // Finance
  FINANCE_NOT_FOUND: 'Finance record not found',
  INVALID_FINANCE_DATA: 'Invalid finance data provided',
  INVALID_AMOUNT: 'Amount must be a positive number',

  // Project
  PROJECT_NOT_FOUND: 'Project not found',
  INVALID_PROJECT_DATA: 'Invalid project data provided',

  // Code Activity
  CODE_ACTIVITY_NOT_FOUND: 'Code activity not found',
  INVALID_CODE_ACTIVITY_DATA: 'Invalid code activity data provided',

  // Repository
  REPOSITORY_NOT_FOUND: 'Repository not found',
  INVALID_REPOSITORY_DATA: 'Invalid repository data provided',

  // Commit
  COMMIT_NOT_FOUND: 'Commit not found',
  INVALID_COMMIT_DATA: 'Invalid commit data provided',

  // General
  INTERNAL_SERVER_ERROR: 'Internal server error',
  BAD_REQUEST: 'Bad request',
  FORBIDDEN: 'You do not have permission to perform this action',
  NOT_FOUND: 'Resource not found',
  INVALID_INPUT: 'Invalid input provided',
} as const;

/**
 * Activity types enum
 */
export enum ActivityType {
  WORK = 'work',
  PERSONAL = 'personal',
  HEALTH = 'health',
  LEARNING = 'learning',
  EXERCISE = 'exercise',
  SOCIALIZING = 'socializing',
  ENTERTAINMENT = 'entertainment',
  SLEEP = 'sleep',
  OTHER = 'other',
}

/**
 * Finance types enum
 */
export enum FinanceType {
  EXPENSE = 'expense',
  INCOME = 'income',
}

/**
 * Finance categories enum
 */
export enum FinanceCategory {
  FOOD = 'food',
  TRANSPORT = 'transport',
  ENTERTAINMENT = 'entertainment',
  UTILITIES = 'utilities',
  HEALTHCARE = 'healthcare',
  SALARY = 'salary',
  FREELANCE = 'freelance',
  INVESTMENT = 'investment',
  SAVINGS = 'savings',
  EQUIPMENT = 'equipment',
  SOFTWARE = 'software',
  SUBSCRIPTIONS = 'subscriptions',
  OTHER = 'other',
}

/**
 * Project status enum
 */
export enum ProjectStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  ON_HOLD = 'on-hold',
}

/**
 * Code activity types enum
 */
export enum CodeActivityType {
  CODING = 'coding',
  RND = 'r&d',
  RESEARCH = 'research',
  REFACTOR = 'refactor',
  REVIEW = 'review',
  OTHER = 'other',
}

/**
 * Code activity status enum
 */
export enum CodeActivityStatus {
  IN_PROGRESS = 'in-progress',
  COMPLETED = 'completed',
  PAUSED = 'paused',
}

/**
 * Pagination defaults
 */
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

/**
 * Cache TTL in seconds
 */
export const CACHE_TTL = {
  SHORT: 5 * 60, // 5 minutes
  MEDIUM: 15 * 60, // 15 minutes
  LONG: 60 * 60, // 1 hour
} as const;
