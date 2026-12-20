const express = require("express");
const app = express();
app.use(express.json());
const seen = new Set();

app.post("/hook", (req, res) => {
  const key = req.get("Idempotency-Key");
  if (req.body.slow) {
    const first = !seen.has(key);
    seen.add(key);
    console.log(first ? "PROCESSED (slow reply)" : "DUPLICATE ignored", key);
    return setTimeout(() => res.sendStatus(200), first ? 3000 : 0);
  }
  if (Math.random() < 0.6) { console.log("FAIL", key); return res.sendStatus(500); }
  if (seen.has(key)) { console.log("DUPLICATE ignored", key); return res.sendStatus(200); }
  seen.add(key);
  console.log("PROCESSED", key, req.body);
  res.sendStatus(200);
});

app.listen(5000);