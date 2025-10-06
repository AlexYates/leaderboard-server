// seeds/01_initial_data.js

const constants = require("../constants.js").constants;

/**
 * Generates a random integer between a min and max value (inclusive).
 * @param {number} min - The minimum value.
 * @param {number} max - The maximum value.
 * @returns {number} A random integer.
 */
function getRandomInt(min, max) {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generates an array of player run objects for seeding the database.
 * @param {number} count - The number of seed data records to generate.
 * @returns {Array<Object>} An array of player run objects.
 */
function generateSeedData(count) {
  const playerNames = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Heidi', 'Ivan', 'Judy', 'Mallory', 'Oscar', 'Peggy', 'Trent', 'Walter'];
  const generatedData = [];

  for (let i = 0; i < count; i++) {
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


/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> } 
 */
exports.seed = async function (knex) {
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
