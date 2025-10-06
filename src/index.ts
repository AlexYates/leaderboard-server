// /src/index

import path, { dirname } from 'path';
import { fileURLToPath } from 'url';

import express, { Request, Response, NextFunction } from 'express';
import Knex from 'knex';

// import knexConfig from './knexfile.js';
import knexConfig from '../knexfile.js';

import { Run, RunPayload } from './types/index.js';
import { constants } from './constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Initialise Knex with the development configuration
const knex = Knex(knexConfig.development);

const app = express();
const PORT = process.env.PORT || 3001; // TODO: Pull the PORT in from ENV

// JSON middleware
app.use(express.json());

// Static middleware for public directory
app.use(express.static(path.join(__dirname, '..', 'public')));

// API endpoint for player's highest scored run
app.get('/api/player/best-run/:playerName', async (
    req: Request<{ playerName: String }>,
    res: Response<Run | { error: String }>
) => {
    const { playerName } = req.params;
    try {
        const bestRun = await knex<Run>(constants.table_name)
            .where(constants.column_player_name, playerName)
            .orderBy(constants.column_score_calculated, 'desc')
            .first();
        res.json(bestRun);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching player data' });
    }
});

// API endpoint for the triptych data
app.get('/api/player/personal-bests/:playerName', async (
    req: Request<{ playerName: string }>,
    res: Response
) => {
    const { playerName } = req.params;
    try {

        const fastestRun = await knex(constants.table_name).where(constants.column_player_name, playerName).orderBy(constants.column_play_duration, 'asc').first();
        const mostEventful = await knex(constants.table_name).where(constants.column_player_name, playerName).orderBy(constants.column_events_triggered, 'desc').first();
        const greediestRun = await knex(constants.table_name).where(constants.column_player_name, playerName).orderBy(constants.column_items_acquired, 'desc').first();

        res.json({
            fastestRun: { run_index: fastestRun.run_index, value: fastestRun.play_duration },
            mostEventful: { run_index: mostEventful.run_index, value: mostEventful.events_triggered },
            greediestRun: { run_index: greediestRun.run_index, value: greediestRun.items_acquired },
        });

    } catch (error) {
        res.status(500).json({ error: 'Error fetching personal bests' });
    }
});

// API endpoint for the top-ten players
app.get('/api/leaderboard/top-ten', async (
    req: Request,
    res: Response<Run[] | { error: string }>
) => {
    try {
        const topTen = await knex(constants.table_name)
            .orderBy(constants.column_score_calculated, 'desc')
            .limit(10);
        res.json(topTen);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching leaderboard data' });
    }
});


// API endpoint to POST data for a player's run
app.post('/api/run', async (
    req: Request<{}, {}, RunPayload>,
    res: Response
) => {
    // We expect the body to contain the raw data keys from the front-end/game
    const {
        player_name,
        items_acquired,
        events_triggered,
        play_duration
    } = req.body;

    // Basic validation
    if (!player_name || typeof items_acquired === 'undefined' || typeof events_triggered === 'undefined' || !play_duration) {
        return res.status(400).json({ error: 'Missing required run data fields.' });
    }

    // Prevent division by zero in the database (even though we handle it in the migration, it's safer to block the insert if play_duration is 0)
    if (play_duration <= 0) {
        return res.status(400).json({ error: 'Play duration must be greater than zero.' });
    }

    // Prepare data 
    const newRun: RunPayload = { player_name, items_acquired, events_triggered, play_duration, };

    try {
        // Insert the new run and return the Run_Index of the new row

        // Knex returns [{ run_index: 105 }]
        const returnedData = await knex<Run>(constants.table_name).insert(newRun, [constants.column_run_index]);
        // Get the first object from the array
        const insertedRowObject = returnedData[0];
        // Extract the VALUE from the object
        const runIndex = insertedRowObject[constants.column_run_index];

        // Fetch the complete inserted record (including the calculated_score)
        const insertedRun = await knex<Run>(constants.table_name)
            .where(constants.column_run_index, runIndex)
            .first();

        res.status(201).json({
            message: 'Run successfully recorded.',
            data: insertedRun
        });

    } catch (error) {
        console.error('API Error in POST /api/run:', error);
        res.status(500).json({ error: 'Failed to record run data.' });
    }
});

// Custom error handling
app.use((
    err: Error,
    _req: Request,
    res: Response,
    next: NextFunction,
) => {
    // Check if the error is a SyntaxError thrown by the JSON parser
    // The 'status' property is added by the body-parser middleware (used by express.json)
    // if (err instanceof SyntaxError && 'status' in err && (err as any).status === 400) {
    if (err instanceof SyntaxError && 'status' in err && (err).status === 400) {
        console.error('Bad JSON format received:', err.message);
        // Send a clean, user-friendly error response
        return res.status(400).json({ error: "Malformed JSON in request body." });
    }

    // If it's a different kind of error, pass it to the default Express error handler
    next(err);
});

app.listen(PORT, () => {
    console.log(`Server is running on: http://localhost:${PORT}`);
    console.log(`- GET\t\t/api/player/best-run/:playerName`);
    console.log(`- GET\t\t/api/player/personal-bests/:playerName`);
    console.log(`- GET\t\t/api/leaderboard/top-ten`);
    console.log(`- POST\t\t/api/run`);
});
