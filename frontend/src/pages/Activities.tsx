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
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    start_time: '',
    end_time: '',
    energy_level: 5,
    mood: '',
    tags: '',
  });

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

  const handleCreateActivity = async () => {
    if (!formData.name.trim()) {
      setError('Activity name is required');
      return;
    }
    if (!formData.category.trim()) {
      setError('Category is required');
      return;
    }
    if (!formData.start_time || !formData.end_time) {
      setError('Start and end times are required');
      return;
    }
    try {
      const tagsArray = formData.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const newActivity = await activityService.createActivity({
        name: formData.name,
        category: formData.category,
        description: formData.description || undefined,
        start_time: formData.start_time,
        end_time: formData.end_time,
        energy_level: formData.energy_level || undefined,
        mood: formData.mood || undefined,
        tags: tagsArray,
      });
      setActivities([newActivity, ...activities]);
      setShowCreateModal(false);
      resetForm();
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to create activity');
    }
  };

  const handleUpdateActivity = async () => {
    if (!editingActivity || !formData.name.trim()) {
      setError('Activity name is required');
      return;
    }
    try {
      const tagsArray = formData.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const updated = await activityService.updateActivity(editingActivity.id, {
        name: formData.name,
        category: formData.category,
        description: formData.description || undefined,
        start_time: formData.start_time,
        end_time: formData.end_time,
        energy_level: formData.energy_level || undefined,
        mood: formData.mood || undefined,
        tags: tagsArray,
      });
      setActivities(
        activities.map((a) => (a.id === updated.id ? updated : a))
      );
      setShowCreateModal(false);
      setEditingActivity(null);
      resetForm();
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to update activity');
    }
  };

  const handleEditActivity = (activity: Activity) => {
    setEditingActivity(activity);
    setFormData({
      name: activity.name,
      category: activity.category,
      description: activity.description || '',
      start_time: activity.start_time,
      end_time: activity.end_time,
      energy_level: activity.energy_level || 5,
      mood: activity.mood || '',
      tags: activity.tags ? activity.tags.join(', ') : '',
    });
    setShowCreateModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      description: '',
      start_time: '',
      end_time: '',
      energy_level: 5,
      mood: '',
      tags: '',
    });
  };

  const openCreateModal = () => {
    setEditingActivity(null);
    resetForm();
    setShowCreateModal(true);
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
        <Button
          variant="primary"
          className="flex items-center space-x-2"
          onClick={openCreateModal}
        >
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditActivity(activity)}
                      >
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
            <Button variant="primary" onClick={openCreateModal}>
              Log your first activity
            </Button>
          </CardBody>
        </Card>
      )}

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-2xl font-bold">
                {editingActivity ? 'Edit Activity' : 'Log Activity'}
              </h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingActivity(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Activity Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Project Development"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category *
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Work, Exercise, Study"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mood
                  </label>
                  <input
                    type="text"
                    value={formData.mood}
                    onChange={(e) =>
                      setFormData({ ...formData, mood: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Happy, Focused"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.start_time}
                    onChange={(e) =>
                      setFormData({ ...formData, start_time: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.end_time}
                    onChange={(e) =>
                      setFormData({ ...formData, end_time: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Energy Level (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.energy_level}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        energy_level: parseInt(e.target.value) || 5,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Activity details"
                    rows={3}
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) =>
                      setFormData({ ...formData, tags: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., important, urgent, project-x"
                  />
                </div>
              </div>
              <div className="flex space-x-3 mt-6">
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingActivity(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={
                    editingActivity ? handleUpdateActivity : handleCreateActivity
                  }
                >
                  {editingActivity ? 'Update' : 'Log'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </Layout>
  );
}
