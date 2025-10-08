// /seeds/02_initial_runs_data

import { Knex } from 'knex';

import { User, RunPayload } from '../src/types/index.js';
import { constants } from '../src/constants.js';

function generateRunData(count: number, users: User[]): RunPayload[] {
  const _runs: RunPayload[] = [];
  for (let _index = 0; _index < count; _index++) {
    let _user = users[Math.floor(Math.random() * users.length)]; // Assign a random user
    _runs.push({
      user_id: _user.id,
      items_acquired: Math.floor(Math.random() * 50) + 5,
      events_triggered: Math.floor(Math.random() * 60) + 10,
      play_duration: Math.floor(Math.random() * 105) + 15,
    } as RunPayload);
  }
  return _runs;
}

export const seed = async function (knex: Knex): Promise<void> {

  await knex(constants.table_runs).del();

  const _users = await knex<User>(constants.table_users).select(constants.table_users_column_id_pk, constants.table_users_column_username);
  const _data = generateRunData(50, _users);

  await knex(constants.table_runs).insert(_data);
};
