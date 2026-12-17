
import "./style.scss";
import { socket } from "./socket";

interface Player {
    id: string;
    name: string;
}

interface PlayerRoundState {
    playerId: string;
    country: {
        name: string;
        code: string;
    };
    attempts: number;
    correct: boolean;
    revealedLetters: number;
}

interface GameState {
    phase: "waiting" | "countdown" | "playing" | "finished";
    round: number;
    turnIndex: number;
    activePlayerId: string | null;
    remainingSeconds: number;
    scores: Record<string, number>;
    playerStates: PlayerRoundState[];
}

interface Room {
    code: string;
    hostId: string;
    players: Player[];
    game: GameState;
}

// Build application
document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
    <main class="container">

        <header class="header">
            <h1>FLAG<span>BATTLE</span></h1>
            <p>THE ULTIMATE FLAG GUESSING DUEL</p>
        </header>

        <section class="connection">
            <span id="connection-indicator" class="indicator"></span>
            <span id="connection-status">Connecting...</span>
        </section>

        <section id="menu" class="panel">
            <h2>Enter the battlefield</h2>
            <p class="description">
                Challenge a friend to a flag guessing duel.
            </p>

            <label for="player-name">Your username</label>
            <input id="player-name" type="text"
                maxlength="20" placeholder="Enter your name...">

            <button id="create-room" class="primary-button">
                Create Room
            </button>

            <div class="separator"><span>OR</span></div>

            <label for="room-code">Room code</label>
            <input id="room-code" type="text"
                maxlength="6" placeholder="Enter 6-character code">

            <button id="join-room" class="secondary-button">
                Join Room
            </button>

            <p id="error-message" class="error"></p>
        </section>

        <section id="room-panel" class="panel" hidden>

            <div class="room-heading">
                <h2>Game Lobby</h2>
                <span id="room-phase" class="game-badge">WAITING</span>
            </div>

            <p class="description">
                Share this code with your opponent.
            </p>

            <div class="room-code-container">
                <span id="display-room-code"></span>
                <button id="copy-code" class="copy-button">
                    Copy
                </button>
            </div>

            <h3>Players</h3>

            <div id="player-list" class="player-list"></div>

            <p id="room-status" class="room-status">
                Waiting for another player...
            </p>

            <button id="start-game" class="primary-button" hidden>
                START GAME
            </button>

            <section id="game-screen" hidden>

                <div class="game-divider"></div>

                <div class="round-info">
                    <span>ROUND</span>
                    <strong id="round-number">1</strong>
                </div>

                <div id="game-message" class="game-message">
                    Get ready!
                </div>

                <div id="game-timer" class="game-timer">
                    30
                </div>

                <p id="turn-description" class="turn-description">
                    Waiting for game...
                </p>

                <div id="guess-panel" class="guess-panel" hidden>

                    <img
                        id="flag-image"
                        alt="Guess the country flag"
                    >

                    <h3>Guess the country!</h3>

                    <div id="country-hint" class="country-hint">
                        _ _ _ _ _
                    </div>

                    <p id="attempts-counter">Attempts: 0 / 5</p>

                    <div class="guess-controls">
                        <input
                            id="guess-input"
                            type="text"
                            placeholder="Enter country name..."
                            autocomplete="off"
                        >

                        <button id="submit-guess" class="primary-button">
                            GUESS
                        </button>
                    </div>

                    <p id="guess-feedback"></p>

                </div>

                <div class="scoreboard" id="scoreboard"></div>

            </section>

            <button id="leave-room" class="secondary-button leave-button">
                Leave Room
            </button>

        </section>

        <footer>
            <p>FLAGBATTLE &copy; 2026</p>
        </footer>

    </main>
