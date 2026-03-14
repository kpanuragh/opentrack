/**
 * Code Activities page
 * Logs and tracks code development activities
 */

import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Card, CardBody } from '../components/Card';
import { Button } from '../components/Button';
import type { CodeActivity, Project } from '../types';
import { formatDuration } from '../utils/format';
import { Edit2, Trash2, Plus } from 'lucide-react';

export function CodeActivities() {
  const [activities, setActivities] = useState<CodeActivity[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingActivity, setEditingActivity] = useState<CodeActivity | null>(null);
  const [formData, setFormData] = useState({
    project_id: '',
    activity_type: 'coding',
    description: '',
    duration_minutes: '',
    start_time: '',
    end_time: '',
    status: 'in-progress',
    priority: '',
    effort_level: 5,
    complexity: 5,
    tags: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError('');
      // For now, just set empty arrays since CodeActivity service might not be fully implemented
      setActivities([]);
      setProjects([]);
    } catch (err: any) {
      setError(err.message || 'Failed to load code activities');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (activityId: number) => {
    if (window.confirm('Are you sure you want to delete this code activity?')) {
      try {
        // API call would go here
        setActivities(activities.filter((a) => a.id !== activityId));
      } catch (err: any) {
        setError(err.message || 'Failed to delete code activity');
      }
    }
  };

  const handleCreateActivity = async () => {
    if (!formData.project_id) {
      setError('Project is required');
      return;
    }
    if (!formData.activity_type) {
      setError('Activity type is required');
      return;
    }
    try {
      // API call would go here
      setShowCreateModal(false);
      resetForm();
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to create code activity');
    }
  };

  const handleUpdateActivity = async () => {
    if (!editingActivity || !formData.project_id) {
      setError('Project is required');
      return;
    }
    try {
      // API call would go here
      setShowCreateModal(false);
      setEditingActivity(null);
      resetForm();
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to update code activity');
    }
  };

  const handleEditActivity = (activity: CodeActivity) => {
    setEditingActivity(activity);
    setFormData({
      project_id: String(activity.project_id),
      activity_type: activity.activity_type,
      description: activity.description || '',
      duration_minutes: String(activity.duration_minutes || ''),
      start_time: activity.start_time || '',
      end_time: activity.end_time || '',
      status: activity.status,
      priority: activity.priority || '',
      effort_level: activity.effort_level || 5,
      complexity: activity.complexity || 5,
      tags: activity.tags ? activity.tags.join(', ') : '',
    });
    setShowCreateModal(true);
  };

  const resetForm = () => {
    setFormData({
      project_id: '',
      activity_type: 'coding',
      description: '',
      duration_minutes: '',
      start_time: '',
      end_time: '',
      status: 'in-progress',
      priority: '',
      effort_level: 5,
      complexity: 5,
      tags: '',
    });
  };

  const openCreateModal = () => {
    setEditingActivity(null);
    resetForm();
    setShowCreateModal(true);
  };

  return (
    <Layout title="Code Activities">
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
          <span>Log Code Activity</span>
        </Button>
      </div>

      {/* Code Activities List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : activities.length > 0 ? (
        <div className="space-y-4">
          {activities.map((activity) => (
            <Card key={activity.id} hover>
              <CardBody className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {activity.activity_type}
                      </h3>
                      <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {activity.status}
                      </span>
                    </div>

                    {activity.description && (
                      <p className="text-sm text-gray-600 mt-2">{activity.description}</p>
                    )}

                    <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-4">
                      {activity.duration_minutes && (
                        <div>
                          <p className="text-xs text-gray-600">Duration</p>
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            {formatDuration(activity.duration_minutes)}
                          </p>
                        </div>
                      )}

                      {activity.effort_level && (
                        <div>
                          <p className="text-xs text-gray-600">Effort</p>
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            {activity.effort_level}/10
                          </p>
                        </div>
                      )}

                      {activity.complexity && (
                        <div>
                          <p className="text-xs text-gray-600">Complexity</p>
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            {activity.complexity}/10
                          </p>
                        </div>
                      )}

                      {activity.priority && (
                        <div>
                          <p className="text-xs text-gray-600">Priority</p>
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            {activity.priority}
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
          ))}
        </div>
      ) : (
        <Card>
          <CardBody className="text-center py-12">
            <p className="text-gray-600 mb-4">No code activities logged yet</p>
            <Button variant="primary" onClick={openCreateModal}>
              Log your first code activity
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
                {editingActivity ? 'Edit Code Activity' : 'Log Code Activity'}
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
                    <label htmlFor="project_id">
                      Project <span className="required">*</span>
                    </label>
                    <select
                      id="project_id"
                      value={formData.project_id}
                      onChange={(e) =>
                        setFormData({ ...formData, project_id: e.target.value })
                      }
                    >
                      <option value="">Select a project</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="activity_type">
                      Activity Type <span className="required">*</span>
                    </label>
                    <select
                      id="activity_type"
                      value={formData.activity_type}
                      onChange={(e) =>
                        setFormData({ ...formData, activity_type: e.target.value })
                      }
                    >
                      <option value="coding">Coding</option>
                      <option value="r&d">R&D</option>
                      <option value="research">Research</option>
                      <option value="refactor">Refactor</option>
                      <option value="review">Review</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="status">
                      Status
                    </label>
                    <select
                      id="status"
                      value={formData.status}
                      onChange={(e) =>
                        setFormData({ ...formData, status: e.target.value })
                      }
                    >
                      <option value="in-progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="paused">Paused</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="duration_minutes">
                      Duration (minutes)
                    </label>
                    <input
                      id="duration_minutes"
                      type="number"
                      value={formData.duration_minutes}
                      onChange={(e) =>
                        setFormData({ ...formData, duration_minutes: e.target.value })
                      }
                      placeholder="e.g., 120"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="start_time">
                      Start Time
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
                      End Time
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
                    <label htmlFor="effort_level">
                      Effort Level (1-10)
                    </label>
                    <input
                      id="effort_level"
                      type="number"
                      min="1"
                      max="10"
                      value={formData.effort_level}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          effort_level: parseInt(e.target.value) || 5,
                        })
                      }
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="complexity">
                      Complexity (1-10)
                    </label>
                    <input
                      id="complexity"
                      type="number"
                      min="1"
                      max="10"
                      value={formData.complexity}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          complexity: parseInt(e.target.value) || 5,
                        })
                      }
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="priority">
                      Priority
                    </label>
                    <input
                      id="priority"
                      type="text"
                      value={formData.priority}
                      onChange={(e) =>
                        setFormData({ ...formData, priority: e.target.value })
                      }
                      placeholder="e.g., High, Medium, Low"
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
                      placeholder="What did you work on?"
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
                      placeholder="e.g., bug-fix, feature, refactor"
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
