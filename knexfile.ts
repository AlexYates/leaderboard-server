// /knexfile

import type { Knex } from 'knex';

const config: { [key: string]: Knex.Config } = {

  test: {
    client: 'better-sqlite3',
    connection: {
      // Use an in-memory database for fast, isolated tests
      filename: ':memory:'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './migrations',
      extension: 'ts'
    },
    seeds: {
      directory: './seeds',
    }
  },

  development: {
    client: 'better-sqlite3',
    connection: {
      filename: './database/dev.sqlite3'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './migrations',
    },
    seeds: {
      directory: './seeds',
      extension: 'ts'
    },
  },

  // staging: { ... },
  // production: { ... }
};

export default config;
