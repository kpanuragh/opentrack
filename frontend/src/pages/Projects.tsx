/**
 * Projects page
 * Lists and manages projects
 */

import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Card, CardBody, CardHeader } from '../components/Card';
import { Button } from '../components/Button';
import projectService from '../services/projectService';
import type { Project } from '../types';
import { formatDate, formatCurrency } from '../utils/format';
import { Edit2, Trash2, Plus } from 'lucide-react';

export function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectStartDate, setNewProjectStartDate] = useState('');

  useEffect(() => {
    loadProjects();
  }, [statusFilter]);

  const loadProjects = async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await projectService.getProjects({ status: statusFilter });
      setProjects(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (projectId: number) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      try {
        await projectService.deleteProject(projectId);
        setProjects(projects.filter((p) => p.id !== projectId));
      } catch (err: any) {
        setError(err.message || 'Failed to delete project');
      }
    }
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) {
      setError('Project name is required');
      return;
    }
    if (!newProjectStartDate.trim()) {
      setError('Start date is required');
      return;
    }
    try {
      const newProject = await projectService.createProject({
        name: newProjectName,
        description: newProjectDesc,
        status: 'active',
        start_date: newProjectStartDate,
      });
      setProjects([newProject, ...projects]);
      setShowCreateModal(false);
      setNewProjectName('');
      setNewProjectDesc('');
      setNewProjectStartDate('');
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to create project');
    }
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setNewProjectName(project.name);
    setNewProjectDesc(project.description || '');
    setNewProjectStartDate(project.start_date ? new Date(project.start_date).toISOString().split('T')[0] : '');
    setShowCreateModal(true);
  };

  const handleUpdateProject = async () => {
    if (!editingProject || !newProjectName.trim()) {
      setError('Project name is required');
      return;
    }
    if (!newProjectStartDate.trim()) {
      setError('Start date is required');
      return;
    }
    try {
      const updated = await projectService.updateProject(editingProject.id, {
        name: newProjectName,
        description: newProjectDesc,
        start_date: newProjectStartDate,
      });
      setProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
      setShowCreateModal(false);
      setEditingProject(null);
      setNewProjectName('');
      setNewProjectDesc('');
      setNewProjectStartDate('');
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to update project');
    }
  };

  return (
    <Layout title="Projects">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Header with Create Button */}
      <div className="mb-6 flex justify-between items-center">
        <div className="space-x-2">
          <button
            onClick={() => setStatusFilter(undefined)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === undefined
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === 'active'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Active
          </button>
          <button
            onClick={() => setStatusFilter('archived')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === 'archived'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Archived
          </button>
        </div>
        <Button
          variant="primary"
          className="flex items-center space-x-2"
          onClick={() => {
            setEditingProject(null);
            setNewProjectName('');
            setNewProjectDesc('');
            setNewProjectStartDate('');
            setShowCreateModal(true);
          }}
        >
          <Plus size={20} />
          <span>New Project</span>
        </Button>
      </div>

      {/* Projects Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <Card key={project.id} hover>
              <CardHeader>
                <h3 className="text-lg font-semibold text-gray-900">{project.name}</h3>
                <span
                  className={`inline-block mt-2 px-3 py-1 text-xs font-semibold rounded-full ${
                    project.status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : project.status === 'archived'
                      ? 'bg-gray-100 text-gray-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {project.status}
                </span>
              </CardHeader>
              <CardBody>
                <p className="text-sm text-gray-600 mb-4">
                  {project.description || 'No description'}
                </p>

                <div className="space-y-2 mb-4">
                  {project.start_date && (
                    <div className="text-sm">
                      <span className="text-gray-600">Started:</span>
                      <span className="ml-2 font-medium">{formatDate(project.start_date)}</span>
                    </div>
                  )}

                  {project.is_billable && project.billing_rate && (
                    <div className="text-sm">
                      <span className="text-gray-600">Rate:</span>
                      <span className="ml-2 font-medium">
                        {formatCurrency(project.billing_rate)}/hr
                      </span>
                    </div>
                  )}

                  {project.project_budget && (
                    <div className="text-sm">
                      <span className="text-gray-600">Budget:</span>
                      <span className="ml-2 font-medium">
                        {formatCurrency(project.project_budget)} {project.currency}
                      </span>
                    </div>
                  )}
                </div>

                {project.tags && project.tags.length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-1">
                    {project.tags.slice(0, 3).map((tag, idx) => (
                      <span
                        key={idx}
                        className="inline-block px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex space-x-2 pt-4 border-t border-gray-200">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleEditProject(project)}
                  >
                    <Edit2 size={16} />
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleDelete(project.id)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardBody className="text-center py-12">
            <p className="text-gray-600 mb-4">No projects found</p>
            <Button
              variant="primary"
              onClick={() => {
                setEditingProject(null);
                setNewProjectName('');
                setNewProjectDesc('');
                setNewProjectStartDate('');
                setShowCreateModal(true);
              }}
            >
              Create your first project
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
                {editingProject ? 'Edit Project' : 'Create New Project'}
              </h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingProject(null);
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
                  <div className="form-field">
                    <label htmlFor="name">
                      Project Name <span className="required">*</span>
                    </label>
                    <input
                      id="name"
                      type="text"
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      placeholder="Enter project name"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="start_date">
                      Start Date <span className="required">*</span>
                    </label>
                    <input
                      id="start_date"
                      type="date"
                      value={newProjectStartDate}
                      onChange={(e) => setNewProjectStartDate(e.target.value)}
                    />
                  </div>

                  <div className="form-field form-field-full">
                    <label htmlFor="description">
                      Description
                    </label>
                    <textarea
                      id="description"
                      value={newProjectDesc}
                      onChange={(e) => setNewProjectDesc(e.target.value)}
                      placeholder="Enter project description"
                      rows={3}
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
                    setEditingProject(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={editingProject ? handleUpdateProject : handleCreateProject}
                >
                  {editingProject ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
