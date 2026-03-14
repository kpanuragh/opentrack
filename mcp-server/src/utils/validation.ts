import { ValidationError } from './errors';

export function validateProjectId(id: unknown): void {
  if (!id || typeof id !== 'string' || id.trim() === '') {
    throw new ValidationError('Project ID must be a non-empty string');
  }
}

export function validateTaskName(name: unknown): void {
  if (!name || typeof name !== 'string') {
    throw new ValidationError('Task name must be a string');
  }

  if (name.length < 3) {
    throw new ValidationError('Task name must be at least 3 characters long');
  }
}

export function validateTaskId(id: unknown): void {
  if (!id || typeof id !== 'string' || id.trim() === '') {
    throw new ValidationError('Task ID must be a non-empty string');
  }
}

export function validateActivityId(id: unknown): void {
  if (!id || typeof id !== 'string' || id.trim() === '') {
    throw new ValidationError('Activity ID must be a non-empty string');
  }
}

export function validateRepositoryUrl(url: unknown): void {
  if (!url || typeof url !== 'string') {
    throw new ValidationError('Repository URL must be a string');
  }

  const urlStr = url.trim();

  // Check if it's a valid GitHub or GitLab URL
  const isGitHub =
    urlStr.includes('github.com');
  const isGitLab =
    urlStr.includes('gitlab.com');

  if (!isGitHub && !isGitLab) {
    throw new ValidationError('Repository URL must be a valid GitHub or GitLab URL');
  }

  // Basic URL validation - should start with http://, https://, or git@
  const isValidFormat =
    urlStr.startsWith('http://') ||
    urlStr.startsWith('https://') ||
    urlStr.startsWith('git@');

  if (!isValidFormat) {
    throw new ValidationError('Repository URL must be a valid GitHub or GitLab URL');
  }
}

export function validateLimit(limit: unknown): void {
  if (typeof limit !== 'number') {
    throw new ValidationError('Limit must be a number');
  }

  if (!Number.isInteger(limit)) {
    throw new ValidationError('Limit must be an integer');
  }

  if (limit < 1 || limit > 100) {
    throw new ValidationError('Limit must be between 1-100');
  }
}
