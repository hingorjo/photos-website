# Lumina Designs - Modern AI Gallery

A premium, visually stunning gallery website for AI-generated shirt designs, featuring a robust Node.js backend and an automated admin upload panel.

## 🚀 Quick Start (Local)

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Setup Database:**
   ```bash
   node setup_db.js
   ```

3. **Start Server:**
   ```bash
   npm start
   ```
   Visit `http://localhost:3000`.

4. **Admin Login:**
   - URL: `http://localhost:3000/login.html`
   - Default: `admin` / `admin123`

---

## 🌐 Deployment Guide

### 1. Requirements
- Node.js (v16+)
- NPM
- A VPS (DigitalOcean, Linode) or PaaS (Render, Railway)

### 2. Hosting Recommendations
- **Recommended:** **Railway.app** or **Render.com** (Easily handles Node.js + Persistent Disk for SQLite).
- **Advanced:** **Ubuntu VPS** with PM2 and Nginx.

### 3. Step-by-Step Deployment (VPS/Ubuntu)
1. **Clone project** to your server.
2. **Install PM2**: `npm install -g pm2`
3. **Run Setup**: `node setup_db.js`
4. **Start with PM2**: `pm2 start server.js --name lumina-designs`
5. **Nginx Config**: Use a reverse proxy to forward port 80/443 to port 3000.
   ```nginx
   location / {
       proxy_pass http://localhost:3000;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection 'upgrade';
       proxy_set_header Host $host;
       proxy_cache_bypass $http_upgrade;
   }
   ```

### 4. Changing Admin Password
You can change the password in `setup_db.js` or directly in the SQLite database using any SQLite browser.

---

## 🔒 Security Features
- **JWT Authentication**: Secured admin panel.
- **Bcrypt Hashing**: Passwords stored safely.
- **Multer Validation**: Only allows image uploads.
- **SQL Injection Prevention**: Uses `better-sqlite3` prepared statements.

## 🛠 Troubleshooting
- **Upload Fails?** Check folder permissions: `chmod -R 777 uploads/`
- **Port Busy?** Change `PORT` in `.env`.
- **Images missing?** Ensure `uploads/` is at the root level.
