/**
 * User model for database operations
 */

import { User } from '../types/index';
import { getDatabase } from '../config/database';

export class UserModel {
  /**
   * Create a new user
   */
  static async create(data: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<User> {
    const [user] = await getDatabase()
      .insert(data)
      .into('users')
      .returning('*');
    return user;
  }

  /**
   * Find user by ID
   */
  static async findById(id: number): Promise<User | undefined> {
    return getDatabase()
      .select('*')
      .from('users')
      .where({ id })
      .first();
  }

  /**
   * Find user by email
   */
  static async findByEmail(email: string): Promise<User | undefined> {
    return getDatabase()
      .select('*')
      .from('users')
      .where({ email })
      .first();
  }

  /**
   * Update user
   */
  static async update(
    id: number,
    data: Partial<Omit<User, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<User | undefined> {
    const [user] = await getDatabase()
      .update(data)
      .from('users')
      .where({ id })
      .returning('*');
    return user;
  }

  /**
   * Delete user
   */
  static async delete(id: number): Promise<boolean> {
    const rowsDeleted = await getDatabase()
      .delete()
      .from('users')
      .where({ id });
    return rowsDeleted > 0;
  }

  /**
   * Check if user exists by email
   */
  static async existsByEmail(email: string): Promise<boolean> {
    const user = await getDatabase()
      .select('id')
      .from('users')
      .where({ email })
      .first();
    return !!user;
  }

  /**
   * Get all users (admin function, be careful with this)
   */
  static async findAll(limit: number = 100, offset: number = 0): Promise<User[]> {
    return getDatabase()
      .select('*')
      .from('users')
      .limit(limit)
      .offset(offset);
  }
}
