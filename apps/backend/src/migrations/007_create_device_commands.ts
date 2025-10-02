import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('device_commands', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('device_id').notNullable().references('id').inTable('devices').onDelete('CASCADE');
    table.enum('type', [
      'update_playlist',
      'update_config',
      'restart',
      'shutdown',
      'clear_cache',
      'take_screenshot',
      'update_software'
    ]).notNullable();
    table.jsonb('payload').notNullable().defaultTo('{}');
    table.enum('status', ['pending', 'sent', 'acknowledged', 'completed', 'failed', 'timeout']).notNullable().defaultTo('pending');
    table.text('error_message');
    table.timestamp('executed_at');
    table.timestamps(true, true);
    
    table.index(['device_id']);
    table.index(['status']);
    table.index(['type']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('device_commands');
}