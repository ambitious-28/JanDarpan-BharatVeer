import 'dotenv/config';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';
import express from 'express';
import cors from 'cors';
import { AccessToken } from 'livekit-server-sdk';

// Load .env.local from project root
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '..', '.env.local') });

const {
  LIVEKIT_API_KEY,
  LIVEKIT_API_SECRET,
} = process.env;

if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
  console.error('Missing LIVEKIT_API_KEY or LIVEKIT_API_SECRET in .env.local');
  process.exit(1);
}

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.post('/api/livekit/token', async (req, res) => {
  const { roomName, participantName } = req.body;
  console.log(`[token] POST /api/livekit/token — room=${roomName}, participant=${participantName}`);

  if (!roomName || !participantName) {
    console.warn('[token] Missing roomName or participantName');
    return res.status(400).json({ error: 'roomName and participantName are required' });
  }

  try {
    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: participantName,
      ttl: '6h',
    });

    at.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
    });

    const token = await at.toJwt();
    console.log(`[token] ✓ Token generated for room=${roomName}`);
    res.json({ token });
  } catch (err) {
    console.error(`[token] ✗ Failed to generate token:`, err.message);
    res.status(500).json({ error: 'Failed to generate token' });
  }
});

// LiveAvatar preview endpoint removed — avatar disabled

const PORT = 3005;
app.listen(PORT, () => {
  console.log(`Token server running on http://localhost:${PORT}`);
});
