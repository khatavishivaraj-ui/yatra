const express = require("express");
const fs = require("node:fs");
const path = require("node:path");
const db = require("./db");

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;
const TYPES = ["Bad road", "Closed bridge", "Shop has shut", "New shop"];
app.use(express.json({ limit: "5kb" }));

// Allow at most 10 new posts per minute from one address
const hits = new Map();
setInterval(() => hits.clear(), 60000).unref();
function limit(req, res, next) {
    const n = (hits.get(req.ip) || 0) + 1;
    hits.set(req.ip, n);
    if (n > 10) return res.status(429).json({ error: "Too many posts. Wait a minute." });
    next();
}

app.get("/api/posts", (req, res) => {
    res.json(db.prepare("SELECT * FROM posts ORDER BY id DESC LIMIT 50").all());
});

app.post("/api/posts", limit, (req, res) => {
    const { type, details, lat, lon } = req.body || {};
    const text = typeof details === "string" ? details.trim() : "";
    if (!TYPES.includes(type) || text.length < 3 || text.length > 300)
        return res.status(400).json({ error: "Choose a type and write 3 to 300 letters." });
    const ok = (v, max) => (typeof v === "number" && Math.abs(v) <= max ? v : null);
    const r = db.prepare("INSERT INTO posts (type, details, lat, lon) VALUES (?, ?, ?, ?)")
        .run(type, text, ok(lat, 90), ok(lon, 180));
    res.status(201).json({ id: Number(r.lastInsertRowid) });
});

// Only the owner can delete wrong or bad posts
app.delete("/api/posts/:id", (req, res) => {
    const key = process.env.ADMIN_KEY;
    if (!key || req.get("x-admin-key") !== key) return res.status(403).json({ error: "Not allowed" });
    db.prepare("DELETE FROM posts WHERE id = ?").run(Number(req.params.id));
    res.json({ ok: true });
});

// Serve the website from the folder next to "backend"
const site = ["yatra-website", "frontend"]
    .map((f) => path.join(__dirname, "..", f))
    .find((f) => fs.existsSync(path.join(f, "index.html")));
if (site) app.use(express.static(site));
else console.log("Website folder not found next to backend.");

app.listen(PORT, () => console.log(`Yatra is running at http://localhost:${PORT}`));