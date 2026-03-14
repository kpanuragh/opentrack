import {
  validateProjectId,
  validateTaskName,
  validateTaskId,
  validateActivityId,
  validateRepositoryUrl,
  validateLimit,
} from '../../src/utils/validation';
import { ValidationError } from '../../src/utils/errors';

describe('Validation Functions', () => {
  describe('validateProjectId', () => {
    it('should pass valid project IDs', () => {
      expect(() => validateProjectId('project-123')).not.toThrow();
      expect(() => validateProjectId('proj_abc')).not.toThrow();
      expect(() => validateProjectId('123')).not.toThrow();
    });

    it('should throw ValidationError for empty ID', () => {
      expect(() => validateProjectId('')).toThrow(ValidationError);
    });

    it('should throw ValidationError for null or undefined', () => {
      expect(() => validateProjectId(null as any)).toThrow(ValidationError);
      expect(() => validateProjectId(undefined as any)).toThrow(ValidationError);
    });

    it('should throw ValidationError for whitespace-only ID', () => {
      expect(() => validateProjectId('   ')).toThrow(ValidationError);
    });
  });

  describe('validateTaskName', () => {
    it('should pass task names with 3 or more characters', () => {
      expect(() => validateTaskName('Buy milk')).not.toThrow();
      expect(() => validateTaskName('ABC')).not.toThrow();
      expect(() => validateTaskName('Very long task name')).not.toThrow();
    });

    it('should throw ValidationError for names shorter than 3 chars', () => {
      expect(() => validateTaskName('AB')).toThrow(ValidationError);
      expect(() => validateTaskName('a')).toThrow(ValidationError);
      expect(() => validateTaskName('')).toThrow(ValidationError);
    });

    it('should throw ValidationError for null or undefined', () => {
      expect(() => validateTaskName(null as any)).toThrow(ValidationError);
      expect(() => validateTaskName(undefined as any)).toThrow(ValidationError);
    });

    it('should throw ValidationError with helpful message', () => {
      try {
        validateTaskName('ab');
        fail('Should have thrown');
      } catch (error) {
        expect((error as ValidationError).message).toContain('at least 3 characters');
      }
    });
  });

  describe('validateTaskId', () => {
    it('should pass valid task IDs', () => {
      expect(() => validateTaskId('task-123')).not.toThrow();
      expect(() => validateTaskId('task_abc')).not.toThrow();
      expect(() => validateTaskId('123')).not.toThrow();
    });

    it('should throw ValidationError for empty ID', () => {
      expect(() => validateTaskId('')).toThrow(ValidationError);
    });

    it('should throw ValidationError for null or undefined', () => {
      expect(() => validateTaskId(null as any)).toThrow(ValidationError);
      expect(() => validateTaskId(undefined as any)).toThrow(ValidationError);
    });

    it('should throw ValidationError for whitespace-only ID', () => {
      expect(() => validateTaskId('   ')).toThrow(ValidationError);
    });
  });

  describe('validateActivityId', () => {
    it('should pass valid activity IDs', () => {
      expect(() => validateActivityId('activity-123')).not.toThrow();
      expect(() => validateActivityId('act_xyz')).not.toThrow();
      expect(() => validateActivityId('456')).not.toThrow();
    });

    it('should throw ValidationError for empty ID', () => {
      expect(() => validateActivityId('')).toThrow(ValidationError);
    });

    it('should throw ValidationError for null or undefined', () => {
      expect(() => validateActivityId(null as any)).toThrow(ValidationError);
      expect(() => validateActivityId(undefined as any)).toThrow(ValidationError);
    });

    it('should throw ValidationError for whitespace-only ID', () => {
      expect(() => validateActivityId('   ')).toThrow(ValidationError);
    });
  });

  describe('validateRepositoryUrl', () => {
    it('should pass valid GitHub URLs', () => {
      expect(() => validateRepositoryUrl('https://github.com/user/repo')).not.toThrow();
      expect(() => validateRepositoryUrl('https://github.com/user/repo.git')).not.toThrow();
      expect(() => validateRepositoryUrl('git@github.com:user/repo.git')).not.toThrow();
      expect(() => validateRepositoryUrl('http://github.com/user/repo')).not.toThrow();
    });

    it('should pass valid GitLab URLs', () => {
      expect(() => validateRepositoryUrl('https://gitlab.com/user/repo')).not.toThrow();
      expect(() => validateRepositoryUrl('https://gitlab.com/user/repo.git')).not.toThrow();
      expect(() => validateRepositoryUrl('git@gitlab.com:user/repo.git')).not.toThrow();
    });

    it('should throw ValidationError for non-GitHub/GitLab URLs', () => {
      expect(() => validateRepositoryUrl('https://bitbucket.org/user/repo')).toThrow(
        ValidationError
      );
      expect(() => validateRepositoryUrl('https://example.com/repo')).toThrow(ValidationError);
    });

    it('should throw ValidationError for invalid URLs', () => {
      expect(() => validateRepositoryUrl('not a url')).toThrow(ValidationError);
      expect(() => validateRepositoryUrl('')).toThrow(ValidationError);
    });

    it('should throw ValidationError for null or undefined', () => {
      expect(() => validateRepositoryUrl(null as any)).toThrow(ValidationError);
      expect(() => validateRepositoryUrl(undefined as any)).toThrow(ValidationError);
    });

    it('should throw ValidationError with helpful message', () => {
      try {
        validateRepositoryUrl('https://example.com/repo');
        fail('Should have thrown');
      } catch (error) {
        expect((error as ValidationError).message).toContain('GitHub');
      }
    });
  });

  describe('validateLimit', () => {
    it('should pass limits between 1 and 100', () => {
      expect(() => validateLimit(1)).not.toThrow();
      expect(() => validateLimit(50)).not.toThrow();
      expect(() => validateLimit(100)).not.toThrow();
    });

    it('should throw ValidationError for limits less than 1', () => {
      expect(() => validateLimit(0)).toThrow(ValidationError);
      expect(() => validateLimit(-1)).toThrow(ValidationError);
    });

    it('should throw ValidationError for limits greater than 100', () => {
      expect(() => validateLimit(101)).toThrow(ValidationError);
      expect(() => validateLimit(1000)).toThrow(ValidationError);
    });

    it('should throw ValidationError for non-integer limits', () => {
      expect(() => validateLimit(50.5)).toThrow(ValidationError);
      expect(() => validateLimit(NaN)).toThrow(ValidationError);
    });

    it('should throw ValidationError with helpful message', () => {
      try {
        validateLimit(150);
        fail('Should have thrown');
      } catch (error) {
        expect((error as ValidationError).message).toContain('1-100');
      }
    });
  });
});
