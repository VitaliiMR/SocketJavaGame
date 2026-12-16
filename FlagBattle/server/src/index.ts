
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";

// Express application
const app = express();
const httpServer = createServer(app);

// CORS configuration
app.use(cors({
    origin: "http://localhost:5173"
}));

// Socket.IO server
const io = new Server(httpServer, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"]
    }
});

// Player type
interface Player {
    id: string;
    name: string;
}

// Room type
interface Room {
    code: string;
    players: Player[];
}

// Store all active rooms
const rooms = new Map<string, Room>();

// Generate random room code
const generateRoomCode = (): string => {
    return Math.random().toString(36)
        .substring(2, 8)
        .toUpperCase();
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

        const room: Room = {
            code: roomCode,
            players: [
                {
                    id: socket.id,
                    name: playerName.trim().slice(0, 20) || "Player 1"
                }
            ]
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

        const player: Player = {
            id: socket.id,
            name: data.playerName.trim().slice(0, 20) || "Player 2"
        };

        room.players.push(player);

        socket.join(roomCode);

        console.log(player.name, "joined room:", roomCode);

        // Update both players
        io.to(roomCode).emit("room-updated", room);
    });

    // PLAYER DISCONNECTS
    socket.on("disconnect", () => {

        console.log("Player disconnected:", socket.id);

        for (const [roomCode, room] of rooms) {

            const playerIndex = room.players.findIndex(
                player => player.id === socket.id
            );

            if (playerIndex !== -1) {

                room.players.splice(playerIndex, 1);

                if (room.players.length === 0) {
                    rooms.delete(roomCode);
                } else {
                    io.to(roomCode).emit("room-updated", room);
                }
            }
        }
    });
});

// Start server
const PORT = 3000;

httpServer.listen(PORT, () => {
    console.log(`FlagBattle server running on port ${PORT}`);
});
