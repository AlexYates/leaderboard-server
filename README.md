# README

## TYPESCRIPT

1. Install package dependencies; should you need to make any globally available (`pnpm add -g ...`) check the dev-dependencies in `package.json`.

    ```bash
    pnpm i
    ```

2. Create appopriate `.env.development` and `.env.development` files, using `.env.example` as a basis.

3. Remove any `*.sqlite` files that exist in `/database/`.

    ```bash
    rm ./database/*.sqlite3
    ```

4. Run database migrations and create a SQLite3 database in `/database/`.

    ```bash
    mkdir database
    pnpm db:migrate
    ```

5. Populate the SQLite3 database in `/database/` with your seed data.

    ```bash
    pnpm db:seed
    ```

6. Build and run the server for `development`, on: <http://localhost:3001>

    ```bash
    pnpm dev
    ```

    ```bash
    Server is running on: http://localhost:3001
    - GET           /api/user/best-run/:userName
    - GET           /api/user/personal-bests/:userName
    - GET           /api/leaderboard/top-ten
    - POST          /api/run
    ```

7. Run tests in watch-mode.

    ```bash
    pnpm test
    ```

8. Build into, and start serving from `dist`.

    ```bash
    pnpm build
    ```  

    ```bash
    pnpm start
    ```
