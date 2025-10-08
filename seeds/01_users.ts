// seeds/01_users.ts
import { Knex } from 'knex';
import bcrypt from 'bcryptjs';

import { constants } from '../src/constants.js';
import { User } from '../src/types/index.js';

export const seed = async function (knex: Knex): Promise<void> {

  await knex(constants.table_runs).del();
  await knex(constants.table_users).del();

  await knex(constants.table_users).insert([
    { username: 'Alice', password_hash: await bcrypt.hash('password123', 10) },
    { username: 'Bob', password_hash: await bcrypt.hash('password123', 10) },
    { username: 'Charlie', password_hash: await bcrypt.hash('password123', 10) },
    { username: 'TEST', password_hash: await bcrypt.hash('password123', 10) },
  ] as Omit<User, 'id'>[]);

};