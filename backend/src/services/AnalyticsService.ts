/**
 * Analytics service
 * Business logic for contribution graphs, heatmaps, and work session detection
 */

import { getDatabase } from '../config/database';

export interface ContributionHeatmapEntry {
  date: string;
  count: number;
  intensity: number;
}

export interface WorkSession {
  startTime: Date;
  endTime: Date;
  commitCount: number;
  projectId?: number;
  suggestedName: string;
}

/**
 * AnalyticsService - Handles analytics and insights about user activity
 */
export class AnalyticsService {
  /**
   * Get contribution heatmap data for a specified time range
   * @param userId - ID of the user
   * @param range - Time range: 'week' (7 days), 'month' (30 days), or 'year' (365 days)
   * @returns Array of daily contribution data with intensity scores
   */
  static async getContributionHeatmap(
    userId: number,
    range: 'week' | 'month' | 'year' = 'month'
  ): Promise<ContributionHeatmapEntry[]> {
    const days = range === 'week' ? 7 : range === 'month' ? 30 : 365;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const commits = await getDatabase()('commits')
      .select(
        getDatabase().raw("DATE(timestamp) as date"),
        getDatabase().raw('COUNT(*) as count')
      )
      .where({ user_id: userId })
      .andWhere('timestamp', '>=', startDate)
      .groupBy(getDatabase().raw("DATE(timestamp)"))
      .orderBy('date');

    const maxCount = Math.max(...commits.map((c: any) => c.count), 1);
    return commits.map((c: any) => ({
      date: c.date,
      count: c.count,
      intensity: c.count / maxCount,
    }));
  }

  /**
   * Get contributions aggregated by day of week
   * @param userId - ID of the user
   * @returns Object with day names as keys and commit counts as values
   */
  static async getContributionByDay(
    userId: number
  ): Promise<Record<string, number>> {
    const dayNames = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    const commits = await getDatabase()('commits')
      .select(
        getDatabase().raw("EXTRACT(DOW FROM timestamp)::int as day"),
        getDatabase().raw('COUNT(*) as count')
      )
      .where({ user_id: userId })
      .groupBy(getDatabase().raw("EXTRACT(DOW FROM timestamp)::int"));

    const result: Record<string, number> = {};
    dayNames.forEach((day) => {
      result[day] = 0;
    });

    for (const row of commits) {
      result[dayNames[row.day]] = row.count;
    }

    return result;
  }

  /**
   * Get contributions aggregated by hour of day
   * @param userId - ID of the user
   * @returns Object with hour strings (00-23) as keys and commit counts as values
   */
  static async getContributionByHour(
    userId: number
  ): Promise<Record<string, number>> {
    const commits = await getDatabase()('commits')
      .select(
        getDatabase().raw("EXTRACT(HOUR FROM timestamp)::int as hour"),
        getDatabase().raw('COUNT(*) as count')
      )
      .where({ user_id: userId })
      .groupBy(getDatabase().raw("EXTRACT(HOUR FROM timestamp)::int"));

    const result: Record<string, number> = {};
    for (let i = 0; i < 24; i++) {
      result[String(i).padStart(2, '0')] = 0;
    }

    for (const row of commits) {
      result[String(row.hour).padStart(2, '0')] = row.count;
    }

    return result;
  }

  /**
   * Auto-detect work sessions from commits using time gap clustering
   * Sessions are created when there's a gap greater than timeGapMinutes
   * between consecutive commits
   * @param userId - ID of the user
   * @param timeGapMinutes - Time gap threshold in minutes (default 30)
   * @returns Array of detected work sessions with suggested names
   */
  static async detectWorkSessions(
    userId: number,
    timeGapMinutes: number = 30
  ): Promise<WorkSession[]> {
    const commits = await getDatabase()('commits')
      .select('*')
      .where({ user_id: userId })
      .orderBy('timestamp', 'asc')
      .limit(1000);

    if (commits.length === 0) return [];

    const timeGapMs = timeGapMinutes * 60 * 1000;
    const sessions: WorkSession[] = [];
    let currentSession: any[] = [];

    for (const commit of commits) {
      if (currentSession.length === 0) {
        currentSession = [commit];
      } else {
        const lastCommitTime = new Date(
          currentSession[currentSession.length - 1].timestamp
        ).getTime();
        const currentCommitTime = new Date(commit.timestamp).getTime();

        if (currentCommitTime - lastCommitTime > timeGapMs) {
          // Session ended - save the current session and start a new one
          const suggestedName = this.generateSessionName(currentSession);
          sessions.push({
            startTime: new Date(currentSession[0].timestamp),
            endTime: new Date(
              currentSession[currentSession.length - 1].timestamp
            ),
            commitCount: currentSession.length,
            projectId: currentSession[0].project_id,
            suggestedName,
          });
          currentSession = [commit];
        } else {
          currentSession.push(commit);
        }
      }
    }

    // Add the last session
    if (currentSession.length > 0) {
      const suggestedName = this.generateSessionName(currentSession);
      sessions.push({
        startTime: new Date(currentSession[0].timestamp),
        endTime: new Date(currentSession[currentSession.length - 1].timestamp),
        commitCount: currentSession.length,
        projectId: currentSession[0].project_id,
        suggestedName,
      });
    }

    return sessions;
  }

  /**
   * Generate a suggested name for a work session based on commit messages
   * Extracts keywords from the first commit message in the session
   * @param commits - Array of commits in the session
   * @returns Suggested session name
   */
  private static generateSessionName(commits: any[]): string {
    const messages = commits
      .map((c: any) => c.message)
      .filter(Boolean)
      .filter((m: string) => m.trim().length > 0);

    // Extract keywords from first message
    if (messages.length > 0) {
      const firstMsg = messages[0];
      // Remove special characters and extract words of length > 3
      const keywords = firstMsg
        .replace(/[^a-z0-9\s]/gi, '')
        .split(/\s+/)
        .filter((w: string) => w.length > 3)
        .slice(0, 2);

      if (keywords.length > 0) {
        return keywords
          .map((k: string) => k.charAt(0).toUpperCase() + k.slice(1))
          .join(' ');
      }
    }

    return `Work Session (${commits.length} commits)`;
  }
}
