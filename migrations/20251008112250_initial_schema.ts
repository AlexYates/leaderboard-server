import type { Knex } from "knex";

import { constants } from "../src/constants.js";

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable(constants.table_users, (table) => {
        table.increments(constants.table_users_column_id_pk).primary();
        table.string(constants.table_users_column_username).notNullable().unique();
        table.string(constants.table_users_column_password_hash).notNullable();
        table.timestamps(true, true);
    });

    await knex.schema.createTable(constants.table_runs, (table) => {
        table.increments(constants.table_runs_column_run_index);

        table.integer(constants.table_runs_column_user_id).unsigned().notNullable();
        table.foreign(constants.table_runs_column_user_id)
            .references(constants.table_users_column_id_pk)
            .inTable(constants.table_users)
            .onDelete('CASCADE');

        table.integer(constants.table_runs_column_items_acquired).notNullable();
        table.integer(constants.table_runs_column_events_triggered).notNullable();
        table.integer(constants.table_runs_column_play_duration).notNullable();

        const generatedSQL = `FLOAT GENERATED ALWAYS AS (CASE WHEN ${constants.table_runs_column_play_duration} > 0 THEN CAST(${constants.table_runs_column_items_acquired} + ${constants.table_runs_column_events_triggered} AS REAL) / ${constants.table_runs_column_play_duration} ELSE 0 END) STORED`;
        table.specificType(constants.table_runs_column_score_calculated, generatedSQL);
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTable(constants.table_runs);
    await knex.schema.dropTable(constants.table_users);
}