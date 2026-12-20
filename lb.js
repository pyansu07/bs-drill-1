const express = require("express");
const app = express();

const backends = [
  { url: "http://localhost:4001", healthy: true },
  { url: "http://localhost:4002", healthy: true },
  { url: "http://localhost:4003", healthy: true },
];
let i = 0;

function pickBackend() {
  for (let tries = 0; tries < backends.length; tries++) {
    const b = backends[i];
    i = (i + 1) % backends.length;
    if (b.healthy) return b;
  }
  return null;
}

async function checkHealth() {
  for (const b of backends) {
    try {
      const r = await fetch(b.url + "/health", { signal: AbortSignal.timeout(1000) });
      b.healthy = r.ok;
    } catch {
      b.healthy = false;
    }
  }
}
checkHealth();
setInterval(checkHealth, 3000);

app.get("/lb-status", (req, res) => res.json(backends));

app.use(async (req, res) => {
  let lastErr = null;
  for (let attempt = 0; attempt < backends.length; attempt++) {
    const b = pickBackend();
    if (!b) break;
    try {
      const r = await fetch(b.url + req.originalUrl, { signal: AbortSignal.timeout(2000) });
      return res.status(r.status).send(await r.text());
    } catch (e) {
      b.healthy = false;   // mark down right now
      lastErr = e;         // then loop retries on the next one
    }
  }
  if (!lastErr) return res.status(503).send("No healthy backend");
  if (lastErr.name === "TimeoutError") return res.status(504).send("Gateway timeout");
  res.status(502).send("Bad gateway");
});

app.listen(3000, () => console.log("LB on 3000"));