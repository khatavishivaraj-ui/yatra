const { DatabaseSync } = require("node:sqlite");
const path = require("node:path");
const db = new DatabaseSync(path.join(__dirname, "yatra.db"));
db.exec(`CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  details TEXT NOT NULL,
  lat REAL,
  lon REAL,
  created TEXT DEFAULT CURRENT_TIMESTAMP
)`);
module.exports = db;