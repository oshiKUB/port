const { Client } = require('discord.js-selfbot-v13');

const TOKEN = process.env.DISCORD_TOKEN;
const GUILD_ID = process.env.GUILD_ID;
const CHANNEL_ID = process.env.CHANNEL_ID;

if (!TOKEN || !GUILD_ID || !CHANNEL_ID) {
  console.error('[FATAL] Missing required env: DISCORD_TOKEN / GUILD_ID / CHANNEL_ID');
  process.exit(1);
}

const client = new Client({
  checkUpdate: false,
  presence: {
    status: 'online'
  }
});

let reconnectAttempts = 0;
const MAX_RECONNECT = 15;

async function joinVoice() {
  try {
    const guild = client.guilds.cache.get(GUILD_ID);
    if (!guild) {
      console.error('[ERROR] Guild not found in cache');
      return;
    }

    const channel = guild.channels.cache.get(CHANNEL_ID);
    if (!channel || channel.type !== 'GUILD_VOICE') {
      console.error('[ERROR] Voice channel not found or invalid type');
      return;
    }

    // ถ้าอยู่แล้วไม่ต้อง join ซ้ำ
    if (client.voice?.connection) {
      console.log('[INFO] Already in voice channel');
      return;
    }

    const connection = await client.voice.joinChannel(channel, {
      selfMute: true,
      selfDeaf: true,
      selfVideo: false
    });

    console.log(`[SUCCESS] Joined ${channel.name} (${CHANNEL_ID})`);
    reconnectAttempts = 0;

    connection.on('disconnect', () => {
      console.warn('[WARN] Disconnected from voice. Rejoining in 4s...');
      setTimeout(joinVoice, 4000);
    });

  } catch (err) {
    console.error('[ERROR] Failed to join voice:', err.message);
    reconnectAttempts++;

    if (reconnectAttempts >= MAX_RECONNECT) {
      console.error('[FATAL] Too many reconnect failures. Exiting so Railway can restart.');
      process.exit(1);
    }

    const delay = Math.min(30000, 3000 * reconnectAttempts);
    console.log(`[INFO] Retry in ${delay / 1000}s (attempt ${reconnectAttempts})`);
    setTimeout(joinVoice, delay);
  }
}

client.on('ready', async () => {
  console.log(`[READY] Logged in as ${client.user.tag}`);
  await joinVoice();
});

client.on('error', (err) => {
  console.error('[CLIENT ERROR]', err.message);
});

// Railway ส่ง SIGTERM ตอน scale / redeploy → ออกให้สะอาด
process.on('SIGTERM', () => {
  console.log('[INFO] Received SIGTERM. Shutting down cleanly...');
  client.destroy();
  process.exit(0);
});

process.on('SIGINT', () => {
  client.destroy();
  process.exit(0);
});

process.on('unhandledRejection', (err) => {
  console.error('[UNHANDLED]', err);
});

client.login(TOKEN).catch((err) => {
  console.error('[FATAL] Login failed:', err.message);
  process.exit(1);
});
