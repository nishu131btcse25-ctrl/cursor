import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('users', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('email', 255).notNullable().unique();
    table.string('password_hash', 255);
    table.string('first_name', 50).notNullable();
    table.string('last_name', 50).notNullable();
    table.enum('role', ['super_admin', 'org_admin', 'content_manager', 'device_operator', 'viewer']).notNullable();
    table.uuid('organization_id').notNullable().references('id').inTable('organizations').onDelete('CASCADE');
    table.boolean('is_active').notNullable().defaultTo(true);
    table.boolean('email_verified').notNullable().defaultTo(false);
    table.string('email_verification_token', 255);
    table.timestamp('email_verified_at');
    table.string('password_reset_token', 255);
    table.timestamp('password_reset_expires');
    table.timestamp('last_login_at');
    table.jsonb('oauth_providers').defaultTo('{}');
    table.timestamps(true, true);
    
    table.index(['email']);
    table.index(['organization_id']);
    table.index(['role']);
    table.index(['is_active']);
    table.index(['email_verification_token']);
    table.index(['password_reset_token']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('users');
}