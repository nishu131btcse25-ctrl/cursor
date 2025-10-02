import knex, { Knex } from 'knex';
import databaseConfig from '@/config/database';
import { config } from '@/config';
import logger from './logger';

const environment = config.NODE_ENV;
const dbConfig = databaseConfig[environment];

export const db: Knex = knex(dbConfig);

// Test database connection
export const testConnection = async (): Promise<boolean> => {
  try {
    await db.raw('SELECT 1');
    logger.info('Database connection established successfully');
    return true;
  } catch (error) {
    logger.error('Failed to connect to database:', error);
    return false;
  }
};

// Graceful shutdown
export const closeConnection = async (): Promise<void> => {
  try {
    await db.destroy();
    logger.info('Database connection closed');
  } catch (error) {
    logger.error('Error closing database connection:', error);
  }
};

// Transaction helper
export const withTransaction = async <T>(
  callback: (trx: Knex.Transaction) => Promise<T>
): Promise<T> => {
  const trx = await db.transaction();
  
  try {
    const result = await callback(trx);
    await trx.commit();
    return result;
  } catch (error) {
    await trx.rollback();
    throw error;
  }
};

// Pagination helper
export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface PaginationResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export const paginate = async <T>(
  query: Knex.QueryBuilder,
  options: PaginationOptions
): Promise<PaginationResult<T>> => {
  const { page, limit } = options;
  const offset = (page - 1) * limit;
  
  // Clone query for counting
  const countQuery = query.clone().clearSelect().clearOrder().count('* as total').first();
  const { total } = await countQuery as any;
  const totalCount = parseInt(total, 10);
  
  // Apply pagination to main query
  const data = await query.offset(offset).limit(limit);
  
  const totalPages = Math.ceil(totalCount / limit);
  
  return {
    data,
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
};

export default db;