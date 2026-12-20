const express = require("express");
const port = process.argv[2];
const app = express();
app.get("/health", (req, res) => res.send("ok"));
app.get("/", (req, res) => res.send(`Hello from backend ${port}`));
app.get("/slow", (req, res) => setTimeout(() => res.send("late"), 5000));
app.listen(port);