/**
 * Dashboard page
 * Shows overview of projects, activities, and finances
 */

import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Card, CardBody, CardHeader } from '../components/Card';
import { useAuth } from '../context/AuthContext';
import analyticsService from '../services/analyticsService';
import projectService from '../services/projectService';
import activityService from '../services/activityService';
import financeService from '../services/financeService';
import { formatCurrency } from '../utils/format';
import { BarChart3, TrendingUp, Activity, CreditCard, Briefcase } from 'lucide-react';

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [financeSummary, setFinanceSummary] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setIsLoading(true);
        setError('');

        const [statsData, projectsData, activitiesData, summaryData] = await Promise.all([
          analyticsService.getDashboardStats().catch(() => ({})),
          projectService.getProjects({ limit: 5 }).catch(() => []),
          activityService.getActivities({ limit: 5 }).catch(() => []),
          financeService.getSummary().catch(() => ({})),
        ]);

        setStats(statsData);
        setProjects(projectsData);
        setRecentActivities(activitiesData);
        setFinanceSummary(summaryData);
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  if (isLoading) {
    return (
      <Layout title="Dashboard">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Dashboard">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Welcome Section */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.email}!
        </h2>
        <p className="text-gray-600 mt-2">Here's what's happening with your activities today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardBody className="flex items-start space-x-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Briefcase className="text-blue-600" />
            </div>
            <div>
              <p className="text-gray-600 text-sm">Active Projects</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.total_projects || 0}
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-start space-x-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Activity className="text-green-600" />
            </div>
            <div>
              <p className="text-gray-600 text-sm">This Week Commits</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.total_commits_this_week || 0}
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-start space-x-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <BarChart3 className="text-purple-600" />
            </div>
            <div>
              <p className="text-gray-600 text-sm">Income</p>
              <p className="text-2xl font-bold text-gray-900">
                {financeSummary?.income ? formatCurrency(financeSummary.income) : '$0'}
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-start space-x-4">
            <div className="p-3 bg-red-100 rounded-lg">
              <TrendingUp className="text-red-600" />
            </div>
            <div>
              <p className="text-gray-600 text-sm">Expenses</p>
              <p className="text-2xl font-bold text-gray-900">
                {financeSummary?.expenses ? formatCurrency(financeSummary.expenses) : '$0'}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activities */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">Recent Activities</h3>
            </CardHeader>
            <CardBody>
              {recentActivities.length > 0 ? (
                <div className="space-y-4">
                  {recentActivities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-start space-x-4 pb-4 border-b border-gray-200 last:border-0"
                    >
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Activity className="text-blue-600" size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-gray-900">
                          {activity.name}
                        </h4>
                        <p className="text-sm text-gray-600 mt-1">
                          {activity.category} · {activity.description}
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                          {new Date(activity.start_time).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600 text-center py-8">No activities yet</p>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Projects Overview */}
        <div>
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">Recent Projects</h3>
            </CardHeader>
            <CardBody>
              {projects.length > 0 ? (
                <div className="space-y-4">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      className="pb-4 border-b border-gray-200 last:border-0"
                    >
                      <h4 className="text-sm font-semibold text-gray-900">
                        {project.name}
                      </h4>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="inline-block px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                          {project.status}
                        </span>
                        {project.is_billable && (
                          <CreditCard size={16} className="text-blue-600" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600 text-center py-8">No projects yet</p>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
