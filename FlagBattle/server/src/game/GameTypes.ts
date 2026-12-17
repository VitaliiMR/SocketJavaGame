export interface Player {
    id: string;
    name: string;
}

export type GamePhase = "waiting" | "countdown" | "playing" | "finished";

export interface PlayerRoundState {
    playerId: string;
    country: {
    name: string;
    code: string;
};
    attempts: number;
    correct: boolean;
    revealedLetters: number;
}

export interface GameState {
    phase: GamePhase;
    round: number;
    turnIndex: number;
    activePlayerId: string | null;
    remainingSeconds: number;

    // Scores persist throughout the match.
    scores: Record<string, number>;

    // Each player gets their own country during the round.
    playerStates: PlayerRoundState[];
}

export interface Room {
    code: string;
    hostId: string;
    players: Player[];
    game: GameState;
}