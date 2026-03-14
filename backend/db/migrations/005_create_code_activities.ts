import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('code_activities', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.integer('project_id').notNullable().references('projects.id').onDelete('CASCADE');
    table.enum('activity_type', ['coding', 'r&d', 'research', 'refactor', 'review', 'other']).notNullable();
    table.text('description');
    table.integer('duration_minutes');
    table.timestamp('start_time');
    table.timestamp('end_time');
    table.enum('status', ['in-progress', 'completed', 'paused']).defaultTo('in-progress');
    table.string('priority');
    table.integer('effort_level').checkBetween([1, 10]);
    table.integer('complexity').checkBetween([1, 10]);
    table.jsonb('tags').defaultTo('[]');
    table.text('notes');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['project_id']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('code_activities');
}
