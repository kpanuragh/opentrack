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
import { BarChart3, TrendingUp, Activity, CreditCard, Briefcase, Plus, Clock, CheckCircle, Target } from 'lucide-react';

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
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Welcome back, {user?.email?.split('@')[0]}! 👋
            </h2>
            <p className="text-gray-400 mt-2">Track your progress and manage your activities</p>
          </div>
          <div className="hidden md:flex gap-3">
            <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition">
              <Plus size={18} /> New Activity
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition">
              <Target size={18} /> New Project
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid with Gradient Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Projects Card */}
        <div className="relative overflow-hidden rounded-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-blue-600/5"></div>
          <Card>
            <CardBody className="flex items-start space-x-4 relative z-10">
              <div className="p-3 bg-blue-600/30 rounded-lg border border-blue-500/50">
                <Briefcase className="text-blue-400" size={24} />
              </div>
              <div className="flex-1">
                <p className="text-gray-400 text-sm font-medium">Active Projects</p>
                <p className="text-3xl font-bold text-white mt-1">
                  {stats?.total_projects || 0}
                </p>
                <p className="text-xs text-gray-500 mt-2">Keep building 🚀</p>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Commits Card */}
        <div className="relative overflow-hidden rounded-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-green-600/20 to-green-600/5"></div>
          <Card>
            <CardBody className="flex items-start space-x-4 relative z-10">
              <div className="p-3 bg-green-600/30 rounded-lg border border-green-500/50">
                <CheckCircle className="text-green-400" size={24} />
              </div>
              <div className="flex-1">
                <p className="text-gray-400 text-sm font-medium">Weekly Commits</p>
                <p className="text-3xl font-bold text-white mt-1">
                  {stats?.total_commits_this_week || 0}
                </p>
                <p className="text-xs text-gray-500 mt-2">Stay consistent 📈</p>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Income Card */}
        <div className="relative overflow-hidden rounded-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 to-purple-600/5"></div>
          <Card>
            <CardBody className="flex items-start space-x-4 relative z-10">
              <div className="p-3 bg-purple-600/30 rounded-lg border border-purple-500/50">
                <BarChart3 className="text-purple-400" size={24} />
              </div>
              <div className="flex-1">
                <p className="text-gray-400 text-sm font-medium">Total Income</p>
                <p className="text-3xl font-bold text-white mt-1">
                  {financeSummary?.income ? formatCurrency(financeSummary.income) : '$0'}
                </p>
                <p className="text-xs text-gray-500 mt-2">Earning well 💰</p>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Expenses Card */}
        <div className="relative overflow-hidden rounded-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-orange-600/20 to-orange-600/5"></div>
          <Card>
            <CardBody className="flex items-start space-x-4 relative z-10">
              <div className="p-3 bg-orange-600/30 rounded-lg border border-orange-500/50">
                <TrendingUp className="text-orange-400" size={24} />
              </div>
              <div className="flex-1">
                <p className="text-gray-400 text-sm font-medium">Total Expenses</p>
                <p className="text-3xl font-bold text-white mt-1">
                  {financeSummary?.expenses ? formatCurrency(financeSummary.expenses) : '$0'}
                </p>
                <p className="text-xs text-gray-500 mt-2">Track spending 📊</p>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activities */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">📋 Recent Activities</h3>
                <a href="/activities" className="text-sm text-blue-400 hover:text-blue-300">View all</a>
              </div>
            </CardHeader>
            <CardBody>
              {recentActivities.length > 0 ? (
                <div className="space-y-4">
                  {recentActivities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-start space-x-4 pb-4 border-b border-gray-700 last:border-0 hover:bg-gray-800/50 p-3 rounded-lg transition"
                    >
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-600/40 to-blue-700/20 rounded-lg flex items-center justify-center flex-shrink-0 border border-blue-500/30">
                        <Clock className="text-blue-400" size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-white">
                          {activity.name}
                        </h4>
                        <p className="text-sm text-gray-400 mt-1">
                          {activity.category} • {activity.description}
                        </p>
                        <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                          <Clock size={12} /> {new Date(activity.start_time).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Activity size={40} className="mx-auto text-gray-600 mb-3" />
                  <p className="text-gray-400">No activities yet. Create one to get started!</p>
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Quick Stats Sidebar */}
        <div className="space-y-6">
          {/* Projects Overview */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-white">📁 Active Projects</h3>
            </CardHeader>
            <CardBody>
              {projects.length > 0 ? (
                <div className="space-y-3">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      className="pb-3 border-b border-gray-700 last:border-0 last:pb-0 hover:bg-gray-800/50 p-2 rounded transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-white flex-1">
                          {project.name}
                        </h4>
                        {project.is_billable && (
                          <CreditCard size={14} className="text-yellow-400 flex-shrink-0" />
                        )}
                      </div>
                      <div className="mt-2">
                        <span className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${
                          project.status === 'active'
                            ? 'bg-green-600/30 text-green-300 border border-green-500/50'
                            : 'bg-gray-700/50 text-gray-300 border border-gray-600/50'
                        }`}>
                          {project.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Briefcase size={32} className="mx-auto text-gray-600 mb-2" />
                  <p className="text-gray-400 text-sm">No projects yet</p>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-white">⚡ Quick Actions</h3>
            </CardHeader>
            <CardBody className="space-y-3">
              <a href="/activities" className="block w-full px-4 py-2 bg-blue-600/20 border border-blue-500/50 text-blue-300 rounded-lg hover:bg-blue-600/30 transition text-sm font-medium text-center">
                Log Activity
              </a>
              <a href="/projects" className="block w-full px-4 py-2 bg-green-600/20 border border-green-500/50 text-green-300 rounded-lg hover:bg-green-600/30 transition text-sm font-medium text-center">
                New Project
              </a>
              <a href="/finances" className="block w-full px-4 py-2 bg-purple-600/20 border border-purple-500/50 text-purple-300 rounded-lg hover:bg-purple-600/30 transition text-sm font-medium text-center">
                Record Transaction
              </a>
            </CardBody>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
