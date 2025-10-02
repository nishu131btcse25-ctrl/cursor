import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('analytics_events', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('organization_id').notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    table.uuid('device_id').notNullable().references('id').inTable('devices').onDelete('CASCADE');
    table.enum('type', [
      'playback_start',
      'playback_end',
      'device_online',
      'device_offline',
      'error',
      'user_interaction',
      'content_download'
    ]).notNullable();
    table.jsonb('data').notNullable().defaultTo('{}');
    table.timestamp('timestamp').notNullable().defaultTo(knex.fn.now());
    
    table.index(['organization_id']);
    table.index(['device_id']);
    table.index(['type']);
    table.index(['timestamp']);
    table.index(['organization_id', 'timestamp']);
    table.index(['device_id', 'timestamp']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('analytics_events');
}