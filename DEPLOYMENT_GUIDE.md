# Deployment Guide - Connect & Inspire

Complete step-by-step guide for deploying changes from local development to production server.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Deployment Process](#deployment-process)
3. [Troubleshooting](#troubleshooting)
4. [Verification](#verification)

---

## Prerequisites

### Local Environment
- All changes committed and pushed to GitHub (`main` branch)
- Local development and testing completed
- Changes pushed to remote repository

### Production Server Access
- SSH access to production server: `ubuntu@ip-172-31-31-110`
- Project location: `~/cndilocal/`
- Domain: `https://connectandinspire.in`

---

## Deployment Process

### Step 1: Connect to Production Server

```bash
# SSH into production server
ssh ubuntu@ip-172-31-31-110

# Navigate to project directory
cd ~/cndilocal/
```

### Step 2: Check Current Branch

```bash
# Verify you're on the main branch
git branch
# Should show: * main
```

### Step 3: Handle Local Changes (if any)

If you have uncommitted local changes on the server:

**Option A: Stash Changes** (Recommended for non-critical changes)
```bash
git stash
```

**Option B: Commit Changes** (If changes are important)
```bash
git add .
git commit -m "Server-side changes before pull"
```

### Step 4: Pull Latest Changes

```bash
git pull origin main
```

**Expected Output:**
```
remote: Enumerating objects: X, done.
remote: Counting objects: 100% (X/X), done.
...
Updating [old_hash]..[new_hash]
```

**Common Issues:**
- If you get merge conflicts, resolve them or use `git stash` first
- If it says "Already up to date", your server already has the latest code

### Step 5: Make Deployment Script Executable (One-time setup)

```bash
# Make deployment scripts executable
chmod +x deploy.sh
chmod +x deploy_backend.sh
chmod +x deploy_frontend.sh
chmod +x update_deployment.sh
```

### Step 6: Run Backend Deployment

```bash
# Run the update deployment script
./update_deployment.sh
```

**What This Script Does:**
1. ✅ Activates Python virtual environment
2. ✅ Installs/updates backend dependencies (`pip install -r requirements.txt`)
3. ✅ Runs database migrations (`python manage.py migrate`)
4. ✅ Collects static files (`python manage.py collectstatic`)
5. ✅ Restarts Gunicorn service
6. ✅ Restarts Nginx service

**Expected Output:**
```
Requirement already satisfied: Django<5.0,>=4.0 in ...
Operations to perform:
  Apply all migrations: admin, api, auth, contenttypes, sessions
Running migrations:
  Applying api.XXXX_migration_name... OK
X static files copied to '/home/ubuntu/cndilocal/backend/staticfiles'
🔄 Restarting services...
✅ Deployment updated successfully!
🌐 Check your site: https://connectandinspire.in
```

### Step 7: Verify Backend Services

```bash
# Check Gunicorn status
sudo systemctl status gunicorn

# Check Nginx status
sudo systemctl status nginx

# View recent Gunicorn logs
sudo journalctl -u gunicorn -n 50 --no-pager
```

**Expected:**
- Both services should show `active (running)`
- Gunicorn should show 3 workers started
- No error messages in logs

### Step 8: Rebuild Frontend

```bash
# Navigate to frontend directory
cd ~/cndilocal/frontend

# Install/update dependencies
npm install

# Build production bundle
npm run build
```

**Expected Output:**
```
✓ 1724 modules transformed.
dist/index.html                   0.65 kB │ gzip:   0.41 kB
dist/assets/index-XXXXXXXX.css   XX.XX kB │ gzip:   X.XX kB
dist/assets/index-XXXXXXXX.js   XXX.XX kB │ gzip: XXX.XX kB
✓ built in X.XXs
```

**Note:** Warnings about chunk size are normal and non-critical.

### Step 9: Deploy Frontend (Automatic)

The frontend is automatically deployed because nginx serves from:
```
/home/ubuntu/cndilocal/frontend/dist
```

After `npm run build`, the new files are already in place. Just restart nginx:

```bash
# Restart nginx to ensure clean reload
sudo systemctl restart nginx

# Or reload nginx (lighter operation)
sudo nginx -s reload
```

### Step 10: Verify Deployment

```bash
# Test backend API
curl https://connectandinspire.in/api/speakers/

# Test frontend
curl -I https://connectandinspire.in/

# Monitor logs in real-time (optional)
sudo journalctl -u gunicorn -f
# Press Ctrl+C to exit
```

**Expected:**
- API returns JSON data (200 OK)
- Frontend returns HTML (200 OK)
- No error messages in logs

---

## Client-Side Cache Clearing

After deployment, users may see the old version due to browser caching:

### For End Users
Instruct users to:
1. **Hard Refresh:** `Ctrl + Shift + R` (Windows/Linux) or `Cmd + Shift + R` (Mac)
2. **Or:** `Ctrl + F5` (Windows/Linux)
3. **Or:** Open in Incognito/Private mode
4. **Or:** Clear browser cache completely

### For Testing
Always test in:
- ✅ Incognito/Private window
- ✅ Different browser
- ✅ After clearing cache

---

## Nginx Configuration

### Location: `/etc/nginx/sites-available/cndilocal`

**Key Configuration:**
```nginx
# Frontend - served from dist folder
location / {
    root /home/ubuntu/cndilocal/frontend/dist;
    try_files $uri $uri/ /index.html;
    add_header Cache-Control "no-cache, must-revalidate";
}

# Backend API
location /api/ {
    proxy_pass http://127.0.0.1:8000;
}

# Django Admin
location /admin/ {
    proxy_pass http://127.0.0.1:8000;
}

# Static files
location /static/ {
    alias /home/ubuntu/cndilocal/backend/staticfiles/;
}
```

---

## Project Structure on Server

```
~/cndilocal/
├── backend/
│   ├── venv/                    # Python virtual environment
│   ├── manage.py
│   ├── requirements.txt
│   ├── staticfiles/             # Collected static files
│   ├── db.sqlite3               # Production database
│   └── backend/
│       └── settings.py
├── frontend/
│   ├── dist/                    # Built production files (served by nginx)
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
├── deploy.sh                    # Full deployment script
├── deploy_backend.sh            # Backend only
├── deploy_frontend.sh           # Frontend only
└── update_deployment.sh         # Quick update script
```

---

## Systemd Services

### Gunicorn Service
- **Location:** `/etc/systemd/system/gunicorn.service`
- **Command:** `sudo systemctl restart gunicorn`
- **Workers:** 3
- **Bind:** 127.0.0.1:8000

### Nginx Service
- **Command:** `sudo systemctl restart nginx`
- **Config:** `/etc/nginx/sites-available/cndilocal`
- **Enabled:** `/etc/nginx/sites-enabled/cndilocal` (symlink)

---

## Troubleshooting

### Issue: Git Pull Fails with "Local changes would be overwritten"

**Solution:**
```bash
# Stash local changes
git stash

# Pull latest code
git pull origin main

# If needed, reapply stashed changes
git stash pop
```

### Issue: Permission Denied on Deployment Script

**Solution:**
```bash
chmod +x update_deployment.sh
```

### Issue: Frontend Shows Old Version

**Solutions:**
1. Rebuild frontend: `cd ~/cndilocal/frontend && npm run build`
2. Restart nginx: `sudo systemctl restart nginx`
3. Clear browser cache or use incognito mode
4. Check build output in `dist/` folder

### Issue: Backend API Returns Errors

**Check logs:**
```bash
# Gunicorn logs
sudo journalctl -u gunicorn -n 100 --no-pager

# Nginx error logs
sudo tail -f /var/log/nginx/error.log

# Django logs (if configured)
tail -f ~/cndilocal/backend/logs/django.log
```

**Restart services:**
```bash
sudo systemctl restart gunicorn
sudo systemctl restart nginx
```

### Issue: Database Migration Fails

**Check migration status:**
```bash
cd ~/cndilocal/backend
source venv/bin/activate
python manage.py showmigrations
```

**Apply migrations manually:**
```bash
python manage.py migrate --fake-initial  # If initial migration conflicts
python manage.py migrate                 # Apply all migrations
```

### Issue: Static Files Not Loading

**Recollect static files:**
```bash
cd ~/cndilocal/backend
source venv/bin/activate
python manage.py collectstatic --noinput --clear
sudo systemctl restart nginx
```

### Issue: 502 Bad Gateway

**Causes:**
- Gunicorn not running
- Wrong port binding
- Backend crash

**Solutions:**
```bash
# Check if Gunicorn is running
sudo systemctl status gunicorn

# Restart Gunicorn
sudo systemctl restart gunicorn

# Check for errors
sudo journalctl -u gunicorn -n 50
```

---

## Verification Checklist

After deployment, verify:

### Backend
- ✅ Gunicorn service is `active (running)`
- ✅ API endpoints return data: `curl https://connectandinspire.in/api/speakers/`
- ✅ Django admin accessible: `https://connectandinspire.in/admin/`
- ✅ No errors in Gunicorn logs

### Frontend
- ✅ Homepage loads: `https://connectandinspire.in`
- ✅ React app renders correctly
- ✅ API calls work from frontend
- ✅ Routing works (refresh on any page)

### Database
- ✅ All migrations applied
- ✅ Data accessible via API
- ✅ No migration conflicts

### SSL/HTTPS
- ✅ HTTPS redirect working
- ✅ SSL certificate valid
- ✅ No mixed content warnings

---

## Quick Reference Commands

### View Service Status
```bash
sudo systemctl status gunicorn
sudo systemctl status nginx
```

### Restart Services
```bash
sudo systemctl restart gunicorn
sudo systemctl restart nginx
```

### View Logs
```bash
# Gunicorn logs (live)
sudo journalctl -u gunicorn -f

# Gunicorn logs (last 50 lines)
sudo journalctl -u gunicorn -n 50 --no-pager

# Nginx error logs
sudo tail -f /var/log/nginx/error.log

# Nginx access logs
sudo tail -f /var/log/nginx/access.log
```

### Test Endpoints
```bash
# Test API
curl https://connectandinspire.in/api/speakers/

# Test frontend
curl -I https://connectandinspire.in/

# Test admin
curl -I https://connectandinspire.in/admin/
```

### Database Operations
```bash
cd ~/cndilocal/backend
source venv/bin/activate
python manage.py migrate
python manage.py showmigrations
python manage.py makemigrations  # Only use in development
```

### Frontend Operations
```bash
cd ~/cndilocal/frontend
npm install
npm run build
```

---

## Deployment Workflow Summary

```
┌─────────────────────────────────────────────────────────────┐
│                   LOCAL DEVELOPMENT                         │
│  1. Make changes                                            │
│  2. Test locally                                            │
│  3. Git commit & push to main branch                        │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                 PRODUCTION SERVER                           │
│  4. SSH into server                                         │
│  5. cd ~/cndilocal                                          │
│  6. git stash (if needed)                                   │
│  7. git pull origin main                                    │
│  8. ./update_deployment.sh (backend)                        │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                 BACKEND DEPLOYMENT                          │
│  ✓ Install dependencies                                    │
│  ✓ Run migrations                                          │
│  ✓ Collect static files                                    │
│  ✓ Restart Gunicorn                                        │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                FRONTEND DEPLOYMENT                          │
│  9. cd frontend                                             │
│  10. npm install                                            │
│  11. npm run build                                          │
│  12. sudo systemctl restart nginx                           │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                   VERIFICATION                              │
│  13. Test API endpoints                                     │
│  14. Test frontend (incognito mode)                         │
│  15. Check service logs                                     │
│  16. Clear browser cache for users                          │
└─────────────────────────────────────────────────────────────┘
```

---

## Environment Variables

### Backend (.env)
Location: `~/cndilocal/backend/.env`

```env
DEBUG=False
SECRET_KEY=your-production-secret-key
ALLOWED_HOSTS=connectandinspire.in,www.connectandinspire.in
CORS_ALLOWED_ORIGINS=https://connectandinspire.in
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-specific-password
DATABASE_URL=sqlite:///db.sqlite3
TIME_ZONE=Asia/Kolkata
```

### Frontend (.env.production)
Location: `~/cndilocal/frontend/.env.production`

```env
VITE_API_URL=https://connectandinspire.in
```

**Note:** Frontend env variables must start with `VITE_` to be accessible in the build.

---

## Security Notes

1. **Never commit `.env` files** to version control
2. **Keep SECRET_KEY secure** - regenerate if compromised
3. **Use app-specific passwords** for Gmail SMTP
4. **Keep SSL certificates updated** (Let's Encrypt auto-renews)
5. **Regular backups** of database file
6. **Monitor logs** for suspicious activity

---

## Backup & Recovery

### Database Backup
```bash
# Create backup
cp ~/cndilocal/backend/db.sqlite3 ~/cndilocal/backend/db.sqlite3.backup.$(date +%Y%m%d_%H%M%S)

# Restore backup
cp ~/cndilocal/backend/db.sqlite3.backup.YYYYMMDD_HHMMSS ~/cndilocal/backend/db.sqlite3
sudo systemctl restart gunicorn
```

### Full Project Backup
```bash
# Create tarball backup
cd ~
tar -czf cndilocal-backup-$(date +%Y%m%d).tar.gz cndilocal/

# Exclude large files
tar -czf cndilocal-backup-$(date +%Y%m%d).tar.gz \
  --exclude='cndilocal/frontend/node_modules' \
  --exclude='cndilocal/backend/venv' \
  cndilocal/
```

---

## Performance Optimization

### Gunicorn Workers
Current: 3 workers (configured in `/etc/systemd/system/gunicorn.service`)

**Formula:** `(2 x CPU cores) + 1`
- For 1 CPU: 3 workers ✓
- For 2 CPU: 5 workers

### Frontend Build Optimization
- Code splitting already enabled via Vite
- Consider lazy loading routes for larger apps
- Monitor bundle size warnings

---

## Contact & Support

- **Repository:** https://github.com/Sumasri-vallapu/CndI
- **Production:** https://connectandinspire.in
- **Server:** ubuntu@ip-172-31-31-110

---

## Version History

| Date | Changes | Deployed By |
|------|---------|-------------|
| 2025-11-20 | Migration: alter_speaker_options | Deployment Guide Created |

---

**Last Updated:** November 20, 2025
**Document Version:** 1.0
