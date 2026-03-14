import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('code_activities', (table) => {
    table.integer('linked_commits_count').defaultTo(0);
    table.integer('total_files_changed').defaultTo(0);
    table.integer('total_additions').defaultTo(0);
    table.integer('total_deletions').defaultTo(0);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('code_activities', (table) => {
    table.dropColumn('linked_commits_count');
    table.dropColumn('total_files_changed');
    table.dropColumn('total_additions');
    table.dropColumn('total_deletions');
  });
}
