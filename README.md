# README

## TYPESCRIPT

1. Install package dependencies.

    ```bash
    pnpm i
    ```

2. Remove any `*.sqlite` files that exist in `/database/`.

    ```bash
    rm ./database/*.sqlite3
    ```

3. Run database migrations and create a SQLite3 database in `/database/`.

    ```bash
    knex migrate:latest --knexfile knexfile.ts
    ```

4. NOTE: This will overwrite `/seeds/01_initial_data.ts`. Knex will create empty seed data in `/seeds/`, update it with data; see `/seeds/00_example.ts.txt`.

    ```bash
    $knex seed:make 01_initial_data
    ```

5. Populate the SQLite3 database in `/database/` with your seed data.

    ```bash
    knex seed:run --knexfile knexfile.ts
    ```

6. Build and run the server for `development`, on: <http://localhost:3001>

    ```bash
    pnpm dev
    ```

    ```bash
    Server is running on: http://localhost:3001
    /api/player/best-run/:playerName:  <http://localhost:3001/api/player/best-run/:playerName>
    /api/player/personal-bests/:playerName:  <http://localhost:3001/api/player/personal-bests/:playerName>
    /api/leaderboard/top-ten:  <http://localhost:3001/api/leaderboard/top-ten>
    ```

7. Manually check the API endpoints, with the `/test/api.http` calls.

    ```bash
    curl --request GET \
    --url http://localhost:3001/api/player/best-run/Peggy \
    --header 'user-agent: vscode-restclient'
    
    curl --request GET \
    --url http://localhost:3001/api/player/personal-bests/Peggy \
    --header 'user-agent: vscode-restclient'    

    curl --request GET \
    --url http://localhost:3001/api/leaderboard/top-ten \
    --header 'user-agent: vscode-restclient'

    curl --request POST \
    --url http://localhost:3001/api/run \
    --header 'content-type: application/json' \
    --header 'user-agent: vscode-restclient' \
    --data '{"player_name": "Bob","items_acquired": 22,"events_triggered": 27,"play_duration": 39}'
    ```

8. Build and start for `distribution`.

    ```bash
    pnpm build
    ```  

    ```bash
    pnpm start
    ```