`;

// Get HTML elements

const playerNameInput =
    document.querySelector<HTMLInputElement>("#player-name")!;

const roomCodeInput =
    document.querySelector<HTMLInputElement>("#room-code")!;

const errorMessage =
    document.querySelector<HTMLParagraphElement>("#error-message")!;

const menu =
    document.querySelector<HTMLElement>("#menu")!;

const roomPanel =
    document.querySelector<HTMLElement>("#room-panel")!;

const roomCodeDisplay =
    document.querySelector<HTMLElement>("#display-room-code")!;

const playerList =
    document.querySelector<HTMLDivElement>("#player-list")!;

const roomStatus =
    document.querySelector<HTMLElement>("#room-status")!;

const startButton =
    document.querySelector<HTMLButtonElement>("#start-game")!;

const gameScreen =
    document.querySelector<HTMLElement>("#game-screen")!;

const gameMessage =
    document.querySelector<HTMLElement>("#game-message")!;

const gameTimer =
    document.querySelector<HTMLElement>("#game-timer")!;

const roundNumber =
    document.querySelector<HTMLElement>("#round-number")!;

const turnDescription =
    document.querySelector<HTMLElement>("#turn-description")!;

const scoreboard =
    document.querySelector<HTMLElement>("#scoreboard")!;

const roomPhase =
    document.querySelector<HTMLElement>("#room-phase")!;

const connectionStatus =
    document.querySelector<HTMLElement>("#connection-status")!;

const connectionIndicator =
    document.querySelector<HTMLElement>("#connection-indicator")!;

const guessPanel =
    document.querySelector<HTMLElement>("#guess-panel")!;

const guessInput =
    document.querySelector<HTMLInputElement>("#guess-input")!;

const submitGuessButton =
    document.querySelector<HTMLButtonElement>("#submit-guess")!;

const countryHint =
    document.querySelector<HTMLElement>("#country-hint")!;

const attemptsCounter =
    document.querySelector<HTMLElement>("#attempts-counter")!;

const guessFeedback =
    document.querySelector<HTMLElement>("#guess-feedback")!;

const flagImage =
    document.querySelector<HTMLImageElement>("#flag-image")!;

// Current room
let currentRoom: Room | null = null;

// Get username
const getPlayerName = (): string => {
    return playerNameInput.value.trim();
};

// Display errors
const showError = (message: string): void => {
    errorMessage.textContent = message;
};

// Connection status
const updateConnectionStatus = (connected: boolean): void => {
    connectionStatus.textContent = connected
        ? "Connected to server"
        : "Disconnected from server";

    connectionIndicator.classList.toggle("online", connected);
};

// Render players
const renderPlayers = (room: Room): void => {

    playerList.innerHTML = "";

    room.players.forEach((player, index) => {

        const card = document.createElement("div");
        card.className = "player-card";

        const name = document.createElement("span");
        name.textContent = player.name;

        const role = document.createElement("span");
        role.className = "player-role";

        role.textContent = index === 0 ? "HOST" : "PLAYER 2";

        card.append(name, role);

        playerList.appendChild(card);
    });
};

// Render scoreboard
const renderScoreboard = (room: Room): void => {

    scoreboard.innerHTML = "";

    room.players.forEach((player) => {

        const card = document.createElement("div");
        card.className = "score-card";

        const name = document.createElement("strong");
        name.textContent = player.name;

        const score = document.createElement("span");
        score.textContent = String(room.game.scores[player.id] ?? 0);

        card.append(name, score);

        if (player.id === room.game.activePlayerId) {
            card.classList.add("active-player");
        }

        scoreboard.appendChild(card);
    });
};

// Render guess panel and flag
const renderGuessPanel = (room: Room): void => {

    const isMyTurn = room.game.activePlayerId === socket.id;

    const myState = room.game.playerStates.find(
        state => state.playerId === socket.id
    );

    guessPanel.hidden = !isMyTurn || !myState || myState.correct;

    if (!myState) return;

    // Display country flag
    flagImage.src =
        `https://flagcdn.com/w320/${myState.country.code}.png`;

    flagImage.alt = "Guess this country's flag";

    // Display country hint
    const hint = myState.country.name
        .split("")
        .map((letter, index) => {

            if (letter === " ") return " ";

            return index < myState.revealedLetters
                ? letter
                : "_";
        })
        .join(" ");

    countryHint.textContent = hint;

    // Display attempts
    attemptsCounter.textContent =
        `Attempts: ${myState.attempts} / 5`;

    submitGuessButton.disabled = !isMyTurn || myState.correct;
    guessInput.disabled = !isMyTurn || myState.correct;
};

