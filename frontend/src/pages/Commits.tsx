/**
 * Commits page
 * Lists git commits with analysis
 */

import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Card, CardBody } from '../components/Card';
import commitService from '../services/commitService';
import type { Commit, Repository } from '../types';
import { formatDateTime } from '../utils/format';
import { GitBranch, Copy } from 'lucide-react';

export function Commits() {
  const [commits, setCommits] = useState<Commit[]>([]);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRepo, setSelectedRepo] = useState<number | undefined>(undefined);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (repositories.length > 0) {
      loadCommits();
    }
  }, [selectedRepo]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError('');
      const repos = await commitService.getRepositories();
      setRepositories(repos);
      if (repos.length > 0) {
        setSelectedRepo(repos[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load repositories');
    } finally {
      setIsLoading(false);
    }
  };

  const loadCommits = async () => {
    try {
      setIsLoading(true);
      const data = await commitService.getCommits({
        repository_id: selectedRepo,
        limit: 100,
      });
      setCommits(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load commits');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <Layout title="Commits">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Repository Filter */}
      {repositories.length > 0 && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Repository
          </label>
          <select
            value={selectedRepo || ''}
            onChange={(e) => setSelectedRepo(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {repositories.map((repo) => (
              <option key={repo.id} value={repo.id}>
                {repo.repo_name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Commits List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : commits.length > 0 ? (
        <div className="space-y-4">
          {commits.map((commit) => (
            <Card key={commit.id} hover>
              <CardBody className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 mt-1">
                    <GitBranch className="text-blue-600" size={24} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 break-words">
                          {commit.message || '(No commit message)'}
                        </h3>

                        <div className="mt-2 flex items-center space-x-2 flex-wrap">
                          <span className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded font-mono">
                            {commit.commit_hash.substring(0, 7)}
                          </span>
                          <span className="inline-block px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded">
                            {commit.branch}
                          </span>
                          {commit.commit_type && (
                            <span className="inline-block px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded">
                              {commit.commit_type}
                            </span>
                          )}
                          {commit.commit_category && (
                            <span className="inline-block px-2 py-1 text-xs bg-orange-100 text-orange-800 rounded">
                              {commit.commit_category}
                            </span>
                          )}
                        </div>

                        <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-gray-600 text-xs">Files Changed</p>
                            <p className="font-medium text-gray-900 mt-1">
                              {commit.files_changed}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-600 text-xs">Additions</p>
                            <p className="font-medium text-green-600 mt-1">
                              +{commit.additions}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-600 text-xs">Deletions</p>
                            <p className="font-medium text-red-600 mt-1">
                              -{commit.deletions}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-600 text-xs">Date</p>
                            <p className="font-medium text-gray-900 mt-1">
                              {formatDateTime(commit.timestamp)}
                            </p>
                          </div>
                        </div>

                        {commit.author_name && (
                          <p className="text-sm text-gray-600 mt-3">
                            by <span className="font-medium">{commit.author_name}</span>
                          </p>
                        )}

                        {commit.commit_tags && commit.commit_tags.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1">
                            {commit.commit_tags.map((tag, idx) => (
                              <span
                                key={idx}
                                className="inline-block px-2 py-1 text-xs bg-yellow-50 text-yellow-700 rounded"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => copyToClipboard(commit.commit_hash)}
                        className="ml-4 p-2 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
                        title="Copy commit hash"
                      >
                        <Copy size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardBody className="text-center py-12">
            <p className="text-gray-600">No commits found</p>
          </CardBody>
        </Card>
      )}
    </Layout>
  );
}
