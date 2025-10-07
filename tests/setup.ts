// /tests/setup.ts

import Knex from 'knex';
import knexConfig from '../knexfile.js';

// Use the 'test' configuration from knexfile
const knex = Knex(knexConfig.test);

// This runs once before all tests
beforeAll(async () => {
    // Apply the latest migrations to the in-memory database
    await knex.migrate.latest();
    // Populate the database with seed data
    await knex.seed.run();
});

// This runs once after all tests
afterAll(async () => {
    // Clean up the database connection
    await knex.destroy();
});
