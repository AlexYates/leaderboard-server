// /src/app.ts

import path, { dirname } from 'path';
import { fileURLToPath } from 'url';
import express, { Request, Response, NextFunction } from 'express';
import { Knex } from 'knex';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

import { authenticateToken } from './middleware/authorisation.js';
import { Run, RunPayload, User } from './types/index.js';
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

    // API endpoint for user's highest scored run
    app.get(
        '/api/user/best-run/:userName',
        async (
            req: Request<{ userName: String }>,
            res: Response<Run | { error: String }>
        ) => {
            const { userName } = req.params;
            try {
                const _run = await knex(constants.table_runs)
                    .join(constants.table_users, `${constants.table_runs}.${constants.table_runs_column_user_id}`, '=', `${constants.table_users}.${constants.table_users_column_id_pk}`)
                    .where(constants.table_users_column_username, userName)
                    .orderBy(constants.table_runs_column_score_calculated, 'desc')
                    .first(`${constants.table_runs}.*`, `${constants.table_users}.${constants.table_users_column_username} as username`); // Select all from runs, and username

                if (!_run) {
                    return res.status(404).json({ error: `User with name '${userName}' not found` });
                }

                res.json(_run);
            } catch (error) {
                res.status(404).json({ error: 'Error fetching user data' });
            }
        });

    // API endpoint for the triptych data
    app.get(
        '/api/user/personal-bests/:userName',
        async (
            req: Request<{ userName: string }>,
            res: Response
        ) => {
            const { userName } = req.params;
            try {
                // Find the user's ID first, as it's more efficient than joining three times
                const _user = await knex(constants.table_users).where(constants.table_users_column_username, userName).first();
                if (!_user) {
                    return res.status(404).json({ error: `User with name '${userName}' not found` });
                }

                // Now query the runs table using the user's ID
                const _fastest_run = await knex(constants.table_runs).where(constants.table_runs_column_user_id, _user.id).orderBy(constants.table_runs_column_play_duration, 'asc').first();
                const _most_eventful = await knex(constants.table_runs).where(constants.table_runs_column_user_id, _user.id).orderBy(constants.table_runs_column_events_triggered, 'desc').first();
                const _greediest_run = await knex(constants.table_runs).where(constants.table_runs_column_user_id, _user.id).orderBy(constants.table_runs_column_items_acquired, 'desc').first();

                // Handle case where user exists but has no runs
                if (!_fastest_run) {
                    return res.json({ fastestRun: null, mostEventful: null, greediestRun: null });
                }

                res.json({
                    fastestRun: { run_index: _fastest_run.run_index, value: _fastest_run.play_duration },
                    mostEventful: { run_index: _most_eventful.run_index, value: _most_eventful.events_triggered },
                    greediestRun: { run_index: _greediest_run.run_index, value: _greediest_run.items_acquired },
                });

            } catch (error) {
                res.status(404).json({ error: 'Error fetching personal bests' });
            }
        });

    // API endpoint for the top-ten users
    app.get(
        '/api/leaderboard/top-ten',
        async (
            _req: Request,
            res: Response<Run[] | { error: string }>
        ) => {
            try {
                const _response = await knex(constants.table_runs)
                    .join(
                        constants.table_users,
                        `${constants.table_runs}.${constants.table_runs_column_user_id}`,
                        '=',
                        `${constants.table_users}.${constants.table_users_column_id_pk}`
                    )
                    .select(
                        `${constants.table_runs}.*`, // Select all columns from the runs table
                        `${constants.table_users}.${constants.table_users_column_username} as username` // And select the username
                    )
                    .orderBy(constants.table_runs_column_score_calculated, 'desc')
                    .limit(10);
                res.json(_response);
            } catch (error) {
                res.status(500).json({ error: 'Error fetching leaderboard data' });
            }
        });

    // POST API endpoint to register a new User
    app.post(
        '/api/authorisation/register',
        async (
            req: Request,
            res: Response
        ) => {
            const { username, password } = req.body;
            if (!username || !password) {
                return res.status(400).json({ error: 'User Name and Password are required.' });
            }
            try {
                const _password_hashed = await bcrypt.hash(password, 10);
                await knex<User>(constants.table_users).insert({ username: username, password_hash: _password_hashed });
                res.status(201).json({ message: 'User created successfully.' });
            } catch (error) {
                res.status(409).json({ error: 'Username likely already exists.' });
            }
        });

    // POST API endpoint to Login and get a Token
    app.post(
        '/api/authorisation/login',
        async (
            req: Request,
            res: Response
        ) => {
            const { username, password } = req.body;
            const _user = await knex<User>(constants.table_users).where({ username }).first() as User;
            if (!_user) {
                return res.status(400).json({ error: 'Invalid credentials.' });
            }

            const _validPassword = await bcrypt.compare(password, _user.password_hash);
            if (!_validPassword) {
                return res.status(400).json({ error: 'Invalid credentials.' });
            }

            const _payload = { id: _user.id, username: _user.username };
            const _token = jwt.sign(_payload, process.env.JWT_SECRET as string, { expiresIn: '1d' });

            res.json({ token: _token });
        });

    //  POST API endpoint record a User's Run
    app.post(
        '/api/run',
        authenticateToken,
        async (
            req: Request<{}, {}, RunPayload>,
            res: Response
        ) => {

            if (!req.user) {
                return res.status(401).json({ error: "Authentication error." });
            }

            const _user_id = req.user.id;
            const {
                items_acquired,
                events_triggered,
                play_duration
            } = req.body;

            // Basic validation
            if (typeof items_acquired === 'undefined' || typeof events_triggered === 'undefined' || !play_duration || play_duration <= 0) {
                return res.status(400).json({ error: 'Missing or invalid run data fields.' }); 
            }

            // Prevent division by zero in the database (even though we handle it in the migration)
            if (!play_duration || play_duration <= 0) {
                return res.status(400).json({ error: 'Play duration must be greater than zero.' });
            }

            // Prepare data 
            const _run_payload: RunPayload = {
                user_id: _user_id,
                items_acquired,
                events_triggered,
                play_duration
            };

            try {
                const _data = await knex<Run>(constants.table_runs).insert(_run_payload, [constants.table_runs_column_run_index]);

                // JOIN with the users table to get the username for the response - TODO: Fix this monstrosity of interpolated strings!
                const _run_index = _data[0].run_index;
                const _run = await knex(constants.table_runs)
                    .join(constants.table_users, `${constants.table_runs}.${constants.table_runs_column_user_id}`, '=', `${constants.table_users}.${constants.table_users_column_id_pk}`)
                    .where(constants.table_runs_column_run_index, _run_index)
                    .first(`${constants.table_runs}.*`, `${constants.table_users}.${constants.table_users_column_username} as username`);

                res.status(201).json({
                    message: 'Run successfully recorded.',
                    data: _run
                });

            } catch (error) {
                console.error('API Error in POST /api/run:', error);
                res.status(500).json({ error: 'Failed to record run data.' });
            }
        });

    return app;
}