// /src/types/index

export type User = {
    id: number;
    username: string;
    password_hash: string;
};

// This creates a union type: 'id' | 'username' | 'password_hash'
export type UserColumn = keyof User;

export interface Run {
    run_index: number;
    user_id: number;
    items_acquired: number;
    events_triggered: number;
    play_duration: number;
    score_calculated: number;
};

// This creates a union type: 'run_index' | 'user_id' | ...
export type RunColumn = keyof Run;

export type RunPayload = Omit<Run, 'run_index' | 'score_calculated'>;

// Add a custom property to the Request type
declare global {
    namespace Express {
        interface Request {
            user?: { id: number, username: string };
        }
    }
}
