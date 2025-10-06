// /index.js

const constants = require("./constants.js").constants;

const path = require('path');
const express = require('express');
const knex = require('knex')(require('./knexfile').development);

const app = express();
const PORT = process.env.PORT || 3001; // TODO: Pull the PORT in from ENV

// JSON middleware
app.use(express.json());

// Static middleware for public directory
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint for player's highest scored run
app.get('/api/player/best-run/:playerName', async (req, res) => {
    const { playerName } = req.params;
    try {
        const bestRun = await knex(constants.table_name)
            .where(constants.column_player_name, playerName)
            .orderBy(constants.column_score_calculated, 'desc')
            .first();
        res.json(bestRun);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching player data' });
    }
});

// API endpoint for the triptych data
app.get('/api/player/personal-bests/:playerName', async (req, res) => {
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
app.get('/api/leaderboard/top-ten', async (req, res) => {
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
app.post('/api/run', async (req, res) => {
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

    // Prepare data for insertion using the database column names from constants
    const newRun = {
        [constants.column_player_name]: player_name,
        [constants.column_items_acquired]: items_acquired,
        [constants.column_events_triggered]: events_triggered,
        [constants.column_play_duration]: play_duration,
        // NOTE: The database will automatically calculate the score
    };

    try {
        // Insert the new run and return the Run_Index of the new row

        // Knex returns [{ run_index: 105 }]
        const returnedData = await knex(constants.table_name).insert(newRun, [constants.column_run_index]);
        // Get the first object from the array
        const insertedRowObject = returnedData[0];
        // Extract the VALUE from the object
        const runIndex = insertedRowObject[constants.column_run_index];

        // Fetch the complete inserted record (including the calculated_score)
        const insertedRun = await knex(constants.table_name)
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
// app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
app.use((err, req, res, next) => {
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