// Render game
const renderGame = (room: Room): void => {

    const game = room.game;

    roundNumber.textContent = String(game.round);
    gameTimer.textContent = String(game.remainingSeconds);

    gameScreen.hidden = game.phase === "waiting";

    if (game.phase === "waiting") {
        gameMessage.textContent = "Waiting for players...";
        return;
    }

    if (game.phase === "countdown") {

        gameMessage.textContent =
            game.remainingSeconds > 0
                ? "GET READY!"
                : "STARTING...";

        gameTimer.textContent = String(game.remainingSeconds);
        turnDescription.textContent =
            "The next round is about to begin.";

    } else {

        const activePlayer = room.players.find(
            player => player.id === game.activePlayerId
        );

        gameMessage.textContent = activePlayer
            ? `${activePlayer.name}'s turn`
            : "Game in progress";

        const isMyTurn = game.activePlayerId === socket.id;

        turnDescription.textContent = isMyTurn
            ? "It's your turn!"
            : "Your opponent is playing.";
    }

    renderScoreboard(room);
    renderGuessPanel(room);
};

// Render entire room
const renderRoom = (room: Room): void => {

    currentRoom = room;

    menu.hidden = true;
    roomPanel.hidden = false;

    roomCodeDisplay.textContent = room.code;

    renderPlayers(room);
    renderGame(room);

    const isHost = socket.id === room.hostId;
    const hasTwoPlayers = room.players.length === 2;
    const isWaiting = room.game.phase === "waiting";

    startButton.hidden = !isHost || !isWaiting;
    startButton.disabled = !hasTwoPlayers;

    roomPhase.textContent = room.game.phase.toUpperCase();

    roomStatus.textContent = hasTwoPlayers
        ? "Both players connected!"
        : "Waiting for another player...";
};

// CREATE ROOM
document.querySelector("#create-room")!
    .addEventListener("click", () => {

        const playerName = getPlayerName();

        if (!playerName) {
            showError("Please enter your username!");
            return;
        }

        if (!socket.connected) {
            showError("Not connected to server!");
            return;
        }

        showError("");
        socket.emit("create-room", playerName);
    });

// JOIN ROOM
document.querySelector("#join-room")!
    .addEventListener("click", () => {

        const playerName = getPlayerName();
        const roomCode = roomCodeInput.value.trim().toUpperCase();

        if (!playerName) {
            showError("Please enter your username!");
            return;
        }

        if (roomCode.length !== 6) {
            showError("Room code must contain 6 characters!");
            return;
        }

        if (!socket.connected) {
            showError("Not connected to server!");
            return;
        }

        showError("");

        socket.emit("join-room", {
            roomCode,
            playerName
        });
    });

// SUBMIT GUESS
const submitGuess = (): void => {

    if (!currentRoom) return;

    if (currentRoom.game.activePlayerId !== socket.id) {
        return;
    }

    const guess = guessInput.value.trim();

    if (!guess) {
        guessFeedback.textContent = "Enter a country name!";
        return;
    }

    socket.emit("submit-guess", guess);

    guessInput.value = "";
};

submitGuessButton.addEventListener("click", submitGuess);

guessInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        submitGuess();
    }
});

// START GAME
startButton.addEventListener("click", () => {

    if (!currentRoom) return;

    socket.emit("start-game", currentRoom.code);
});

// ROOM UPDATED
socket.on("room-updated", (room: Room) => {
    renderRoom(room);
});

// ROOM ERROR
socket.on("room-error", (message: string) => {
    showError(message);
});

// COPY ROOM CODE
document.querySelector("#copy-code")!
    .addEventListener("click", async () => {

        if (!currentRoom) return;

        try {
            await navigator.clipboard.writeText(currentRoom.code);

            document.querySelector("#copy-code")!.textContent = "Copied!";

        } catch {
            showError("Could not copy room code.");
        }
    });

// LEAVE ROOM
document.querySelector("#leave-room")!
    .addEventListener("click", () => {
        window.location.reload();
    });

// CONNECTION EVENTS
socket.on("connect", () => {
    updateConnectionStatus(true);
});

socket.on("disconnect", () => {
    updateConnectionStatus(false);
});

// Initial connection status
updateConnectionStatus(socket.connected);

// GUESS FEEDBACK
socket.on("guess-feedback", (result: {
    correct: boolean;
    message: string;
}) => {

    guessFeedback.textContent = result.message;

    guessFeedback.style.color =
        result.correct ? "#4ade80" : "#f87171";
});
