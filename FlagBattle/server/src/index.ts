
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";

import type { Player, Room } from "./game/GameTypes.js";

const app = express();
const httpServer = createServer(app);

app.use(cors({
    origin: "http://localhost:5173"
}));

const io = new Server(httpServer, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"]
    }
});

// Store active rooms and their timers
const rooms = new Map<string, Room>();

const roomTimers = new Map<
    string,
    ReturnType<typeof setInterval>
>();

// Generate unique room codes
const generateRoomCode = (): string => {
    return Math.random().toString(36)
        .substring(2, 8)
        .toUpperCase();
};

// Send current room state to both players
const updateRoom = (room: Room): void => {
    io.to(room.code).emit("room-updated", room);
};

// Start the round countdown
const startCountdown = (room: Room): void => {
    room.game.phase = "countdown";
    room.game.remainingSeconds = 5;
    room.game.activePlayerId = null;

    updateRoom(room);
};

// Advance to the next turn or round
const advanceGame = (room: Room): void => {

    if (room.game.turnIndex === 0) {

        // Player 2 gets their turn
        room.game.turnIndex = 1;
        room.game.activePlayerId = room.players[1].id;
        room.game.remainingSeconds = 30;

    } else {

        // Both players have completed their turns
        room.game.round++;
        room.game.turnIndex = 0;

        startCountdown(room);
        return;
    }

    room.game.phase = "playing";
    updateRoom(room);
};

// Start the synchronized game timer
const startGameTimer = (room: Room): void => {

    const existingTimer = roomTimers.get(room.code);

    if (existingTimer) {
        clearInterval(existingTimer);
    }

    const timer = setInterval(() => {

        const currentRoom = rooms.get(room.code);

        if (!currentRoom) {
            clearInterval(timer);
            roomTimers.delete(room.code);
            return;
        }

        currentRoom.game.remainingSeconds--;

        if (currentRoom.game.remainingSeconds <= 0) {

            if (currentRoom.game.phase === "countdown") {

                // Countdown finished: Player 1 starts
                currentRoom.game.phase = "playing";
                currentRoom.game.turnIndex = 0;
                currentRoom.game.activePlayerId =
                    currentRoom.players[0].id;

                currentRoom.game.remainingSeconds = 30;

            } else if (currentRoom.game.phase === "playing") {

                advanceGame(currentRoom);
            }
        }

        updateRoom(currentRoom);

    }, 1000);

    roomTimers.set(room.code, timer);
};

// HTTP test route
app.get("/", (_req, res) => {
    res.send("FlagBattle server is running!");
});

// Socket connections
io.on("connection", (socket) => {

    console.log("Player connected:", socket.id);

    // CREATE ROOM
    socket.on("create-room", (playerName: string) => {

        let roomCode = generateRoomCode();

        while (rooms.has(roomCode)) {
            roomCode = generateRoomCode();
        }

        const player: Player = {
            id: socket.id,
            name: playerName.trim().slice(0, 20) || "Player 1"
        };

        const room: Room = {
            code: roomCode,
            hostId: socket.id,
            players: [player],
            game: {
                phase: "waiting",
                round: 1,
                turnIndex: 0,
                activePlayerId: null,
                remainingSeconds: 0
            }
        };

        rooms.set(roomCode, room);
        socket.join(roomCode);

        console.log("Room created:", roomCode);

        socket.emit("room-updated", room);
    });

    // JOIN ROOM
    socket.on("join-room", (data: {
        roomCode: string;
        playerName: string;
    }) => {

        const roomCode = data.roomCode.trim().toUpperCase();
        const room = rooms.get(roomCode);

        if (!room) {
            socket.emit("room-error", "Room does not exist!");
            return;
        }

        if (room.players.length >= 2) {
            socket.emit("room-error", "Room is already full!");
            return;
        }

        if (room.game.phase !== "waiting") {
            socket.emit("room-error", "Game has already started!");
            return;
        }

        const player: Player = {
            id: socket.id,
            name: data.playerName.trim().slice(0, 20) || "Player 2"
        };

        room.players.push(player);
        socket.join(roomCode);

        console.log(player.name, "joined room:", roomCode);

        updateRoom(room);
    });

    // START GAME
    socket.on("start-game", (roomCode: string) => {

        const room = rooms.get(roomCode);

        if (!room) {
            socket.emit("room-error", "Room does not exist!");
            return;
        }

        if (socket.id !== room.hostId) {
            socket.emit("room-error", "Only the host can start the game!");
            return;
        }

        if (room.players.length !== 2) {
            socket.emit("room-error", "You need two players to start!");
            return;
        }

        if (room.game.phase !== "waiting") {
            return;
        }

        room.game.round = 1;
        room.game.turnIndex = 0;

        startCountdown(room);
        startGameTimer(room);

        console.log("Game started:", roomCode);
    });

    // DISCONNECT
    socket.on("disconnect", () => {

        console.log("Player disconnected:", socket.id);

        for (const [roomCode, room] of rooms) {

            const playerIndex = room.players.findIndex(
                player => player.id === socket.id
            );

            if (playerIndex === -1) continue;

            room.players.splice(playerIndex, 1);

            const timer = roomTimers.get(roomCode);

            if (timer) {
                clearInterval(timer);
                roomTimers.delete(roomCode);
            }

            if (room.players.length === 0) {

                rooms.delete(roomCode);

            } else {

                room.hostId = room.players[0].id;

                room.game.phase = "waiting";
                room.game.round = 1;
                room.game.turnIndex = 0;
                room.game.activePlayerId = null;
                room.game.remainingSeconds = 0;

                updateRoom(room);
            }
        }
    });
});

const PORT = 3000;

httpServer.listen(PORT, () => {
    console.log(`FlagBattle server running on port ${PORT}`);
});
