const votes = { a: 0, b: 0 };

io.on("connection", (socket) => {
  socket.emit("votes", votes);                 // new tab gets current state
  socket.on("vote", (option) => {
    if (option in votes) votes[option]++;
    io.emit("votes", votes);                   // everyone gets the update
  });
});