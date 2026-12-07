# Deployment

The app stores its database and media on local disk and runs FFmpeg, so it needs a **long-running Node server with a persistent disk**. Serverless hosts such as Vercel or Netlify Functions will **not** work: their disk is temporary, request bodies are size-capped and there is no FFmpeg.

Free or low-cost options that fit:

- Any small Linux VPS. Most cheap plans work; a free-tier VM such as Oracle Cloud Always Free is enough.
- A Docker host with a mounted volume.
- A home server behind a Cloudflare Tunnel, which is free.

Choosing a paid provider is up to you. Nothing in this app needs one.

## 1. Server setup (Ubuntu/Debian example)

```bash
# Node 22.13+ (NodeSource or nvm) and FFmpeg
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs ffmpeg nginx

# app
git clone <your repo> /srv/portfolio && cd /srv/portfolio   # or copy the folder
npm ci
cp .env.example .env
```

Edit `.env`:

```
SITE_URL=https://your-domain.com
DATABASE_PATH=/srv/portfolio-data/portfolio.db
STORAGE_DIR=/srv/portfolio-data/storage
TRUST_PROXY=1
MAX_UPLOAD_MB=2048
```

Keep `data` and `storage` **outside** the app folder, as above, so a redeploy never touches them.

Then build, create the admin and move your content across:

```bash
npm run build
npm run admin:create -- you@your-domain.com
```

To move the content you already have, stop the app and copy `data/portfolio.db` and the whole `storage/` folder to those paths. Alternatively, run `npm run import:videos` on the server, pointing `IMPORT_SOURCE_ROOT` at your exports.

## 2. Keep it running (systemd)

`/etc/systemd/system/portfolio.service`:

```ini
[Unit]
Description=Portfolio
After=network.target

[Service]
WorkingDirectory=/srv/portfolio
ExecStart=/usr/bin/npm start -- -p 3000
Environment=NODE_ENV=production
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo chown -R www-data /srv/portfolio-data
sudo systemctl enable --now portfolio
```

pm2 works just as well: `pm2 start npm --name portfolio -- start`.

## 3. Reverse proxy + HTTPS (nginx)

```nginx
server {
  server_name your-domain.com;
  client_max_body_size 2100m;        # ≥ MAX_UPLOAD_MB
  proxy_request_buffering off;       # stream uploads straight to the app
  proxy_read_timeout 600s;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

HTTPS is required in production, because session cookies are `Secure`. Leave `INSECURE_COOKIES` unset.

## 4. Backups

Back up `DATABASE_PATH` and `STORAGE_DIR` together. For example, run this nightly:

```bash
sqlite3 /srv/portfolio-data/portfolio.db ".backup '/backups/portfolio-$(date +%F).db'"
rsync -a /srv/portfolio-data/storage/ /backups/storage/
```

## 5. Updating

```bash
cd /srv/portfolio && git pull && npm ci && npm run build && sudo systemctl restart portfolio
```

Video jobs interrupted by the restart resume automatically.

## Limits to know

- **Single process.** Run one instance: the video queue and the rate limiter live in memory. Scaling out would need a shared queue and limiter, such as Redis.
- **No email notifications.** Contact messages are stored in the admin inbox only. Adding email would need an SMTP account of your choice.
- **Draft media is not secret.** Media of draft projects is served from unguessable random URLs but is not access-controlled. Don't upload anything truly confidential.
- **Encoding load.** Encoding is CPU-heavy. A 1–2 vCPU server handles it, just slowly, around real time for 1080p.
