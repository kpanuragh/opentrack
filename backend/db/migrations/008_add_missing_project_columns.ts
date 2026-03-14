import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('projects', (table) => {
    table.string('currency').defaultTo('USD');
    table.jsonb('github_repos').defaultTo('[]');
    table.boolean('is_billable').defaultTo(false);
    table.decimal('billing_rate', 10, 2);
    table.decimal('project_budget', 10, 2);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('projects', (table) => {
    table.dropColumn('currency');
    table.dropColumn('github_repos');
    table.dropColumn('is_billable');
    table.dropColumn('billing_rate');
    table.dropColumn('project_budget');
  });
}
