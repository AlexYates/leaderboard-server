// /tests/api.test.ts

import request from 'supertest';
import app from '../src/app.js';

import { RunPayload } from '../src/types';
import { constants } from '../src/constants.js';

describe('Leaderboard API Endpoints', () => {

    // Check if the first player has the expected properties
    it('GET /api/leaderboard/top-ten -> should return an array of top players', async () => {
        const response = await request(app).get('/api/leaderboard/top-ten');

        expect(response.status).toBe(200);
        expect(response.body).toBeInstanceOf(Array);
        // Based on our seed file, we should have some data
        expect(response.body.length).toBeGreaterThan(0);
        // Check if the first player has the expected properties
        expect(response.body[0]).toHaveProperty(constants.column_player_name);
        expect(response.body[0]).toHaveProperty(constants.column_score_calculated);
    });

    // Check if the sorting is actually working
    it('GET /api/leaderboard/top-ten -> should return players sorted by score in descending order', async () => {
        // 1. Post a new run with a very high score that should definitely be #1
        const superStarRun: RunPayload = {
            player_name: 'TheWinner',
            items_acquired: 1000,
            events_triggered: 1000,
            play_duration: 10 // Score will be (1000+1000)/10 = 200
        };
        await request(app).post('/api/run').send(superStarRun);

        // 2. Now, get the top ten and verify the new player is at the top
        const response = await request(app).get('/api/leaderboard/top-ten');

        expect(response.status).toBe(200);
        expect(response.body).toBeInstanceOf(Array);
        expect(response.body[0].player_name).toBe('TheWinner');
        expect(response.body[0].score_calculated).toBe(200);
    });

    // The player "TEST" is added by our seed file
    // it('GET /api/player/best-run/:playerName -> should return the best run for an existing player', async () => {
    //     // The player "TEST" is added by our seed file
    //     const playerName = 'TEST';
    //     const response = await request(app).get(`/api/player/best-run/${playerName}`);

    //     expect(response.status).toBe(200);
    //     expect(response.body).toHaveProperty('run_index');
    //     expect(response.body.player_name).toBe(playerName);
    // });

    it('GET /api/player/best-run/:playerName -> should return a status 404 and a error message-body for a non-existent player', async () => {
        const playerName = 'NonExistentPlayer';
        const response = await request(app).get(`/api/player/best-run/${playerName}`);

        expect(response.status).toStrictEqual(404);
        expect(response.body).toStrictEqual({ error: `Player with name '${playerName}' not found` });
    });

    it('GET /api/player/personal-bests/:playerName -> should return a triptych of bests for an existing player', async () => {
        const playerName = 'TEST';
        const response = await request(app).get(`/api/player/personal-bests/${playerName}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('fastestRun');
        expect(response.body).toHaveProperty('mostEventful');
        expect(response.body).toHaveProperty('greediestRun');
        expect(response.body.fastestRun).toHaveProperty('run_index');
    });

    // Check that the score was calculated ( (50+50)/100 = 1 )
    it('POST /api/run -> should create a new player run successfully', async () => {

        const items_acquired: number = 50;
        const events_triggered: number = 50;
        const play_duration: number = 100;

        const newRun: RunPayload = {
            player_name: 'SuperTestPlayer',
            items_acquired,
            events_triggered,
            play_duration
        };

        const response = await request(app)
            .post('/api/run')
            .send(newRun);

        expect(response.status).toBe(201);
        expect(response.body.message).toBe('Run successfully recorded.');
        expect(response.body.data.player_name).toBe('SuperTestPlayer');
        // Check that the score was calculated ( (50+50)/100 = 1 )
        expect(response.body.data.score_calculated).toBe(1);
    });

    // items_acquired is missing
    it('POST /api/run -> should return 400 for missing data', async () => {

        const events_triggered: number = 10;
        const play_duration: number = 10;

        const badRun = {
            player_name: 'IncompletePlayer',
            // items_acquired is missing
            events_triggered,
            play_duration
        };

        const response = await request(app)
            .post('/api/run')
            .send(badRun);

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('Missing required run data fields.');
    });

    // Logically invalid
    it('POST /api/run -> should return 400 for invalid play_duration (zero)', async () => {
        const newRun: RunPayload = {
            player_name: 'TimeTraveler',
            items_acquired: 10,
            events_triggered: 10,
            play_duration: 0 // Logically invalid
        };

        const response = await request(app)
            .post('/api/run')
            .send(newRun);

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('Play duration must be greater than zero.');
    });

    // Invalid trailing comma
    it('POST /api/run -> should return 400 for malformed JSON', async () => {
        const malformedJson = '{"player_name": "Broken", "items_acquired": 10,}'; // Invalid trailing comma

        const response = await request(app)
            .post('/api/run')
            .set('Content-Type', 'application/json')
            .send(malformedJson);

        expect(response.status).toBe(400);
        expect(response.body.error).toBe("Malformed JSON in request body.");
    });

});
