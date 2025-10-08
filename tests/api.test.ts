// /tests/api.test.ts

import dotenv from 'dotenv';
dotenv.config({ path: '.env.development' });
import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import Knex from 'knex';

import knexConfig from '../knexfile.js';
import { RunPayload } from '../src/types/index.js';
import { createApp } from '../src/app.js';
import { constants } from '../src/constants.js';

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
            const response = await request(app).get('/api/leaderboard/top-ten');
            expect(response.status).toBe(200);
            expect(response.body).toBeInstanceOf(Array);
        });

        it('GET /api/leaderboard/top-ten -> should return a populated array of players', async () => {
            const response = await request(app).get('/api/leaderboard/top-ten');
            expect(response.status).toBe(200);
            expect(response.body).toBeInstanceOf(Array);
            expect(response.body.length).toBeGreaterThan(0);
            expect(response.body[0]).toHaveProperty(constants.column_player_name);
        });

        it('GET /api/player/best-run/:playerName -> should return the best run for an existing player', async () => {
            const playerName = 'TEST'; // This player is added by the seed file
            const response = await request(app).get(`/api/player/best-run/${playerName}`);
            expect(response.status).toBe(200);
            expect(response.body.player_name).toBe(playerName);
        });

        it('GET /api/player/best-run/:playerName -> should return 404 for a non-existent player', async () => {
            const playerName = 'NonExistentPlayer';
            const response = await request(app).get(`/api/player/best-run/${playerName}`);
            expect(response.status).toBe(404);
            expect(response.body.error).toBe(`Player with name '${playerName}' not found`);
        });

        it('GET /api/player/personal-bests/:playerName -> should return a triptych of bests', async () => {
            const playerName = 'TEST';
            const response = await request(app).get(`/api/player/personal-bests/${playerName}`);
            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('fastestRun');
        });

    });

    describe('Authentication Endpoints', () => {
        const testPlayer = {
            player_name: 'TestAuthUser',
            password: 'password123'
        };

        it('POST /api/authorisation/register -> should register a new player successfully', async () => {
            const response = await request(app)
                .post('/api/authorisation/register')
                .send(testPlayer);

            expect(response.status).toBe(201);
            expect(response.body.message).toBe('Player created successfully.');
        });

        it('POST /api/authorisation/register -> should fail to register a duplicate player', async () => {
            // Register the user first
            await request(app).post('/api/authorisation/register').send(testPlayer);
            // Try to register again
            const response = await request(app).post('/api/authorisation/register').send(testPlayer);

            expect(response.status).toBe(500);
            expect(response.body.error).toBe('Player Name likely already exists.');
        });

        it('POST /api/authorisation/login -> should log in a registered player and return a token', async () => {
            await request(app).post('/api/authorisation/register').send(testPlayer);
            const response = await request(app)
                .post('/api/authorisation/login')
                .send(testPlayer);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('token');
            expect(response.body.token).toEqual(expect.any(String));
        });

        it('POST /api/authorisation/login -> should fail with incorrect password', async () => {
            await request(app).post('/api/authorisation/register').send(testPlayer);
            const response = await request(app)
                .post('/api/authorisation/login')
                .send({ player_name: testPlayer.player_name, password: 'wrongpassword' });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Invalid credentials.');
        });

    });

    describe('Protected Endpoint: POST /api/run', () => {
        const testPlayer = {
            player_name: 'TestRunSubmitter',
            password: 'password123'
        };
        let authToken = '';

        // Before running tests in this block, register and log in the user to get a valid token.
        beforeEach(async () => {
            await request(app).post('/api/authorisation/register').send(testPlayer);
            const loginResponse = await request(app).post('/api/authorisation/login').send(testPlayer);
            authToken = loginResponse.body.token;
        });

        it('should successfully post a run with a valid token and verify sorting', async () => {
            const newRun: Omit<RunPayload, 'player_name'> = {
                items_acquired: 1000,
                events_triggered: 1000,
                play_duration: 10 // Score will be 200
            };

            const postResponse = await request(app)
                .post('/api/run')
                .set('Authorization', `Bearer ${authToken}`)
                .send(newRun);

            expect(postResponse.status).toBe(201);
            expect(postResponse.body.data.player_name).toBe(testPlayer.player_name);
            expect(postResponse.body.data.score_calculated).toBe(200);

            // Now, verify that this new run is at the top of the leaderboard
            const leaderboardResponse = await request(app).get('/api/leaderboard/top-ten');
            expect(leaderboardResponse.body[0].player_name).toBe(testPlayer.player_name);
        });

        it('should FAIL to post a run without an authentication token', async () => {
            const newRun: RunPayload = {
                player_name: 'doesnt_matter', // This should be ignored by the server
                items_acquired: 10,
                events_triggered: 10,
                play_duration: 20
            };
            const response = await request(app).post('/api/run').send(newRun);

            expect(response.status).toBe(401);
            expect(response.body.error).toBe("No token provided.");
        });

        it('should FAIL to post a run with an invalid or malformed token', async () => {
            const newRun: RunPayload = {
                player_name: 'doesnt_matter',
                items_acquired: 10,
                events_triggered: 10,
                play_duration: 20
            };
            const response = await request(app)
                .post('/api/run')
                .set('Authorization', 'Bearer invalidtoken123')
                .send(newRun);

            expect(response.status).toBe(403);
            expect(response.body.error).toBe("Token is not valid.");
        });

        it('should successfully post a run with a valid authentication token', async () => {
            const newRun: Omit<RunPayload, 'player_name'> = {
                items_acquired: 100,
                events_triggered: 50,
                play_duration: 75
            };

            const response = await request(app)
                .post('/api/run')
                .set('Authorization', `Bearer ${authToken}`)
                .send(newRun);

            expect(response.status).toBe(201);
            expect(response.body.message).toBe('Run successfully recorded.');

            expect(response.body.data.player_name).toBe(testPlayer.player_name);
            expect(response.body.data.score_calculated).toBe(2); // (100+50)/75
        });

        it('should return 400 for missing data', async () => {
            const badRun = { player_name: 'IncompletePlayer' };
            const response = await request(app)
                .post('/api/run')
                .set('Authorization', `Bearer ${authToken}`)
                .send(badRun);
            expect(response.status).toBe(400);
        });

        it('POST /api/run -> should return 400 for invalid play_duration (zero)', async () => {
            const newRun: Omit<RunPayload, 'player_name'> = {
                items_acquired: 100,
                events_triggered: 50,
                play_duration: 0 // Logically invalid
            };

            const response = await request(app)
                .post('/api/run')
                .set('Authorization', `Bearer ${authToken}`)
                .send(newRun);

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Play duration must be greater than zero.');
        });

        it('POST /api/run -> should return 400 for malformed JSON', async () => {
            const malformedJson = '{"player_name": "Trailing Comma", "items_acquired": 10,}'; // Invalid trailing comma

            const response = await request(app)
                .post('/api/run')
                .set('Content-Type', 'application/json')
                .send(malformedJson);

            expect(response.status).toBe(400);
            expect(response.body.error).toBe("Malformed JSON in request body.");
        });
    });


});
