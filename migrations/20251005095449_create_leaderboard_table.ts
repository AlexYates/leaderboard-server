// /migrations/20251005095449_create_leaderboard_table

import type { Knex } from "knex";
import { constants } from "../src/constants.js";

export async function up(knex: Knex): Promise<void> {

    const generatedSQL = `FLOAT GENERATED ALWAYS AS (CASE WHEN ${constants.column_play_duration} > 0 THEN CAST(${constants.column_items_acquired} + ${constants.column_events_triggered} AS REAL) / ${constants.column_play_duration} ELSE 0 END) STORED`;

    return knex.schema.createTable(constants.table_runs, function (table) {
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

export async function down(knex: Knex): Promise<void> {

    return knex.schema.dropTable(constants.table_runs);

};
