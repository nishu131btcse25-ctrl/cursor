import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('templates', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('organization_id').notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    table.string('name', 100).notNullable();
    table.text('description');
    table.string('thumbnail', 500);
    table.jsonb('zones').notNullable().defaultTo('[]');
    table.jsonb('settings').notNullable();
    table.boolean('is_public').notNullable().defaultTo(false);
    table.uuid('created_by').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.timestamps(true, true);
    
    table.index(['organization_id']);
    table.index(['is_public']);
    table.index(['created_by']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('templates');
}