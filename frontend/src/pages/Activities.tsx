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
        <div className="modal-wrapper">
          <div className="modal">
            <div className="modal-header">
              <h2>
                {editingActivity ? 'Edit Activity' : 'Log Activity'}
              </h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingActivity(null);
                }}
                className="modal-close"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <form className="modal-form">
                <div className="form-grid">
                  <div className="form-field form-field-full">
                    <label htmlFor="name">
                      Activity Name <span className="required">*</span>
                    </label>
                    <input
                      id="name"
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="e.g., Project Development"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="category">
                      Category <span className="required">*</span>
                    </label>
                    <input
                      id="category"
                      type="text"
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                      placeholder="e.g., Work, Exercise, Study"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="mood">
                      Mood
                    </label>
                    <input
                      id="mood"
                      type="text"
                      value={formData.mood}
                      onChange={(e) =>
                        setFormData({ ...formData, mood: e.target.value })
                      }
                      placeholder="e.g., Happy, Focused"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="start_time">
                      Start Time <span className="required">*</span>
                    </label>
                    <input
                      id="start_time"
                      type="datetime-local"
                      value={formData.start_time}
                      onChange={(e) =>
                        setFormData({ ...formData, start_time: e.target.value })
                      }
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="end_time">
                      End Time <span className="required">*</span>
                    </label>
                    <input
                      id="end_time"
                      type="datetime-local"
                      value={formData.end_time}
                      onChange={(e) =>
                        setFormData({ ...formData, end_time: e.target.value })
                      }
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="energy_level">
                      Energy Level (1-10)
                    </label>
                    <input
                      id="energy_level"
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
                    />
                  </div>

                  <div className="form-field form-field-full">
                    <label htmlFor="description">
                      Description
                    </label>
                    <textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                      placeholder="Activity details"
                      rows={3}
                    />
                  </div>

                  <div className="form-field form-field-full">
                    <label htmlFor="tags">
                      Tags (comma-separated)
                    </label>
                    <input
                      id="tags"
                      type="text"
                      value={formData.tags}
                      onChange={(e) =>
                        setFormData({ ...formData, tags: e.target.value })
                      }
                      placeholder="e.g., important, urgent, project-x"
                    />
                  </div>
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <div className="modal-actions">
                <button
                  className="btn btn-cancel"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingActivity(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={
                    editingActivity ? handleUpdateActivity : handleCreateActivity
                  }
                >
                  {editingActivity ? 'Update' : 'Log'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
