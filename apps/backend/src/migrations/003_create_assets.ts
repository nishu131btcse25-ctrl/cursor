import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('assets', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('organization_id').notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.string('original_name', 255).notNullable();
    table.string('mime_type', 100).notNullable();
    table.bigInteger('size').notNullable();
    table.integer('duration'); // for video/audio assets in seconds
    table.jsonb('dimensions'); // {width: number, height: number}
    table.string('url', 500).notNullable();
    table.string('thumbnail_url', 500);
    table.jsonb('metadata').notNullable().defaultTo('{}');
    table.specificType('tags', 'text[]').defaultTo('{}');
    table.enum('status', ['uploading', 'processing', 'ready', 'error', 'archived']).notNullable().defaultTo('uploading');
    table.text('error_message');
    table.uuid('created_by').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.timestamps(true, true);
    
    table.index(['organization_id']);
    table.index(['status']);
    table.index(['mime_type']);
    table.index(['created_by']);
    table.index(['created_at']);
    table.index('tags', 'assets_tags_gin', 'GIN');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('assets');
}