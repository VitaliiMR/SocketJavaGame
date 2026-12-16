
import { io } from "socket.io-client";

// Connect to our backend server
export const socket = io("http://localhost:3000", {
    autoConnect: true
});

// When connected
socket.on("connect", () => {
    console.log("Connected to FlagBattle server!");
    console.log("Socket ID:", socket.id);
});

// When disconnected
socket.on("disconnect", () => {
    console.log("Disconnected from FlagBattle server.");
});
