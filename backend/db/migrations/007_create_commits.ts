import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('commits', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.integer('project_id').references('projects.id').onDelete('SET NULL');
    table.integer('repository_id').notNullable().references('repositories.id').onDelete('CASCADE');
    table.string('commit_hash').notNullable().unique();
    table.string('branch').notNullable();
    table.text('message');
    table.integer('files_changed').defaultTo(0);
    table.integer('additions').defaultTo(0);
    table.integer('deletions').defaultTo(0);
    table.string('author_name');
    table.string('author_email');
    table.timestamp('timestamp').notNullable();
    table.integer('linked_code_activity_id').references('code_activities.id').onDelete('SET NULL');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['project_id']);
    table.index(['repository_id']);
    table.index(['timestamp']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('commits');
}
