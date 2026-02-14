const Database = require('better-sqlite3');
const db = new Database('database.sqlite');

db.exec(`
  CREATE TABLE IF NOT EXISTS designs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    filename TEXT NOT NULL,
    tags TEXT,
    download_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  );
`);

console.log('Database initialized.');

// Seed admin if not exists (default password: admin)
const bcrypt = require('bcryptjs');
const password = bcrypt.hashSync('admin123', 10);
const stmt = db.prepare('INSERT OR IGNORE INTO admins (username, password) VALUES (?, ?)');
stmt.run('admin', password);

console.log('Admin user seeded (admin / admin123).');
db.close();
