import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('activities', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.string('name').notNullable();
    table.string('category').notNullable();
    table.text('description');
    table.timestamp('start_time').notNullable();
    table.timestamp('end_time').notNullable();
    table.integer('energy_level').checkBetween([1, 10]);
    table.string('mood');
    table.string('location');
    table.string('tools_used');
    table.integer('breaks_count').defaultTo(0);
    table.jsonb('tags').defaultTo('[]');
    table.text('notes');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['created_at']);
    table.index(['category']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('activities');
}
