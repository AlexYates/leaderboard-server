// /tests/api.test.ts

import dotenv from 'dotenv';
assert(dotenv.config({ path: '.env.development' }).parsed);

import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import Knex from 'knex';

import knexConfig from '../knexfile.js';
import { RunPayload, User } from '../src/types/index.js';
import { createApp } from '../src/app.js';
import { constants } from '../src/constants.js';
import { assert } from 'console';

const testKnex = Knex(knexConfig.test);
const app = createApp(testKnex);

beforeEach(async () => {
    await testKnex.migrate.rollback(undefined, true);
    await testKnex.migrate.latest();
    await testKnex.seed.run();
});

afterAll(async () => {
    await testKnex.destroy();
});

describe('Leaderboard API', () => {

    describe('Public Endpoints', () => {
        it('GET /api/leaderboard/top-ten -> should be accessible without authentication', async () => {
            const _response = await request(app).get('/api/leaderboard/top-ten');
            expect(_response.status).toBe(200);
            expect(_response.body).toBeInstanceOf(Array);
        });

        it('GET /api/leaderboard/top-ten -> should return a populated array of users', async () => {
            const _response = await request(app).get('/api/leaderboard/top-ten');
            expect(_response.status).toBe(200);
            expect(_response.body).toBeInstanceOf(Array);
            expect(_response.body.length).toBeGreaterThan(0);
        });

        it('GET /api/user/best-run/:userName -> should return the best run for an existing user', async () => {
            const _username = 'TEST'; // This user is added by the seed file
            const _response = await request(app).get(`/api/user/best-run/${_username}`);
            expect(_response.status).toBe(200);
            expect(_response.body.username).toBe(_username);
        });

        it('GET /api/user/best-run/:userName -> should return 404 for a non-existent user', async () => {
            const _username = 'NonExistentUser';
            const _response = await request(app).get(`/api/user/best-run/${_username}`);
            expect(_response.status).toBe(404);
            expect(_response.body.error).toBe(`User with name '${_username}' not found`);
        });

        it('GET /api/user/personal-bests/:userName -> should return a triptych of bests', async () => {
            const _username = 'TEST';
            const _response = await request(app).get(`/api/user/personal-bests/${_username}`);
            expect(_response.status).toBe(200);
            expect(_response.body).toHaveProperty('fastestRun');
        });

    });

    describe('Authentication Endpoints', () => {
        const _user = {
            username: 'TestAuthUser',
            password: 'password123'
        };

        it('POST /api/authorisation/register -> should register a new user successfully', async () => {
            const _response = await request(app)
                .post('/api/authorisation/register')
                .send(_user);

            expect(_response.status).toBe(201);
            expect(_response.body.message).toBe('User created successfully.');
        });

        it('POST /api/authorisation/register -> should fail to register a duplicate user', async () => {
            // Register the user first
            await request(app).post('/api/authorisation/register').send(_user);
            // Try to register again
            const _response = await request(app).post('/api/authorisation/register').send(_user);

            expect(_response.status).toBe(409);
            expect(_response.body.error).toBe('Username likely already exists.');
        });

        it('POST /api/authorisation/login -> should log in a registered user and return a token', async () => {
            await request(app).post('/api/authorisation/register').send(_user);
            const _response = await request(app)
                .post('/api/authorisation/login')
                .send(_user);

            expect(_response.status).toBe(200);
            expect(_response.body).toHaveProperty('token');
            expect(_response.body.token).toEqual(expect.any(String));
        });

        it('POST /api/authorisation/login -> should fail with incorrect password', async () => {
            await request(app).post('/api/authorisation/register').send(_user);
            const _response = await request(app)
                .post('/api/authorisation/login')
                .send({ username: _user.username, password: 'wrongpassword' });

            expect(_response.status).toBe(400);
            expect(_response.body.error).toBe('Invalid credentials.');
        });

    });

    describe('Protected Endpoint: POST /api/run', () => {
        const _user = {
            username: 'TestRunSubmitter',
            password: 'password123'
        };
        let _token = '';

        // Before running tests in this block, register and log in the user to get a valid token.
        beforeEach(async () => {
            await request(app).post('/api/authorisation/register').send(_user);
            const _response = await request(app).post('/api/authorisation/login').send(_user);
            _token = _response.body.token;
        });

        it('should successfully post a run with a valid token and verify sorting', async () => {

            // The server gets the user from the token.
            const _run_payload: Omit<RunPayload, 'user_id'> = {
                items_acquired: 1000,
                events_triggered: 1000,
                play_duration: 10 // Score will be 200, guaranteed to be #1
            };

            // Post the new high score using the auth token from beforeEach
            const _response = await request(app)
                .post('/api/run')
                .set('Authorization', `Bearer ${_token}`)
                .send(_run_payload);

            // Assert that the POST was successful and returned the correct data
            expect(_response.status).toBe(201);
            expect(_response.body.message).toBe('Run successfully recorded.');
            // Assert that the username in the response comes from the token
            expect(_response.body.data.username).toBe(_user.username);
            expect(_response.body.data.score_calculated).toBe(200);

            // Fetch the leaderboard to verify the new entry is at the top
            const _leaderboard_response = await request(app).get('/api/leaderboard/top-ten');

            // Assert that the leaderboard endpoint is working correctly
            expect(_leaderboard_response.status).toBe(200);
            expect(_leaderboard_response.body).toBeInstanceOf(Array);

            // Verify the new run is at rank #1
            const _player = _leaderboard_response.body[0];
            expect(_player.username).toBe(_user.username);
            expect(_player.score_calculated).toBe(200);
        });

        it('should FAIL to post a run without an authentication token', async () => {
            const _run_payload: Omit<RunPayload, 'user_id'> = {
                items_acquired: 10,
                events_triggered: 10,
                play_duration: 20
            };
            const _response = await request(app).post('/api/run').send(_run_payload);

            expect(_response.status).toBe(401);
            expect(_response.body.error).toBe("No token provided.");
        });

        it('should FAIL to post a run with an invalid or malformed token', async () => {
            const _run_payload: Omit<RunPayload, 'user_id'> = {
                items_acquired: 10,
                events_triggered: 10,
                play_duration: 20
            };
            const _response = await request(app)
                .post('/api/run')
                .set('Authorization', 'Bearer invalidtoken123')
                .send(_run_payload);

            expect(_response.status).toBe(403);
            expect(_response.body.error).toBe("Token is not valid.");
        });

        it('should successfully post a run with a valid authentication token', async () => {
            const _run_payload: Omit<RunPayload, 'user_id'> = {
                items_acquired: 100,
                events_triggered: 50,
                play_duration: 75
            };

            const _response = await request(app)
                .post('/api/run')
                .set('Authorization', `Bearer ${_token}`)
                .send(_run_payload);

            expect(_response.status).toBe(201);
            expect(_response.body.message).toBe('Run successfully recorded.');

            expect(_response.body.data.username).toBe(_user.username);
            expect(_response.body.data.score_calculated).toBe(2); // (100+50)/75
        });

        it('should return 400 for missing data', async () => {
            const _run_payload = { username: 'IncompleteUser' };
            const _response = await request(app)
                .post('/api/run')
                .set('Authorization', `Bearer ${_token}`)
                .send(_run_payload);
            expect(_response.status).toBe(400);
        });

        it('POST /api/run -> should return 400 for invalid data fields', async () => {
            const _run_payload: Omit<RunPayload, 'user_id'> = {
                items_acquired: 100,
                events_triggered: 50,
                play_duration: 0 // Logically invalid
            };

            const _response = await request(app)
                .post('/api/run')
                .set('Authorization', `Bearer ${_token}`)
                .send(_run_payload);

            expect(_response.status).toBe(400);
            expect(_response.body.error).toBe('Missing or invalid run data fields.');
        });

        it('POST /api/run -> should return 400 for malformed JSON', async () => {
            const _run_payload = '{"username": "Trailing Comma", "items_acquired": 10,}'; // Invalid trailing comma

            const _response = await request(app)
                .post('/api/run')
                .set('Content-Type', 'application/json')
                .send(_run_payload);

            expect(_response.status).toBe(400);
            expect(_response.body.error).toBe("Malformed JSON in request body.");
        });
    });

});
