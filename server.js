require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');

const app = express();
const db = new Database('database.sqlite');
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || 'super-secret-lumina-key';

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Multer Config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp|gif/;
        const ext = allowed.test(path.extname(file.originalname).toLowerCase());
        const mime = allowed.test(file.mimetype);
        if (ext && mime) return cb(null, true);
        cb(new Error('Only images are allowed!'));
    }
});

// Auth Middleware
const authenticate = (req, res, next) => {
    const token = req.cookies.admin_token;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const verified = jwt.verify(token, SECRET);
        req.user = verified;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

// --- API ROUTES ---

// Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
    if (admin && bcrypt.compareSync(password, admin.password)) {
        const token = jwt.sign({ id: admin.id, username: admin.username }, SECRET, { expiresIn: '1d' });
        res.cookie('admin_token', token, { httpOnly: true, maxAge: 86400000 });
        return res.json({ success: true });
    }
    res.status(401).json({ error: 'Invalid credentials' });
});

app.post('/api/logout', (req, res) => {
    res.clearCookie('admin_token');
    res.json({ success: true });
});

app.get('/api/check-auth', (req, res) => {
    const token = req.cookies.admin_token;
    if (!token) return res.json({ authenticated: false });
    try {
        jwt.verify(token, SECRET);
        res.json({ authenticated: true });
    } catch (e) {
        res.json({ authenticated: false });
    }
});

// Designs
app.get('/api/designs', (req, res) => {
    const designs = db.prepare('SELECT * FROM designs ORDER BY created_at DESC').all();
    res.json(designs);
});

app.post('/api/upload', authenticate, upload.array('files'), (req, res) => {
    const { category, tags, titles } = req.body;
    const stmt = db.prepare('INSERT INTO designs (title, category, filename, tags) VALUES (?, ?, ?, ?)');

    // Normalize titles to array
    const titleList = Array.isArray(titles) ? titles : [titles];

    const results = req.files.map((file, index) => {
        const title = titleList[index] || file.originalname.split('.')[0].replace(/[-_]/g, ' ');
        const info = stmt.run(title, category || 'General', file.filename, tags || '');
        return { id: info.lastInsertRowid, title, filename: file.filename };
    });

    res.json({ success: true, uploaded: results });
});

app.delete('/api/designs/:id', authenticate, (req, res) => {
    const design = db.prepare('SELECT filename FROM designs WHERE id = ?').get(req.params.id);
    if (!design) return res.status(404).json({ error: 'Not found' });

    // Delete file
    const filePath = path.join(__dirname, 'uploads', design.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    db.prepare('DELETE FROM designs WHERE id = ?').run(req.params.id);
    res.json({ success: true });
});

// Download + Track
app.get('/api/download/:id', (req, res) => {
    const design = db.prepare('SELECT * FROM designs WHERE id = ?').get(req.params.id);
    if (!design) return res.status(404).send('Design not found');

    db.prepare('UPDATE designs SET download_count = download_count + 1 WHERE id = ?').run(req.params.id);

    const filePath = path.join(__dirname, 'uploads', design.filename);
    res.download(filePath, `${design.title}${path.extname(design.filename)}`);
});

// Stats
app.get('/api/stats', (req, res) => {
    const totalDesigns = db.prepare('SELECT COUNT(*) as count FROM designs').get().count;
    const totalDownloads = db.prepare('SELECT SUM(download_count) as count FROM designs').get().count || 0;
    res.json({ totalDesigns, totalDownloads });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
