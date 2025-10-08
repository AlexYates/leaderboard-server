// /src/app.ts

import path, { dirname } from 'path';
import { fileURLToPath } from 'url';
import express, { Request, Response, NextFunction } from 'express';
import { Knex } from 'knex';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

import { authenticateToken } from './middleware/authorisation.js';
import { Run, RunPayload, Player } from './types/index.js';
import { constants } from './constants.js';

export function createApp(knex: Knex) {

    const app = express();

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);

    app.use(express.json());
    app.use(express.static(path.join(__dirname, '..', 'public')));

    // Custom error handling
    app.use((
        err: Error,
        _req: Request,
        res: Response,
        next: NextFunction,
    ) => {
        // Check if the error is a SyntaxError thrown by the JSON parser
        // The 'status' property is added by the body-parser middleware (used by express.json)
        if (err instanceof SyntaxError && 'status' in err && (err).status === 400) {
            return res.status(400).json({ error: "Malformed JSON in request body." });
        }

        // If it's a different kind of error, pass it to the default Express error handler
        next(err);
    });

    // API endpoint for player's highest scored run
    app.get(
        '/api/player/best-run/:playerName',
        async (
            req: Request<{ playerName: String }>,
            res: Response<Run | { error: String }>
        ) => {
            const { playerName } = req.params;
            try {
                const bestRun = await knex<Run>(constants.table_runs)
                    .where(constants.column_player_name, playerName)
                    .orderBy(constants.column_score_calculated, 'desc')
                    .first();

                if (!bestRun) {
                    return res.status(404).json({ error: `Player with name '${playerName}' not found` });
                }

                res.json(bestRun);
            } catch (error) {
                res.status(404).json({ error: 'Error fetching player data' });
            }
        });

    // API endpoint for the triptych data
    app.get(
        '/api/player/personal-bests/:playerName',
        async (
            req: Request<{ playerName: string }>,
            res: Response
        ) => {
            const { playerName } = req.params;
            try {

                const fastestRun = await knex(constants.table_runs).where(constants.column_player_name, playerName).orderBy(constants.column_play_duration, 'asc').first();

                if (!fastestRun) {
                    return res.status(404).json({ error: `Player with name '${playerName}' not found` });
                }

                const mostEventful = await knex(constants.table_runs).where(constants.column_player_name, playerName).orderBy(constants.column_events_triggered, 'desc').first();
                const greediestRun = await knex(constants.table_runs).where(constants.column_player_name, playerName).orderBy(constants.column_items_acquired, 'desc').first();

                res.json({
                    fastestRun: { run_index: fastestRun.run_index, value: fastestRun.play_duration },
                    mostEventful: { run_index: mostEventful.run_index, value: mostEventful.events_triggered },
                    greediestRun: { run_index: greediestRun.run_index, value: greediestRun.items_acquired },
                });

            } catch (error) {
                res.status(404).json({ error: 'Error fetching personal bests' });
            }
        });

    // API endpoint for the top-ten players
    app.get(
        '/api/leaderboard/top-ten',
        async (
            _req: Request,
            res: Response<Run[] | { error: string }>
        ) => {
            try {
                const topTen = await knex(constants.table_runs)
                    .orderBy(constants.column_score_calculated, 'desc')
                    .limit(10);
                res.json(topTen);
            } catch (error) {
                res.status(500).json({ error: 'Error fetching leaderboard data' });
            }
        });

    // POST API endpoint to register a new Player
    app.post(
        '/api/authorisation/register',
        async (
            req: Request,
            res: Response
        ) => {
            const { player_name, password } = req.body;
            if (!player_name || !password) {
                return res.status(400).json({ error: 'Player Name and Password are required.' });
            }
            try {
                const hashedPassword = await bcrypt.hash(password, 10);
                await knex<Player>(constants.table_players).insert({ player_name, password_hash: hashedPassword });
                res.status(201).json({ message: 'Player created successfully.' });
            } catch (error) {
                res.status(500).json({ error: 'Player Name likely already exists.' });
            }
        });

    // POST API endpoint to Login and get a Token
    app.post(
        '/api/authorisation/login',
        async (
            req: Request,
            res: Response
        ) => {
            const { player_name, password } = req.body;
            const player = await knex<Player>(constants.table_players).where({ player_name }).first();
            if (!player) {
                return res.status(400).json({ error: 'Invalid credentials.' });
            }

            const validPassword = await bcrypt.compare(password, player.password_hash);
            if (!validPassword) {
                return res.status(400).json({ error: 'Invalid credentials.' });
            }

            const payload = { id: player.id, player_name: player.player_name };
            const token = jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '1d' });

            res.json({ token });
        });

    //  POST API endpoint record a player's Run
    app.post(
        '/api/run',
        authenticateToken,
        async (
            req: Request<{}, {}, RunPayload>,
            res: Response
        ) => {

            if (!req.player) {
                return res.status(401).json({ error: "Authentication error." });
            }

            const player_name = req.player.player_name;
            const {
                // player_name,
                items_acquired,
                events_triggered,
                play_duration
            } = req.body;

            // Basic validation
            if (!player_name || typeof items_acquired === 'undefined' || typeof events_triggered === 'undefined') {
                return res.status(400).json({ error: 'Missing required run data fields.' });
            }

            // Prevent division by zero in the database (even though we handle it in the migration,
            if (!play_duration || play_duration <= 0) {
                return res.status(400).json({ error: 'Play duration must be greater than zero.' });
            }

            // Prepare data 
            const newRun: RunPayload = { player_name, items_acquired, events_triggered, play_duration, };

            try {
                const returnedData = await knex<Run>(constants.table_runs).insert(newRun, [constants.column_run_index]);
                const insertedRowObject = returnedData[0];
                const runIndex = insertedRowObject[constants.column_run_index];

                const insertedRun = await knex<Run>(constants.table_runs)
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

    return app;
}