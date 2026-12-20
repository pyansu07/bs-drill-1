const express = require("express");
const fs = require("fs");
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

const votes = { a: 0, b: 0 };

io.on("connection", (socket) => {
  socket.emit("votes", votes);                 // new tab gets current state
  socket.on("vote", (option) => {
    if (Object.hasOwn(votes, option)) votes[option]++;
    io.emit("votes", votes);                   // everyone gets the update
  });
});

const LOG = "app.log";
if (!fs.existsSync(LOG)) fs.writeFileSync(LOG, "");
let offset = fs.statSync(LOG).size;

// Read only complete lines appended since `from`; a partial last line waits for its newline. If the file was truncated, restart from 0.
function readNew(file, from) {
  const size = fs.statSync(file).size;
  if (size < from) from = 0;
  if (size === from) return { text: "", offset: size };
  const fd = fs.openSync(file, "r");
  try {
    const buf = Buffer.alloc(size - from);
    fs.readSync(fd, buf, 0, buf.length, from);
    const nl = buf.lastIndexOf(10);                  // 10 = byte code of "\n"
    if (nl === -1) return { text: "", offset: from };  // no complete line yet, wait
    return { text: buf.subarray(0, nl + 1).toString(), offset: from + nl + 1 };
  } finally {
    fs.closeSync(fd);
  }
}

fs.watch(LOG, () => {
  const r = readNew(LOG, offset);
  offset = r.offset;
  if (r.text) io.emit("log", r.text);
});

io.on("connection", (socket) => {
  const lines = fs.readFileSync(LOG, "utf8").trim().split("\n").filter(Boolean);
  socket.emit("history", lines.slice(-10));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Running on ${PORT}`));