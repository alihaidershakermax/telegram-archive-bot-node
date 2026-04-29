# 🤖 Telegram Archive Bot — Node.js

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js >=18](https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen)](https://nodejs.org)
[![Telegram Bot](https://img.shields.io/badge/Telegram-Bot-blue)](https://t.me/arcivealibot)
[![Supabase](https://img.shields.io/badge/Supabase-DB-003974)](https://supabase.com)

**A smart educational archiving platform on Telegram** — organize files, share them via deep links, and manage content with ease.

> ⚡ **Version:** 1.0.0 (Modular, Node.js) | **Author:** [Ali al-Akbar Haidar](https://alialakbarhaidarshaker.vercel.app) | **Bot:** [@arcivealibot](https://t.me/arcivealibot)

<p align="center">
  <img src="social-preview.svg" alt="Telegram Archive Bot" width="800"/>
</p>

---

## ✨ **Features**

| Feature | Description |
|---------|-------------|
| 📁 **Smart Archive** | Organized categories and subjects (lectures, summaries, videos, exams, books, etc.) |
| 🔗 **Instant Sharing** | Deep links `t.me/arcivealibot?start=share_<hash>` open files directly |
| ⭐ **Ratings & Favorites** | 1–5 star ratings, add to favorites |
| 📢 **Subscriptions** | Notifications when new files are added to subscribed subjects |
| ⚙️ **Admin Panel** | Full admin dashboard (moderators, banned users, stats, broadcast) |
| 🔍 **Quick Search** | Text search in file names |
| 📊 **Statistics** | File count, users, subscribers, ratings overview |
| 🛡️ **Security** | User bans, maintenance mode, permission controls |
| 🤖 **AI Assistant** | Optional integration with Groq/OpenAI for Q&A |
| 📡 **Channel Integration** | Automatic archiving from channel posts |

---

## 🚀 **Quick Start**

### **Prerequisites**
- Node.js 18+
- [Supabase](https://supabase.com) account (free tier)
- Telegram Bot token from [@BotFather](https://t.me/BotFather)

### **1. Install Dependencies**

```bash
git clone https://github.com/alihaidershakermax/telegram-archive-bot-node.git
cd telegram-archive-bot-node
npm install
```

### **2. Environment Setup**

```bash
cp .env.example .env
nano .env  # or your preferred editor
```

**.env**:
```env
# Telegram Bot
BOT_TOKEN=123456:ABC-DEF...
OWNER_ID=2018954602
ARCHIVE_CHANNEL_ID=-1001234567890
BOT_USERNAME=arcivealibot

# Supabase
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyJ...

# Optional
WELCOME_PHOTO=https://example.com/welcome.jpg
CACHE_TTL_SECONDS=60
```

### **3. Database Setup (Supabase)**

Open **Supabase Dashboard** → **SQL Editor** → Run all `.sql` files in `migrations/` folder in order:

```sql
-- 001_groups_channel_support.sql
-- 002_trigger_words.sql
-- 003_radar_conversation_logs.sql
-- 004_multi_supabase_perf.sql (optional)
-- 005_channel_integration_reminders.sql (if using reminders)
-- 006_exam_codes.sql (if using exam code vault)
-- 007_shared_files.sql (file sharing)
```

### **4. Run the Bot**

```bash
npm start
```

**Development mode** (with auto-reload):
```bash
npm run dev
```

---

## 📖 **Usage**

### **End User Commands**

| Command | Description |
|---------|-------------|
| `/start` | Start the bot, get welcome message |
| `/archive` or `📁 Files` | Browse archive (Categories → Subjects → Files) |
| `/help` | Show command list |
| `/search <query>` | Search for a file |
| `/favorites` | View favorite files |
| `/mystats` | Your personal statistics |
| `/ask <question>` | Ask admin a question |
| `/ai <question>` | AI assistant (if configured) |

**Viewing a file:**
1. `/archive` → select category
2. Select subject
3. Select file → **file appears** with buttons:
   - ⭐ Add/remove from favorites
   - ⭐ 1–5 star rating
   - **🔗 Share** ← generate direct link
   - 🔙 Back

**Sharing a file:**
- Press **🔗 Share** under a file
- Copy the sent link:
  ```
  https://t.me/arcivealibot?start=share_AbCdEfGh
  ```
- Send it to anyone → when clicked: opens bot and shows file instantly

### **Admin Commands**

| Command | Description |
|---------|-------------|
| `/panel` | Full admin dashboard |
| `/ban <user_id>` | Ban a user |
| `/unban <user_id>` | Unban user |
| `/stats` | General statistics |
| `/broadcast` | Send broadcast message to all users |
| `📢 Broadcast` | from keyboard |

---

## 🏗️ **Project Structure**

```
telegram-archive-bot-node/
├── bot.js                         # Main entry point (monolithic)
├── config.js                      # Configuration & constants
├── package.json                   # Dependencies & scripts
├── .env.example                   # Environment template
├── .gitignore
├── database/
│   ├── supabase.js                # Supabase client initialization
│   └── queries.js                 # All database functions with caching
├── handlers/
│   ├── start.js                   # /start, deep link handling
│   ├── archive.js                 # /archive navigation
│   ├── file.js                    # File upload & handling
│   ├── callback.js                # All inline button callbacks
│   ├── admin.js                   # Admin commands (ban, stats, broadcast)
│   ├── adminCallback.js           # Admin panel UI callbacks
│   ├── commands.js                # help, about, stats, etc.
│   ├── groups.js                  # Channel posts, group handling
│   └── text.js                    # Text message handlers
├── keyboards/
│   └── index.js                   # Reply & inline keyboards
├── services/
│   ├── shareService.js            # File sharing logic
│   ├── searchService.js           # Text search implementation
│   ├── broadcastService.js        # Broadcast worker
│   └── cache.js                   # Caching utilities
├── migrations/
│   ├── 001_groups_channel_support.sql
│   ├── 002_trigger_words.sql
│   ├── 003_radar_conversation_logs.sql
│   ├── 004_multi_supabase_perf.sql
│   ├── 005_channel_integration_reminders.sql
│   ├── 006_exam_codes.sql
│   └── 007_shared_files.sql
└── README.md
```

---

## 🔗 **File Sharing System**

### **How It Works**

1. **User taps a file** → **🔗 Share** button appears
2. **Tap Share** → Bot creates link:
   ```
   https://t.me/arcivealibot?start=share_AbCdEfGh
   ```
   (stored in `shared_files` table, expires in 30 days)
3. **Send link** to anyone
4. **Click link**:
   - Opens conversation with bot
   - File sent directly (no menus)
   - Auto-logged as "viewed"
   - File displayed at full quality

### **Permissions**
- **Link lifetime:** 30 days (configurable in `createShareLink`)
- **Attachment:** File stored in archive channel (referenced via `file_id`)

---

## 🗄️ **Database Schema (Supabase)**

### **Core Tables**

| Table | Description |
|-------|-------------|
| `users` | Users (id, username, first_name, is_banned, last_seen_at) |
| `categories` | Archive categories (id, name, order) — 8 fixed categories |
| `subjects` | Subjects (id, name, category_id) |
| `files` | Files (id, name, file_id, file_type, subject_id, message_id, file_size) |
| `shared_files` | Share links (share_hash, telegram_file_id, expires_at, created_by) |
| `favorites` | User favorites (user_id, file_id) |
| `file_ratings` | File ratings (user_id, file_id, stars) |
| `subject_subscriptions` | Subject subscriptions (user_id, subject_id) |
| `user_activity` | User activity log |
| `conversation_logs` | Conversation history (for analytics) |
| `broadcasts` | Broadcast requests (status: pending/sending/done) |
| `bot_settings` | Bot settings (maintenance_mode, etc.) |
| `file_requests` | User file requests |
| `exam_codes` | Exam code vault (کودي) — encrypted |

---

## ⚙️ **Configuration**

All configuration is via environment variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `BOT_TOKEN` | ✅ | Telegram Bot token from @BotFather |
| `OWNER_ID` | ✅ | Your Telegram user ID (admin) |
| `ARCHIVE_CHANNEL_ID` | ✅ | Channel ID where files are stored |
| `BOT_USERNAME` | ✅ | Bot username (without @) |
| `SUPABASE_URL` | ✅ | Supabase project URL |
| `SUPABASE_ANON_KEY` | ✅ | Supabase anon/key |
| `WELCOME_PHOTO` | ❌ | URL to welcome image |
| `CACHE_TTL_SECONDS` | ❌ | Cache duration (default: 60) |

---

## 🛠️ **Development**

### **Adding a New Command**

In `handlers/commands.js`:
```javascript
export const myCommand = async (ctx) => {
  await ctx.reply('Hello!');
};
```

In `bot.js`:
```javascript
bot.command('mycmd', myCommand);
```

### **Adding a Keyboard Button**

In `keyboards/index.js`:
```javascript
export const getMainKeyboard = () => {
  return Markup.keyboard([
    ['📁 Files', '⭐ Favorites'],
    ['🔍 Search', '📊 Stats']
  ]).resize();
};
```

### **Database Query with Caching**

In `database/queries.js`:
```javascript
export const getFileById = async (fileId) => {
  return await cachedQuery('file_' + fileId, async () => {
    const { data, error } = await supabase
      .from('files')
      .select('*')
      .eq('id', fileId)
      .single();
    return data;
  });
};
```

---

## 🐛 **Troubleshooting**

### **`shared_files table does not exist`**
**Fix:** Run migration `007_shared_files.sql` in Supabase SQL Editor.

### **`BOT_TOKEN is not set`**
**Fix:** Check `.env` file — ensure `BOT_TOKEN` is correctly set.

### **`Module not found: '@supabase/supabase-js'`**
**Fix:** Run `npm install` again.

### **`Cannot read property 'chat' of undefined`**
**Fix:** Ensure `ARCHIVE_CHANNEL_ID` is correct and bot is admin in that channel.

### **`Message is too long` when sending file**
**Fix:** Check file size — Telegram limit is 50 MB for bots. Consider compression or splitting.

---

## 📦 **Production Deployment**

### **Using PM2 (Recommended)**

```bash
npm install -g pm2
pm2 start bot.js --name archive-bot
pm2 save
pm2 startup  # auto-start on reboot
```

**PM2 ecosystem config** (`ecosystem.config.js`):
```javascript
module.exports = {
  apps: [{
    name: 'archive-bot',
    script: './bot.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    env: {
      NODE_ENV: 'production'
    }
  }]
};
```

### **Using Docker**

**Dockerfile:**
```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .

CMD ["node", "bot.js"]
```

**docker-compose.yml:**
```yaml
version: '3.8'
services:
  bot:
    build: .
    restart: unless-stopped
    env_file:
      - .env
    volumes:
      - ./data:/app/data
```

### **Using Heroku**

```bash
heroku create telegram-archive-bot
heroku addons:create heroku-postgresql:hobby-dev
git push heroku main
heroku ps:scale worker=1
```

---

## 📊 **Statistics Template**

```
👥 Users:        1,234
📚 Subjects:     56
📄 Files:        8,901
⭐ Avg Rating:   4.7/5
🔗 Shares:       342
🚫 Banned:       12
⏱️ Uptime:      99.8%
```

---

## 🤝 **Contributing**

Contributions are welcome! Please:

1. 🍴 Fork the repo
2. 🌿 Create a feature branch (`git checkout -b feat/amazing-feature`)
3. 💾 Commit (`git commit -m 'feat: add amazing feature'`)
4. 🚀 Push (`git push origin feat/amazing-feature`)
5. 🔄 Open a Pull Request

---

## 📄 **License**

MIT License — see [LICENSE](LICENSE) for details.

---

## 👤 **Author**

**Ali al-Akbar Haidar**  
🔗 [Portfolio](https://alialakbarhaidarshaker.vercel.app)  
📧 [dextermorgenk@users.noreply.github.com](mailto:dextermorgenk@users.noreply.github.com)  
📱 [@dextermorgenk](https://t.me/dextermorgenk) (Telegram)  
🤖 [@arcivealibot](https://t.me/arcivealibot) (Bot)

---

## 🔗 **Links**

- **Repo (Node.js):** https://github.com/alihaidershakermax/telegram-archive-bot-node
- **Repo (Python):** https://github.com/alihaidershakermax/telegram-archive-bot-py
- **Live Bot:** https://t.me/arcivealibot
- **Portfolio:** https://alialakbarhaidarshaker.vercel.app

---

> **Note:** This is the **Node.js (modular)** version. For a monolithic Python version, see [telegram-archive-bot-py](https://github.com/alihaidershakermax/telegram-archive-bot-py).
