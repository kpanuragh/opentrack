/**
 * Project service
 * Business logic for project CRUD operations and reporting
 */

import { Project } from '../types/index';
import { ProjectModel } from '../models/Project';
import { AppErrors } from '../utils/AppError';
import { getDatabase } from '../config/database';

export interface ProjectSummary {
  project_id: number;
  project_name: string;
  status: string;
  total_hours: number;
  total_activities: number;
  total_commits: number;
  is_billable: boolean;
  billable_hours?: number;
  billing_rate?: number;
  earned?: number;
  project_budget?: number;
  budget_used?: number;
  budget_remaining?: number;
  budget_percentage?: number;
}

export interface ProjectTimeline {
  project_id: number;
  activities: Array<{
    activity_id: number;
    task_name: string;
    start_time: Date;
    end_time?: Date;
    duration_hours: number;
    git_branch?: string;
    commits: Array<{
      hash: string;
      message: string;
      timestamp: Date;
    }>;
    tech_stack: string[];
  }>;
}

export interface BillingData {
  project_id: number;
  project_name: string;
  billing_rate: number;
  project_budget: number;
  currency: string;
  by_period: Array<{
    period: string;
    hours: number;
    earnings: number;
  }>;
  total: {
    hours: number;
    earnings: number;
  };
  budget_status: {
    total_budget: number;
    used: number;
    remaining: number;
    percentage_used: number;
  };
}

/**
 * ProjectService - Handles all project business logic
 */
