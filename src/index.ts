// /src/index

import path from 'path';
import dotenv from 'dotenv';

import Knex from 'knex';
import knexConfig from '../knexfile.js';
import { createApp } from './app.js';

const knex = Knex(knexConfig.development);
const app = createApp(knex);

const envPath = path.resolve(process.cwd(), `.env.${process.env.NODE_ENV || 'development'}`);
dotenv.config({ path: envPath });

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(`Server is running on: http://localhost:${PORT}`);
    console.log(`- GET\t\t/api/player/best-run/:playerName`);
    console.log(`- GET\t\t/api/player/personal-bests/:playerName`);
    console.log(`- GET\t\t/api/leaderboard/top-ten`);
    console.log(`- POST\t\t/api/run`);
});
