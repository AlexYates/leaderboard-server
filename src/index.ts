// /src/index

import path from 'path';
import dotenv from 'dotenv';

const envPath = path.resolve(process.cwd(), `.env.${process.env.NODE_ENV || 'development'}`);
dotenv.config({ path: envPath });
console.log(`Loading environment from: ${envPath}`);

import app from './app.js';

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(`Server is running on: http://localhost:${PORT}`);
    console.log(`- GET\t\t/api/player/best-run/:playerName`);
    console.log(`- GET\t\t/api/player/personal-bests/:playerName`);
    console.log(`- GET\t\t/api/leaderboard/top-ten`);
    console.log(`- POST\t\t/api/run`);
});
