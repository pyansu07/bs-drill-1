const express = require("express");
const path = require("path");
const app = express();
app.use(express.json());

let nextId = 1;
const queue = [];

async function deliver(event) {
  try {
    const r = await fetch(event.targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": String(event.id),
      },
      body: JSON.stringify(event.payload),
      signal: AbortSignal.timeout(2000),
    });
    return r.ok;
  } catch (e) {
    return false;
  }
}
setInterval(async () => {
  const event = queue.find(e => e.status === "pending" && e.nextAttemptAt <= Date.now());
  if (!event) return;

  const ok = await deliver(event);

  if (ok) {
    event.status = "delivered";
    } else {
        event.attempts++;
        if (event.attempts >= 5) {
        event.status = "dead";
        } else {
        const delay = 1000 * 2 ** (event.attempts - 1);   // 1s, 2s, 4s, 8s
        const jitter = Math.random() * 1000;              // 0 to 1s random
        event.nextAttemptAt = Date.now() + delay + jitter;
        }
    }
}, 1000);
app.post("/events", (req, res) => {
  const { targetUrl, payload } = req.body;
  if (!targetUrl) return res.status(400).json({ error: "targetUrl required" });

  const event = { id: nextId++, targetUrl, payload, attempts: 0, status: "pending", nextAttemptAt: 0 };
  queue.push(event);
  res.status(202).json({ id: event.id });
});

app.get("/events", (req, res) => res.json(queue));

const seen = new Set();
app.post("/demo-customer", (req, res) => {
  const key = req.get("Idempotency-Key");
  if (req.body.fail) return res.sendStatus(500);
  if (req.body.slow) {
    const first = !seen.has(key);
    seen.add(key);
    return setTimeout(() => res.sendStatus(200), first ? 3000 : 0);
  }
  if (Math.random() < 0.6) return res.sendStatus(500);
  seen.add(key);
  res.sendStatus(200);
});

app.get("/", (req, res) => res.sendFile(path.join(__dirname, "public", "dashboard.html")));
app.use(express.static("public"));
app.get("/health", (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Webhook service on ${PORT}`));