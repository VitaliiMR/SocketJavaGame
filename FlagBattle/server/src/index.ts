
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";

// Create Express application
const app = express();

// Create HTTP server
const httpServer = createServer(app);

// Configure CORS
app.use(cors({
    origin: "http://localhost:5173"
}));

// Create Socket.IO server
const io = new Server(httpServer, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"]
    }
});

// Test HTTP route
app.get("/", (_req, res) => {
    res.send("FlagBattle server is running!");
});

// Handle player connections
io.on("connection", (socket) => {
    console.log("Player connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("Player disconnected:", socket.id);
    });
});

// Start server
const PORT = 3000;

httpServer.listen(PORT, () => {
    console.log(`FlagBattle server running on port ${PORT}`);
});
