// /src/types/index

// All columns in 'runs' table, even the auto-generated ones.
export interface Run {
    run_index: number;
    player_name: string;
    items_acquired: number;
    events_triggered: number;
    play_duration: number;
    score_calculated: number;
}

// RunPayload type, constructed by Omitting properties from the Run interface type.
export type RunPayload = Omit<Run, 'run_index' | 'score_calculated'>;
