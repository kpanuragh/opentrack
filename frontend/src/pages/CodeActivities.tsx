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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-2xl font-bold">
                {editingActivity ? 'Edit Code Activity' : 'Log Code Activity'}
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
                    Project *
                  </label>
                  <select
                    value={formData.project_id}
                    onChange={(e) =>
                      setFormData({ ...formData, project_id: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select a project</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Activity Type *
                  </label>
                  <select
                    value={formData.activity_type}
                    onChange={(e) =>
                      setFormData({ ...formData, activity_type: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="coding">Coding</option>
                    <option value="r&d">R&D</option>
                    <option value="research">Research</option>
                    <option value="refactor">Refactor</option>
                    <option value="review">Review</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="paused">Paused</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    value={formData.duration_minutes}
                    onChange={(e) =>
                      setFormData({ ...formData, duration_minutes: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 120"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Time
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
                    End Time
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
                    Effort Level (1-10)
                  </label>
                  <input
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Complexity (1-10)
                  </label>
                  <input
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <input
                    type="text"
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData({ ...formData, priority: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., High, Medium, Low"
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
                    placeholder="What did you work on?"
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
                    placeholder="e.g., bug-fix, feature, refactor"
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
