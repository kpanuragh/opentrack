import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('finances', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    table.decimal('amount', 12, 2).notNullable().checkPositive();
    table.enum('type', ['expense', 'income']).notNullable();
    table.string('category').notNullable();
    table.text('description');
    table.string('vendor_or_client');
    table.string('payment_method');
    table.boolean('is_recurring').defaultTo(false);
    table.string('recurring_frequency');
    table.integer('project_id').references('projects.id').onDelete('SET NULL');
    table.string('tax_category');
    table.string('receipt_url');
    table.date('transaction_date').notNullable();
    table.jsonb('tags').defaultTo('[]');
    table.text('notes');
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['created_at']);
    table.index(['type']);
    table.index(['category']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('finances');
}