export class ProjectService {
  /**
   * Create a new project
   */
  static async create(
    userId: number,
    data: Omit<Project, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Project> {
    if (data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot create project for another user');
    }

    const projectData = {
      ...data,
      github_repos: JSON.stringify(data.github_repos || []),
    } as any;

    const project = await ProjectModel.create(projectData);

    return {
      ...project,
      github_repos: Array.isArray((project as any).github_repos)
        ? (project as any).github_repos
        : JSON.parse((project as any).github_repos || '[]'),
    } as Project;
  }

  /**
   * Get project by ID (user-scoped)
   */
  static async getById(userId: number, id: number): Promise<Project | null> {
    const project = await ProjectModel.findByUserAndId(userId, id);
    if (!project) return null;

    return {
      ...project,
      github_repos: Array.isArray((project as any).github_repos)
        ? (project as any).github_repos
        : JSON.parse(((project as any).github_repos || '[]')),
    } as Project;
  }

  /**
   * Get all projects for user
   */
  static async getByUser(
    userId: number,
    status?: string,
    is_billable?: boolean,
    limit: number = 50,
    offset: number = 0
  ): Promise<Project[]> {
    const projects = await ProjectModel.findByUserWithFilters(
      userId,
      status,
      is_billable,
      limit,
      offset
    );

    return projects.map((p: any) => ({
      ...p,
      github_repos: Array.isArray(p.github_repos)
        ? p.github_repos
        : JSON.parse((p.github_repos || '[]')),
    } as Project));
  }

  /**
   * Update project
   */
  static async update(
    userId: number,
    id: number,
    data: Partial<Omit<Project, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Project | null> {
    // Verify user owns this project
    const existing = await this.getById(userId, id);
    if (!existing) return null;

    // Prevent changing user_id
    if (data.user_id && data.user_id !== userId) {
      throw AppErrors.forbidden('Cannot change project owner');
    }

    const updateData = {
      ...data,
      ...(data.github_repos && {
        github_repos: JSON.stringify(data.github_repos),
      }),
    } as any;

    const updated = await ProjectModel.update(id, updateData);

    if (!updated) return null;

    return {
      ...updated,
      github_repos: Array.isArray((updated as any).github_repos)
        ? (updated as any).github_repos
        : JSON.parse(((updated as any).github_repos || '[]')),
    } as Project;
  }

  /**
   * Delete project (soft delete - archives)
   */
  static async delete(userId: number, id: number): Promise<boolean> {
    const existing = await this.getById(userId, id);
    if (!existing) return false;

    return ProjectModel.delete(id);
  }

  /**
   * Get project summary (hours, commits, earnings)
   */
  static async getSummary(userId: number, projectId: number): Promise<ProjectSummary | null> {
    const project = await this.getById(userId, projectId);
    if (!project) return null;

    // Get activities for this project
    const activities = await getDatabase()('activities')
      .where({ user_id: userId, project_id: projectId });

    // Calculate total hours
    let totalHours = 0;
    activities.forEach(activity => {
      if (activity.start_time && activity.end_time) {
        const duration =
          (new Date(activity.end_time).getTime() - new Date(activity.start_time).getTime()) /
          (1000 * 60 * 60); // Convert ms to hours
        totalHours += duration;
      }
    });

    // Get commits (simplified - count commits with matching repo)
    const commits = await getDatabase()('commits')
      .where({ user_id: userId });

    const totalCommits = commits.length; // In full implementation, filter by repo

    // Calculate freelance earnings
    let earned = 0;
    let budgetUsed = 0;
    let budgetRemaining = 0;
    let budgetPercentage = 0;

    if (project.is_billable && project.billing_rate) {
      earned = totalHours * project.billing_rate;
      budgetUsed = earned;
      budgetRemaining = (project.project_budget || 0) - earned;
      budgetPercentage = project.project_budget
        ? (earned / project.project_budget) * 100
        : 0;
    }

    const result: ProjectSummary = {
      project_id: project.id,
      project_name: project.name,
      status: project.status,
      total_hours: Math.round(totalHours * 100) / 100, // Round to 2 decimals
      total_activities: activities.length,
      total_commits: totalCommits,
      is_billable: project.is_billable,
    };

    if (project.is_billable) {
      result.billable_hours = Math.round(totalHours * 100) / 100;
      if (project.billing_rate) {
        result.billing_rate = project.billing_rate;
      }
      result.earned = Math.round(earned * 100) / 100;
      if (project.project_budget) {
        result.project_budget = project.project_budget;
      }
      result.budget_used = Math.round(budgetUsed * 100) / 100;
      result.budget_remaining = Math.round(budgetRemaining * 100) / 100;
      result.budget_percentage = Math.round(budgetPercentage * 100) / 100;
    }

    return result;
  }

  /**
   * Get project timeline (activities + commits)
   */
  static async getTimeline(userId: number, projectId: number): Promise<ProjectTimeline | null> {
    const project = await this.getById(userId, projectId);
    if (!project) return null;

    const activities = await getDatabase()('activities')
      .where({ user_id: userId, project_id: projectId })
      .orderBy('start_time', 'desc');

    const timelineActivities = activities.map(activity => {
      const duration = activity.start_time && activity.end_time
        ? (new Date(activity.end_time).getTime() - new Date(activity.start_time).getTime()) / (1000 * 60 * 60)
        : 0;

      return {
        activity_id: activity.id,
        task_name: activity.name,
        start_time: new Date(activity.start_time),
        end_time: activity.end_time ? new Date(activity.end_time) : undefined,
        duration_hours: Math.round(duration * 100) / 100,
        git_branch: activity.git_branch,
        commits: [], // Would be populated from commit data
        tech_stack: activity.tools_used ? JSON.parse(activity.tools_used) : [],
      };
    });

    return {
      project_id: project.id,
      activities: timelineActivities,
    };
  }

  /**
   * Get billing summary (freelance only)
   */
  static async getBillingData(userId: number, projectId: number): Promise<BillingData | null> {
    const project = await this.getById(userId, projectId);
    if (!project || !project.is_billable) {
      return null;
    }

    const activities = await getDatabase()('activities')
      .where({ user_id: userId, project_id: projectId });

    // Group by month and calculate hours/earnings
    const byMonth: Record<string, number> = {};
    activities.forEach(activity => {
      if (activity.start_time) {
        const date = new Date(activity.start_time);
        const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

        const duration = activity.start_time && activity.end_time
          ? (new Date(activity.end_time).getTime() - new Date(activity.start_time).getTime()) / (1000 * 60 * 60)
          : 0;

        byMonth[period] = (byMonth[period] || 0) + duration;
      }
    });

    const by_period = Object.entries(byMonth).map(([period, hours]) => ({
      period,
      hours: Math.round(hours * 100) / 100,
      earnings: Math.round(hours * (project.billing_rate || 0) * 100) / 100,
    }));

    const totalHours = Object.values(byMonth).reduce((sum, h) => sum + h, 0);
    const totalEarnings = totalHours * (project.billing_rate || 0);

    return {
      project_id: project.id,
      project_name: project.name,
      billing_rate: project.billing_rate || 0,
      project_budget: project.project_budget || 0,
      currency: project.currency || 'USD',
      by_period,
      total: {
        hours: Math.round(totalHours * 100) / 100,
        earnings: Math.round(totalEarnings * 100) / 100,
      },
      budget_status: {
        total_budget: project.project_budget || 0,
        used: Math.round(totalEarnings * 100) / 100,
        remaining: Math.round(((project.project_budget || 0) - totalEarnings) * 100) / 100,
        percentage_used: project.project_budget
          ? Math.round((totalEarnings / project.project_budget) * 10000) / 100
          : 0,
      },
    };
  }
}
