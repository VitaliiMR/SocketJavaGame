import './style.css';
import { socket } from './socket';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
    <main>
        <h1>FlagBattle</h1>
        <p>Multiplayer connection test</p>
        <p id="status">Connecting to server...</p>
    </main>
`;

socket.on("connect", () => {
    const status = document.querySelector("#status");

    if (status) {
        status.textContent = "Connected to FlagBattle!";
    }
});

socket.on("disconnect", () => {
    const status = document.querySelector("#status");

    if (status) {
        status.textContent = "Disconnected from server.";
    }
});
