/**
 * Analytics page
 * Shows various analytics visualizations
 */

import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Card, CardBody, CardHeader } from '../components/Card';
import analyticsService from '../services/analyticsService';
import { BarChart, Bar, PieChart, Pie, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export function Analytics() {
  const [commitsByDay, setCommitsByDay] = useState<any[]>([]);
  const [commitsByHour, setCommitsByHour] = useState<any[]>([]);
  const [workSessions, setWorkSessions] = useState<any[]>([]);
  const [commitAnalysis, setCommitAnalysis] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadAnalyticsData();
  }, []);

  const loadAnalyticsData = async () => {
    try {
      setIsLoading(true);
      setError('');

      const [dayData, hourData, sessionsData, analysisData] = await Promise.all([
        analyticsService.getCommitsByDayOfWeek().catch(() => []),
        analyticsService.getCommitsByHourOfDay().catch(() => []),
        analyticsService.getWorkSessions().catch(() => []),
        analyticsService.getCommitAnalysis().catch(() => ({})),
      ]);

      setCommitsByDay(dayData);
      setCommitsByHour(hourData);
      setWorkSessions(sessionsData);
      setCommitAnalysis(analysisData);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <Layout title="Analytics">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Analytics">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      <div className="space-y-6">
        {/* Commits by Day of Week */}
        {commitsByDay.length > 0 && (
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">Commits by Day of Week</h3>
            </CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={commitsByDay}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="commits" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
        )}

        {/* Commits by Hour of Day */}
        {commitsByHour.length > 0 && (
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">Commits by Hour of Day</h3>
            </CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={commitsByHour}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="hour" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="commits" stroke="#3b82f6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
        )}

        {/* Work Sessions */}
        {workSessions.length > 0 && (
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">Work Sessions</h3>
            </CardHeader>
            <CardBody>
              <div className="space-y-4">
                {workSessions.slice(0, 10).map((session: any, idx: number) => (
                  <div key={idx} className="pb-4 border-b border-gray-200 last:border-0">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {session.date || `Session ${idx + 1}`}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          {session.duration_minutes ? `${session.duration_minutes} minutes` : 'Duration unknown'}
                        </p>
                      </div>
                      <span className="inline-block px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                        {session.commits_count || 0} commits
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        )}

        {/* Commit Analysis */}
        {commitAnalysis && Object.keys(commitAnalysis).length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Type */}
            {commitAnalysis.by_type && Object.keys(commitAnalysis.by_type).length > 0 && (
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold text-gray-900">Commits by Type</h3>
                </CardHeader>
                <CardBody>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={Object.entries(commitAnalysis.by_type).map(([type, count]) => ({
                          name: type,
                          value: count as number,
                        }))}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {Object.entries(commitAnalysis.by_type).map(([_, __], index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardBody>
              </Card>
            )}

            {/* By Category */}
            {commitAnalysis.by_category &&
              Object.keys(commitAnalysis.by_category).length > 0 && (
                <Card>
                  <CardHeader>
                    <h3 className="text-lg font-semibold text-gray-900">Commits by Category</h3>
                  </CardHeader>
                  <CardBody>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={Object.entries(commitAnalysis.by_category).map(
                            ([category, count]) => ({
                              name: category,
                              value: count as number,
                            })
                          )}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, value }) => `${name}: ${value}`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {Object.entries(commitAnalysis.by_category).map(([_, __], index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardBody>
                </Card>
              )}
          </div>
        )}

        {!commitsByDay.length &&
          !commitsByHour.length &&
          !workSessions.length &&
          !commitAnalysis && (
            <Card>
              <CardBody className="text-center py-12">
                <p className="text-gray-600">
                  No analytics data available yet. Start tracking your commits!
                </p>
              </CardBody>
            </Card>
          )}
      </div>
    </Layout>
  );
}
