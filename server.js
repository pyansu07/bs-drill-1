const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static("public"));

app.get("/health", (req, res) => res.json({ ok: true, uptime: process.uptime() }));

io.on("connection", (socket) => {
  io.emit("clients", io.engine.clientsCount);

  socket.on("disconnect", () => {
    io.emit("clients", io.engine.clientsCount);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Running on ${PORT}`));