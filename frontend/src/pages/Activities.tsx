/**
 * Activities page
 * Lists and manages user activities
 */

import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Card, CardBody } from '../components/Card';
import { Button } from '../components/Button';
import activityService from '../services/activityService';
import type { Activity } from '../types';
import { formatDateTime, formatDuration } from '../utils/format';
import { Edit2, Trash2, Plus } from 'lucide-react';

export function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadActivities();
  }, []);

  const loadActivities = async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await activityService.getActivities();
      setActivities(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load activities');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (activityId: number) => {
    if (window.confirm('Are you sure you want to delete this activity?')) {
      try {
        await activityService.deleteActivity(activityId);
        setActivities(activities.filter((a) => a.id !== activityId));
      } catch (err: any) {
        setError(err.message || 'Failed to delete activity');
      }
    }
  };

  const getDurationMinutes = (startTime: string, endTime: string): number => {
    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();
    return Math.round((end - start) / (1000 * 60));
  };

  return (
    <Layout title="Activities">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Header with Create Button */}
      <div className="mb-6 flex justify-end">
        <Button variant="primary" className="flex items-center space-x-2">
          <Plus size={20} />
          <span>Log Activity</span>
        </Button>
      </div>

      {/* Activities List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : activities.length > 0 ? (
        <div className="space-y-4">
          {activities.map((activity) => {
            const duration = getDurationMinutes(activity.start_time, activity.end_time);
            return (
              <Card key={activity.id} hover>
                <CardBody className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {activity.name}
                        </h3>
                        <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {activity.category}
                        </span>
                      </div>

                      {activity.description && (
                        <p className="text-sm text-gray-600 mt-2">{activity.description}</p>
                      )}

                      <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-xs text-gray-600">Duration</p>
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            {formatDuration(duration)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-600">Start Time</p>
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            {formatDateTime(activity.start_time)}
                          </p>
                        </div>

                        {activity.mood && (
                          <div>
                            <p className="text-xs text-gray-600">Mood</p>
                            <p className="text-sm font-medium text-gray-900 mt-1">
                              {activity.mood}
                            </p>
                          </div>
                        )}

                        {activity.energy_level && (
                          <div>
                            <p className="text-xs text-gray-600">Energy</p>
                            <p className="text-sm font-medium text-gray-900 mt-1">
                              {activity.energy_level}/10
                            </p>
                          </div>
                        )}
                      </div>

                      {activity.tags && activity.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {activity.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="inline-block px-2 py-1 text-xs bg-purple-50 text-purple-700 rounded"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex space-x-2 ml-4">
                      <Button variant="outline" size="sm">
                        <Edit2 size={16} />
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDelete(activity.id)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardBody className="text-center py-12">
            <p className="text-gray-600 mb-4">No activities logged yet</p>
            <Button variant="primary">Log your first activity</Button>
          </CardBody>
        </Card>
      )}
    </Layout>
  );
}
