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
import { BarChart3, TrendingUp, Activity, CreditCard, Briefcase, CheckCircle } from 'lucide-react';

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
        <div className="mb-6 p-4 bg-red-900 border border-red-700 rounded-lg">
          <p className="text-red-200">{error}</p>
        </div>
      )}

      {/* Welcome Section */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white">
          Welcome back, {user?.email?.split('@')[0]}
        </h2>
        <p className="text-gray-400 mt-2">Track your progress and manage your activities</p>
      </div>

      {/* Stats Grid - Clean and Simple */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Projects Card */}
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Active Projects</p>
              <p className="text-3xl font-bold text-white mt-2">
                {stats?.total_projects || 0}
              </p>
            </div>
            <Briefcase className="text-blue-400" size={32} />
          </CardBody>
        </Card>

        {/* Commits Card */}
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Weekly Commits</p>
              <p className="text-3xl font-bold text-white mt-2">
                {stats?.total_commits_this_week || 0}
              </p>
            </div>
            <CheckCircle className="text-green-400" size={32} />
          </CardBody>
        </Card>

        {/* Income Card */}
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Income</p>
              <p className="text-3xl font-bold text-white mt-2">
                {financeSummary?.income ? formatCurrency(financeSummary.income) : '$0'}
              </p>
            </div>
            <BarChart3 className="text-purple-400" size={32} />
          </CardBody>
        </Card>

        {/* Expenses Card */}
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Expenses</p>
              <p className="text-3xl font-bold text-white mt-2">
                {financeSummary?.expenses ? formatCurrency(financeSummary.expenses) : '$0'}
              </p>
            </div>
            <TrendingUp className="text-orange-400" size={32} />
          </CardBody>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activities */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Recent Activities</h3>
                <a href="/activities" className="text-sm text-blue-400 hover:text-blue-300">View all →</a>
              </div>
            </CardHeader>
            <CardBody>
              {recentActivities.length > 0 ? (
                <div className="space-y-4">
                  {recentActivities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-start space-x-4 pb-4 border-b border-gray-700 last:border-0"
                    >
                      <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Activity className="text-blue-400" size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-white">
                          {activity.name}
                        </h4>
                        <p className="text-sm text-gray-400 mt-1">
                          {activity.category} • {activity.description}
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                          {new Date(activity.start_time).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-8">No activities yet</p>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Projects Overview */}
        <div>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Active Projects</h3>
                <a href="/projects" className="text-sm text-blue-400 hover:text-blue-300">View all →</a>
              </div>
            </CardHeader>
            <CardBody>
              {projects.length > 0 ? (
                <div className="space-y-4">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      className="pb-4 border-b border-gray-700 last:border-0"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-white flex-1">
                          {project.name}
                        </h4>
                        {project.is_billable && (
                          <CreditCard size={14} className="text-blue-400" />
                        )}
                      </div>
                      <div className="mt-2">
                        <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${
                          project.status === 'active'
                            ? 'bg-green-600/30 text-green-300'
                            : 'bg-gray-600/30 text-gray-300'
                        }`}>
                          {project.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-8">No projects yet</p>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
