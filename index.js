// index.js
// discord.js-selfbot-v13  (user account, not bot)
// npm i discord.js-selfbot-v13 dotenv

require('dotenv').config();
const { Client } = require('discord.js-selfbot-v13');

const client = new Client({
  checkUpdate: false,
  // ปิด presence ถ้าไม่อยากโชว์ "Playing" อะไร
  presence: { status: 'online' }
});

const TOKEN = process.env.DISCORD_TOKEN;
const GUILD_ID = process.env.GUILD_ID;
const CHANNEL_ID = process.env.CHANNEL_ID; // voice channel id

if (!TOKEN || !GUILD_ID || !CHANNEL_ID) {
  console.error('missing env: DISCORD_TOKEN / GUILD_ID / CHANNEL_ID');
  process.exit(1);
}

client.on('ready', async () => {
  console.log(`logged in as ${client.user.tag}`);

  const guild = client.guilds.cache.get(GUILD_ID);
  if (!guild) {
    console.error('guild not found / not in cache');
    return;
  }

  const channel = guild.channels.cache.get(CHANNEL_ID);
  if (!channel || channel.type !== 'GUILD_VOICE') {
    console.error('voice channel not found or wrong type');
    return;
  }

  // join + stay forever
  const connection = await client.voice.joinChannel(channel, {
    selfMute: true,   // mute ตัวเอง (เปลี่ยนเป็น false ถ้าอยากพูดได้)
    selfDeaf: true,   // deafen
    selfVideo: false
  });

  console.log(`joined ${channel.name} — staying forever`);

  // ถ้า disconnect บังคับ เข้าใหม่ทันที
  connection.on('disconnect', async () => {
    console.log('disconnected, rejoining...');
    setTimeout(async () => {
      try {
        await client.voice.joinChannel(channel, {
          selfMute: true,
          selfDeaf: true
        });
        console.log('rejoined');
      } catch (e) {
        console.error('rejoin failed', e.message);
      }
    }, 3000);
  });
});

client.on('error', (e) => console.error('client error', e.message));
process.on('unhandledRejection', (e) => console.error('unhandled', e));

client.login(TOKEN);
