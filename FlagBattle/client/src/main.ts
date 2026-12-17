
import "./style.scss";
import { socket } from "./socket";

interface Player {
    id: string;
    name: string;
}

interface Room {
    code: string;
    players: Player[];
}

// Main application interface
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
            <input
                id="player-name"
                type="text"
                maxlength="20"
                placeholder="Enter your name..."
                autocomplete="off"
            />

            <button id="create-room" class="primary-button">
                Create Room
            </button>

            <div class="separator">
                <span>OR</span>
            </div>

            <label for="room-code">Room code</label>
            <input
                id="room-code"
                type="text"
                maxlength="6"
                placeholder="Enter 6-character code"
                autocomplete="off"
            />

            <button id="join-room" class="secondary-button">
                Join Room
            </button>

            <p id="error-message" class="error"></p>
        </section>

        <section id="room-panel" class="panel" hidden>
            <h2>Waiting Room</h2>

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

            <button id="leave-room" class="secondary-button">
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

const createButton =
    document.querySelector<HTMLButtonElement>("#create-room")!;

const joinButton =
    document.querySelector<HTMLButtonElement>("#join-room")!;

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
    document.querySelector<HTMLParagraphElement>("#room-status")!;

const connectionStatus =
    document.querySelector<HTMLElement>("#connection-status")!;

const connectionIndicator =
    document.querySelector<HTMLElement>("#connection-indicator")!;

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

// Update connection status
const updateConnectionStatus = (connected: boolean): void => {
    connectionStatus.textContent = connected
        ? "Connected to server"
        : "Disconnected from server";

    connectionIndicator.classList.toggle("online", connected);
};

// Render room information
const renderRoom = (room: Room): void => {
    currentRoom = room;

    menu.hidden = true;
    roomPanel.hidden = false;

    roomCodeDisplay.textContent = room.code;

    // Clear previous player list
    playerList.innerHTML = "";

    room.players.forEach((player, index) => {
        const playerCard = document.createElement("div");

        playerCard.className = "player-card";

        const playerName = document.createElement("span");
        playerName.textContent = player.name;

        const playerRole = document.createElement("span");
        playerRole.className = "player-role";
        playerRole.textContent = index === 0 ? "HOST" : "PLAYER 2";

        playerCard.append(playerName, playerRole);
        playerList.appendChild(playerCard);
    });

    roomStatus.textContent = room.players.length === 2
        ? "Both players connected! Ready for battle."
        : "Waiting for another player...";
};

// CREATE ROOM
createButton.addEventListener("click", () => {
    const playerName = getPlayerName();

    if (!playerName) {
        showError("Please enter your username!");
        return;
    }

    if (!socket.connected) {
        showError("Not connected to the server!");
        return;
    }

    showError("");

    socket.emit("create-room", playerName);
});

// JOIN ROOM
joinButton.addEventListener("click", () => {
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
        showError("Not connected to the server!");
        return;
    }

    showError("");

    socket.emit("join-room", {
        roomCode,
        playerName
    });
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
document.querySelector<HTMLButtonElement>("#copy-code")!
    .addEventListener("click", async () => {
        if (!currentRoom) return;

        try {
            await navigator.clipboard.writeText(currentRoom.code);
            document.querySelector("#copy-code")!.textContent = "Copied!";
        } catch {
            showError("Could not copy room code. Copy it manually.");
        }
    });

// LEAVE ROOM
document.querySelector<HTMLButtonElement>("#leave-room")!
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
