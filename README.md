# NY Medicaid Monitor

A web app that scans NY Medicaid policy sources daily and sends you an email digest. Covers:

- **NY Health Access** — new and updated Medicaid articles
- **DOH ADMs / GIS** — official NY policy directives
- **OTDA** — work requirements and employment rules
- **NYS eligibility rules** — income limits, asset rules, immigration eligibility
- **CMS / Federal** — federal guidance and waivers affecting NY

---

## What you need before deploying

1. **Anthropic API key** — get one at https://console.anthropic.com
2. **Gmail app password** (for email digest) — see step below
3. **GitHub account** — free at github.com
4. **Railway account** — free at railway.app

---

## Step 1 — Get a Gmail App Password

Gmail requires an "App Password" (not your regular password) for SMTP access.

1. Go to your Google Account → **Security**
2. Make sure **2-Step Verification** is ON
3. Search for "App passwords" in the search bar
4. Click **App passwords**
5. Select app: **Mail**, device: **Other** → name it "Medicaid Monitor"
6. Copy the 16-character password (e.g. `abcd efgh ijkl mnop`)
7. Remove the spaces — you'll use it as `GMAIL_APP_PASSWORD`

---

## Step 2 — Push code to GitHub

1. Create a new repository at github.com (name it `medicaid-monitor`)
2. In your terminal, from this folder:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/medicaid-monitor.git
git push -u origin main
```

---

## Step 3 — Deploy on Railway

1. Go to **railway.app** and sign in with GitHub
2. Click **New Project** → **Deploy from GitHub repo**
3. Select your `medicaid-monitor` repository
4. Railway will detect Node.js automatically and start deploying

### Add environment variables

In your Railway project, click **Variables** and add these:

| Variable | Value |
|---|---|
| `ANTHROPIC_API_KEY` | `sk-ant-your-key-here` |
| `DIGEST_EMAIL` | `your@email.com` (where you want the digest) |
| `GMAIL_USER` | `yourgmail@gmail.com` |
| `GMAIL_APP_PASSWORD` | your 16-char app password (no spaces) |
| `DIGEST_HOUR` | `8` (hour in ET to send digest, 0-23) |

5. Railway will redeploy automatically after you add variables
6. Click **Settings** → find your public URL (e.g. `medicaid-monitor.up.railway.app`)
7. Open that URL — your dashboard is live!

---

## Using the app

- **Scan now** button — triggers an immediate scan (costs ~$0.01 per scan)
- **Filter buttons** — narrow results by topic (Work requirements, MSP, MLTC, etc.)
- **Email field** — enter your email and save to receive the daily digest
- **Daily digest** — runs automatically every morning at your configured hour (ET)

---

## Running locally (optional)

```bash
# Install dependencies
npm install

# Copy env file and fill in your values
cp .env.example .env
# Edit .env with your API key and email settings

# Start the server
npm start

# Open http://localhost:3000
```

---

## Cost estimate

- Each scan calls Claude API once: ~$0.01
- Daily auto-scan: ~$0.30/month
- Railway free tier: $5 credit/month — covers this easily

---

## Troubleshooting

**Scan fails** → Check that `ANTHROPIC_API_KEY` is set correctly in Railway Variables

**No email received** → Check `GMAIL_APP_PASSWORD` (must have no spaces), verify 2FA is on in Gmail

**Railway build fails** → Make sure `package.json` is in the root of your repo

---

Built with Node.js, Express, node-cron, nodemailer, and the Anthropic Claude API.
