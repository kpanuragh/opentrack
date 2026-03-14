import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('commits', (table) => {
    table.string('commit_type').nullable(); // feature, bugfix, refactor, docs, test, chore
    table.string('commit_category').nullable();
    table.jsonb('commit_tags').nullable().defaultTo('[]');
    table.timestamp('analyzed_at').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('commits', (table) => {
    table.dropColumn('commit_type');
    table.dropColumn('commit_category');
    table.dropColumn('commit_tags');
    table.dropColumn('analyzed_at');
  });
}
