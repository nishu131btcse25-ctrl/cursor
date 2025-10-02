import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('devices', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('organization_id').notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    table.string('name', 100).notNullable();
    table.text('description');
    table.enum('type', ['android', 'windows', 'linux', 'raspberry_pi', 'web_browser']).notNullable();
    table.enum('status', ['online', 'offline', 'updating', 'error', 'maintenance']).notNullable().defaultTo('offline');
    table.jsonb('location');
    table.jsonb('configuration').notNullable();
    table.uuid('current_playlist_id').references('id').inTable('playlists').onDelete('SET NULL');
    table.timestamp('last_seen');
    table.string('version', 50).notNullable().defaultTo('1.0.0');
    table.jsonb('capabilities').notNullable();
    table.jsonb('telemetry').notNullable().defaultTo('{}');
    table.string('api_key', 255).notNullable().unique();
    table.timestamps(true, true);
    
    table.index(['organization_id']);
    table.index(['status']);
    table.index(['type']);
    table.index(['api_key']);
    table.index(['last_seen']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('devices');
}