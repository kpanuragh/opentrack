import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('repositories', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.integer('project_id').references('projects.id').onDelete('SET NULL');
    table.string('repo_name').notNullable();
    table.string('local_path');
    table.string('remote_url');
    table.string('webhook_secret');
    table.timestamp('last_sync_at');
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);

    table.index(['user_id']);
    table.unique(['user_id', 'repo_name']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('repositories');
}
