# Gridlines Agent - Complete Deployment Guide

Complete step-by-step instructions to download this project from Replit and deploy it on your own server.

---

## Table of Contents

1. [Download Code From Replit](#1-download-code-from-replit)
2. [Project Folder Structure](#2-project-folder-structure)
3. [Required Software](#3-required-software)
4. [Database Setup](#4-database-setup)
5. [Environment Variables](#5-environment-variables-setup)
6. [Install Dependencies](#6-install-dependencies)
7. [Database Migration](#7-database-migration)
8. [Build the Frontend](#8-build-the-frontend)
9. [Running the Application](#9-running-the-application)
10. [Deploying on Your Server](#10-deploying-on-your-server)
11. [Running as Background Service](#11-running-as-background-service)
12. [Nginx Reverse Proxy](#12-nginx-reverse-proxy-recommended)
13. [SSL Certificate](#13-ssl-certificate-https)
14. [Final Verification](#14-final-verification)
15. [Common Issues & Fixes](#15-common-issues--fixes)

---

## 1. Download Code From Replit

### Option A: Download as ZIP (Recommended)
1. In Replit, click the **three-dot menu (⋮)** in the Files panel
2. Select **"Download as zip"**
3. Extract the ZIP file to your local machine

### Option B: Clone Using Git
If your Repl is connected to a Git repository:
```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME
```

---

## 2. Project Folder Structure

```
gridlines-agent/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── ui/         # shadcn/ui components
│   │   │   ├── app-sidebar.tsx
│   │   │   ├── chat-area.tsx
│   │   │   ├── right-panel.tsx
│   │   │   └── theme-provider.tsx
│   │   ├── pages/          # Page components
│   │   │   ├── chat.tsx    # Main chat interface
│   │   │   ├── login.tsx   # Authentication page
│   │   │   └── not-found.tsx
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Utilities
│   │   ├── App.tsx         # Main app component
│   │   ├── main.tsx        # Entry point
│   │   └── index.css       # Global styles
│   ├── public/
│   │   └── favicon.png
│   └── index.html
├── server/                 # Backend Express application
│   ├── app.ts              # Express app setup
│   ├── routes.ts           # API routes (auth, conversations, messages)
│   ├── storage.ts          # Database operations layer
│   ├── types.ts            # TypeScript type extensions
│   ├── index-dev.ts        # Development server with Vite HMR
│   └── index-prod.ts       # Production server (serves static files)
├── shared/                 # Shared code between frontend/backend
│   └── schema.ts           # Drizzle database schema & Zod validation
├── db/                     # Database configuration
│   └── index.ts            # Drizzle ORM connection setup
├── package.json            # Dependencies and scripts
├── drizzle.config.ts       # Database migration config
├── vite.config.ts          # Frontend build config
├── tailwind.config.ts      # Tailwind CSS config
├── tsconfig.json           # TypeScript config
├── postcss.config.js       # PostCSS config
└── components.json         # shadcn/ui config
```

---

## 3. Required Software

Install these on your server before proceeding:

### Node.js (v20 or later) - Required

```bash
# Using nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20

# Verify installation
node --version    # Should show v20.x.x
npm --version     # Should show 10.x.x
```

**Alternative: Using NodeSource:**
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify
node --version
npm --version
```

### PostgreSQL (v14 or later) - Required

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# CentOS/RHEL
sudo yum install postgresql-server postgresql-contrib
sudo postgresql-setup --initdb

# Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Verify
psql --version
```

---

## 4. Database Setup

### Create Database and User

```bash
# Switch to postgres user
sudo -u postgres psql
```

In the PostgreSQL prompt, run:
```sql
-- Create a new user
CREATE USER gridlines_user WITH PASSWORD 'your_secure_password_here';

-- Create the database
CREATE DATABASE gridlines_db OWNER gridlines_user;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE gridlines_db TO gridlines_user;

-- Exit psql
\q
```

### Update PostgreSQL Authentication (if needed)

Edit the pg_hba.conf file:
```bash
# Find the file location
sudo -u postgres psql -c "SHOW hba_file;"

# Edit it (path may vary)
sudo nano /etc/postgresql/14/main/pg_hba.conf
```

Add this line before other entries:
```
host    gridlines_db    gridlines_user    127.0.0.1/32    md5
host    gridlines_db    gridlines_user    ::1/128         md5
```

Restart PostgreSQL:
```bash
sudo systemctl restart postgresql
```

### Test Database Connection
```bash
psql -h localhost -U gridlines_user -d gridlines_db
# Enter password when prompted
# Type \q to exit
```

---

## 5. Environment Variables Setup

Create a `.env` file in your project root directory:

```bash
nano .env
```

Add these variables:
```env
# ============================================
# DATABASE CONFIGURATION
# ============================================
DATABASE_URL=postgresql://gridlines_user:your_secure_password@localhost:5432/gridlines_db

# ============================================
# SESSION CONFIGURATION
# ============================================
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
SESSION_SECRET=your-random-secret-string-at-least-32-characters-long

# ============================================
# AZURE OPENAI CONFIGURATION
# ============================================
AZURE_OPENAI_API_KEY=your-azure-openai-api-key
AZURE_OPENAI_ENDPOINT=https://model-copilot-eastus2.openai.azure.com/openai/v1
AZURE_OPENAI_DEPLOYMENT_NAME=o3-mini

# ============================================
# SERVER CONFIGURATION
# ============================================
PORT=5000
NODE_ENV=production
```

### Generate a Secure Session Secret
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Copy the output and use it as your SESSION_SECRET.

---

## 6. Install Dependencies

Navigate to your project directory and install all packages:

```bash
cd gridlines-agent
npm install
```

This installs both production and development dependencies.

---

## 7. Database Migration

### Important: Modify Database Driver for Standard PostgreSQL

The original project uses Neon's serverless driver. For a standard PostgreSQL installation, you need to modify the database connection.

**Replace the contents of `db/index.ts` with:**

```typescript
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });
```

### Run the Migration

Push the schema to your database:
```bash
npm run db:push
```

This automatically creates all required tables:
- `users` - User accounts
- `conversations` - Chat conversations
- `messages` - Chat messages
- `session` - Session storage (created automatically by connect-pg-simple)

---

## 8. Build the Frontend

Build the production-ready frontend and backend:

```bash
npm run build
```

This creates:
- `dist/public/` - Compiled frontend static files (HTML, CSS, JS)
- `dist/index.js` - Compiled backend server bundle

---

## 9. Running the Application

### Development Mode (for testing locally)
```bash
npm run dev
```
- Runs on `http://localhost:5000`
- Hot module replacement enabled
- Shows detailed error messages

### Production Mode
```bash
npm run start
```
- Runs on port specified in `.env` (default: 5000)
- Serves static frontend files
- Optimized for performance

---

## 10. Deploying on Your Server

### Step 1: Upload Code to Server

**Option A - Using SCP (from your local machine):**
```bash
# Create the directory on server first
ssh user@your-server "mkdir -p /var/www/gridlines-agent"

# Upload the project (excluding node_modules)
scp -r ./* user@your-server:/var/www/gridlines-agent/

# Or create a tarball first for faster transfer
tar -czvf gridlines-agent.tar.gz --exclude='node_modules' --exclude='.git' .
scp gridlines-agent.tar.gz user@your-server:/var/www/
ssh user@your-server "cd /var/www && tar -xzvf gridlines-agent.tar.gz -C gridlines-agent"
```

**Option B - Using Git (on your server):**
```bash
cd /var/www
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git gridlines-agent
```

**Option C - Using rsync (recommended for updates):**
```bash
rsync -avz --exclude='node_modules' --exclude='.git' ./ user@your-server:/var/www/gridlines-agent/
```

### Step 2: Set Up on Server

SSH into your server:
```bash
ssh user@your-server
cd /var/www/gridlines-agent
```

Install dependencies:
```bash
npm install
```

Create environment file:
```bash
nano .env
# Add all environment variables from step 5
```

Modify database driver (see step 7):
```bash
nano db/index.ts
# Replace contents as shown in step 7
```

Build the application:
```bash
npm run build
```

Run database migration:
```bash
npm run db:push
```

### Step 3: Set Proper Permissions
```bash
sudo chown -R www-data:www-data /var/www/gridlines-agent
sudo chmod -R 755 /var/www/gridlines-agent
```

---

## 11. Running as Background Service

### Option A: Using PM2 (Recommended)

PM2 is a process manager that keeps your app running and auto-restarts on crashes.

**Install PM2 globally:**
```bash
sudo npm install -g pm2
```

**Start the application:**
```bash
cd /var/www/gridlines-agent
pm2 start dist/index.js --name "gridlines-agent"
```

**Configure PM2 ecosystem (optional but recommended):**

Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [{
    name: 'gridlines-agent',
    script: 'dist/index.js',
    cwd: '/var/www/gridlines-agent',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    }
  }]
};
```

Then start with:
```bash
pm2 start ecosystem.config.js
```

**PM2 Useful Commands:**
```bash
pm2 status                    # Check status of all processes
pm2 logs gridlines-agent      # View logs (real-time)
pm2 logs gridlines-agent --lines 100  # View last 100 log lines
pm2 restart gridlines-agent   # Restart the app
pm2 stop gridlines-agent      # Stop the app
pm2 delete gridlines-agent    # Remove from PM2
pm2 monit                     # Monitor CPU/Memory usage
pm2 save                      # Save current process list
pm2 startup                   # Generate startup script (run once)
```

**Enable auto-start on server reboot:**
```bash
pm2 startup
# Follow the instructions it outputs
pm2 save
```

### Option B: Using systemd

**Create a service file:**
```bash
sudo nano /etc/systemd/system/gridlines-agent.service
```

**Add this content:**
```ini
[Unit]
Description=Gridlines Agent Application
After=network.target postgresql.service
Wants=postgresql.service

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/var/www/gridlines-agent
ExecStart=/usr/bin/node dist/index.js
Restart=on-failure
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=gridlines-agent
Environment=NODE_ENV=production
EnvironmentFile=/var/www/gridlines-agent/.env

[Install]
WantedBy=multi-user.target
```

**Enable and start the service:**
```bash
# Reload systemd
sudo systemctl daemon-reload

# Enable auto-start on boot
sudo systemctl enable gridlines-agent

# Start the service
sudo systemctl start gridlines-agent

# Check status
sudo systemctl status gridlines-agent
```

**systemd Useful Commands:**
```bash
sudo systemctl start gridlines-agent    # Start
sudo systemctl stop gridlines-agent     # Stop
sudo systemctl restart gridlines-agent  # Restart
sudo systemctl status gridlines-agent   # Status
sudo journalctl -u gridlines-agent -f   # View logs (real-time)
sudo journalctl -u gridlines-agent --since "1 hour ago"  # Recent logs
```

---

## 12. Nginx Reverse Proxy (Recommended)

Using Nginx as a reverse proxy provides better security, SSL handling, and performance.

### Install Nginx
```bash
sudo apt install nginx
```

### Create Nginx Configuration
```bash
sudo nano /etc/nginx/sites-available/gridlines-agent
```

**Add this configuration:**
```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 86400;
    }
}
```

**For IP-only access (no domain):**
```nginx
server {
    listen 80 default_server;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Enable the Site
```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/gridlines-agent /etc/nginx/sites-enabled/

# Remove default site (optional)
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

---

## 13. SSL Certificate (HTTPS)

### Using Let's Encrypt (Free)

**Install Certbot:**
```bash
sudo apt install certbot python3-certbot-nginx
```

**Obtain certificate:**
```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

Follow the prompts. Certbot will:
- Verify domain ownership
- Install the certificate
- Configure Nginx automatically
- Set up auto-renewal

**Test auto-renewal:**
```bash
sudo certbot renew --dry-run
```

### Manual SSL (if you have your own certificate)

Place your certificate files:
- `/etc/ssl/certs/your-domain.crt`
- `/etc/ssl/private/your-domain.key`

Update Nginx config to include:
```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/ssl/certs/your-domain.crt;
    ssl_certificate_key /etc/ssl/private/your-domain.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # ... rest of configuration
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}
```

---

## 14. Final Verification

### Test the API

```bash
# From the server
curl http://localhost:5000/api/auth/me
# Expected: {"message":"Unauthorized"} (correct - not logged in)

# Test with domain (if configured)
curl https://your-domain.com/api/auth/me
```

### Test the Frontend

Open your browser and navigate to:
- `http://localhost:5000` (local development)
- `http://your-server-ip:5000` (direct server access)
- `http://your-domain.com` (with Nginx, no SSL)
- `https://your-domain.com` (with Nginx + SSL)

You should see the login page with "Powered by Models Copilot" at the bottom.

### Check Application Logs

**PM2:**
```bash
pm2 logs gridlines-agent
pm2 logs gridlines-agent --lines 200
```

**systemd:**
```bash
sudo journalctl -u gridlines-agent -f
sudo journalctl -u gridlines-agent --since "1 hour ago"
```

**Nginx:**
```bash
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### Check Database

```bash
psql -h localhost -U gridlines_user -d gridlines_db

# List tables
\dt

# Check users table
SELECT id, email FROM users;

# Exit
\q
```

---

## 15. Common Issues & Fixes

| Issue | Cause | Solution |
|-------|-------|----------|
| "Cannot connect to database" | Wrong DATABASE_URL or PostgreSQL not running | Verify DATABASE_URL in .env, run `sudo systemctl status postgresql` |
| "SESSION_SECRET required" | Missing environment variable | Add SESSION_SECRET to .env file |
| "Port 5000 already in use" | Another process using the port | Run `lsof -i :5000` to find it, then kill or change PORT |
| "Permission denied" | Wrong file ownership | Run `sudo chown -R www-data:www-data /var/www/gridlines-agent` |
| "Module not found" | Dependencies not installed | Run `npm install` |
| "Build failed" | Wrong Node.js version | Use Node.js v20+, check with `node --version` |
| "ECONNREFUSED" | App not running or wrong port | Check if app is running with `pm2 status` or `systemctl status` |
| "502 Bad Gateway" | Nginx can't reach the app | Verify app is running on correct port, check Nginx config |
| Azure OpenAI errors | Invalid API key or endpoint | Verify AZURE_OPENAI_API_KEY and endpoint in .env |

### Debug Commands

```bash
# Check if port is in use
sudo lsof -i :5000

# Check Node.js processes
ps aux | grep node

# Check environment variables
cat .env

# Test database connection
psql $DATABASE_URL -c "SELECT 1;"

# Check disk space
df -h

# Check memory usage
free -m
```

---

## Quick Reference Commands

```bash
# Development
npm run dev                 # Start development server

# Production
npm run build               # Build for production
npm run start               # Start production server

# Database
npm run db:push             # Push schema changes to database

# Type checking
npm run check               # Run TypeScript check

# PM2 (if using)
pm2 start dist/index.js --name "gridlines-agent"
pm2 restart gridlines-agent
pm2 logs gridlines-agent
pm2 status

# systemd (if using)
sudo systemctl start gridlines-agent
sudo systemctl stop gridlines-agent
sudo systemctl restart gridlines-agent
sudo systemctl status gridlines-agent
```

---

## Application Details

- **Frontend**: React 18 with TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Session-based with bcrypt password hashing
- **AI Integration**: Azure OpenAI (o3-mini model)
- **Session Store**: PostgreSQL (connect-pg-simple)

---

## Support

If you encounter issues not covered in this guide:
1. Check the application logs for error messages
2. Verify all environment variables are set correctly
3. Ensure PostgreSQL is running and accessible
4. Confirm Node.js version is 20 or higher

---

*Last updated: November 2025*
