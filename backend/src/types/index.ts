/**
 * Core TypeScript interfaces for the Activity Tracker application
 */

/**
 * User entity - represents an application user
 */
export interface User {
  id: number;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Activity entity - represents a general activity tracked by user
 */
export interface Activity {
  id: number;
  user_id: number;
  name: string;
  category: string;
  description: string | null;
  start_time: Date;
  end_time: Date;
  energy_level: number | null;
  mood: string | null;
  location: string | null;
  tools_used: string | null;
  breaks_count: number;
  tags: string[];
  notes: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Finance entity - represents financial transactions
 */
export interface Finance {
  id: number;
  user_id: number;
  amount: string;
  type: 'expense' | 'income';
  category: string;
  description: string | null;
  vendor_or_client: string | null;
  payment_method: string | null;
  is_recurring: boolean;
  recurring_frequency: string | null;
  project_id: number | null;
  tax_category: string | null;
  receipt_url: string | null;
  transaction_date: Date;
  tags: string[];
  notes: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Project entity - represents a project tracked by user
 */
export interface Project {
  id: number;
  user_id: number;
  name: string;
  description: string | null;
  status: 'active' | 'archived' | 'on-hold';
  start_date: Date | null;
  end_date: Date | null;
  technology_stack: string | null;
  tags: string[];
  github_repos: string[];
  is_billable: boolean;
  billing_rate: number | null;
  project_budget: number | null;
  currency: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * CodeActivity entity - represents coding/development activities
 */
export interface CodeActivity {
  id: number;
  user_id: number;
  project_id: number;
  activity_type: 'coding' | 'r&d' | 'research' | 'refactor' | 'review' | 'other';
  description: string | null;
  duration_minutes: number | null;
  start_time: Date | null;
  end_time: Date | null;
  status: 'in-progress' | 'completed' | 'paused';
  priority: string | null;
  effort_level: number | null;
  complexity: number | null;
  tags: string[];
  notes: string | null;
  linked_commits_count: number;
  total_files_changed: number;
  total_additions: number;
  total_deletions: number;
  created_at: Date;
  updated_at: Date;
}

/**
 * Repository entity - represents a git repository
 */
export interface Repository {
  id: number;
  user_id: number;
  project_id: number | null;
  repo_name: string;
  local_path: string | null;
  remote_url: string | null;
  webhook_secret: string | null;
  last_sync_at: Date | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

/**
 * Commit entity - represents a git commit
 */
export interface Commit {
  id: number;
  user_id: number;
  project_id: number | null;
  repository_id: number;
  commit_hash: string;
  branch: string;
  message: string | null;
  files_changed: number;
  additions: number;
  deletions: number;
  author_name: string | null;
  author_email: string | null;
  timestamp: Date;
  linked_code_activity_id: number | null;
  commit_type?: string;
  commit_category?: string;
  commit_tags?: string[];
  analyzed_at?: Date;
  created_at: Date;
  updated_at: Date;
}

/**
 * JWT Payload for authentication tokens
 */
export interface AuthPayload {
  userId: number;
  email: string;
  iat?: number;
  exp?: number;
}

/**
 * Generic API response envelope
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: string | null;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}
