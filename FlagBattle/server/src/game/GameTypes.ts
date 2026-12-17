
export interface Player {
    id: string;
    name: string;
}

export type GamePhase = "waiting" | "countdown" | "playing";

export interface GameState {
    phase: GamePhase;
    round: number;
    turnIndex: number;
    activePlayerId: string | null;
    remainingSeconds: number;
}

export interface Room {
    code: string;
    hostId: string;
    players: Player[];
    game: GameState;
}
