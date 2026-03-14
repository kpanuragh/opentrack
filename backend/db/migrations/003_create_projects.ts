import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('projects', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.string('name').notNullable();
    table.text('description');
    table.enum('status', ['active', 'archived', 'on-hold']).defaultTo('active');
    table.date('start_date');
    table.date('end_date');
    table.string('technology_stack');
    table.jsonb('tags').defaultTo('[]');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['status']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('projects');
}
