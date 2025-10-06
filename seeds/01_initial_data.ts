// /seeds/01_initial_data

import { Knex } from 'knex';

import { RunPayload } from '../src/types/index.js';
import { constants } from '../src/constants.js';

function getRandomInt(min: number, max: number) {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateSeedData(
  count: number // NOTE: Must be an Integer
): RunPayload[] {
  const playerNames = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Heidi', 'Ivan', 'Judy', 'Mallory', 'Oscar', 'Peggy', 'Trent', 'Walter'];
  const generatedData: RunPayload[] = [];

  for (let i: number = 0; i < count; i++) {
    const runData = {
      player_name: playerNames[getRandomInt(0, playerNames.length - 1)],
      items_acquired: getRandomInt(5, 50),
      events_triggered: getRandomInt(10, 60),
      play_duration: getRandomInt(15, 120),
    };
    generatedData.push(runData);
  }

  return generatedData;
}

export const seed = async function (knex: Knex): Promise<void> {
  // Deletes ALL existing entries from the constants.table_name table
  await knex(constants.table_name).del();

  // Generate 100 new records
  const newSeedData = generateSeedData(100);

  // Add a specific record for the player "TEST" for testing purposes
  newSeedData.push({
    player_name: 'TEST',
    items_acquired: 22,
    events_triggered: 31,
    play_duration: 45,
  });

  // Inserts the generated seed entries
  await knex(constants.table_name).insert(newSeedData);
};
