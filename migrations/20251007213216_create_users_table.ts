// /migrations/20251007213216_create_users_table

import type { Knex } from "knex";
import { constants } from "../src/constants.js";

export async function up(knex: Knex): Promise<void> {

    return knex.schema.createTable(constants.table_players, (table) => {
        table.increments(constants.column_id).primary();
        table.string(constants.column_player_name).notNullable().unique();
        table.string(constants.column_password_hash).notNullable();
        table.timestamps(true, true);
    });

};

export async function down(knex: Knex): Promise<void> {

    return knex.schema.dropTable(constants.table_players);

};

