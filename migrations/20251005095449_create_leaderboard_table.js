// migrations/20251005095449_create_leaderboard_table.js

const constants = require("../constants.js").constants;

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function (knex) {

    const generatedSQL = `FLOAT GENERATED ALWAYS AS (CASE WHEN ${constants.column_play_duration} > 0 THEN CAST(${constants.column_items_acquired} + ${constants.column_events_triggered} AS REAL) / ${constants.column_play_duration} ELSE 0 END) STORED`;

    return knex.schema.createTable(constants.table_name, function (table) {
        table.increments(constants.column_run_index);
        table.string(constants.column_player_name).notNullable();
        table.integer(constants.column_items_acquired).notNullable();
        table.integer(constants.column_events_triggered).notNullable();
        table.integer(constants.column_play_duration).notNullable();

        // The syntax `as (expression)` creates a generated column in SQLite.
        // We check for division by zero to prevent errors.
        table.specificType(
            constants.column_score_calculated,
            generatedSQL
        );

    });

};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function (knex) {

    return knex.schema.dropTable(constants.table_name);

};
