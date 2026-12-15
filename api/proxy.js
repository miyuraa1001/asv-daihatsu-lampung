import crypto from 'crypto';

const ALLOWED_GET_ACTIONS = new Set(['getAssets', 'getLogs']);
const ALLOWED_POST_ACTIONS = new Set([
  'checkLogin',
  'updatePassword',
  'addLog',
  'deleteLog',
  'clearAllLogs',
  'addMasterAsset',
  'deleteMasterAsset'
]);

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 jam

function createSessionToken(user, secret) {
  const payload = Buffer.from(
    JSON.stringify({
      npk: String(user.npk || ''),
      nama: String(user.nama || ''),
      exp: Date.now() + SESSION_TTL_MS
    })
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

function verifySessionToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  // CORS aman (tanpa kombinasi invalid Origin '*' + Credentials: true)
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-ASV-Session');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const gasUrl = process.env.GAS_WEB_APP_URL;
  const gasToken = process.env.GAS_SECRET_TOKEN || 'astra_daihatsu_2026';
  const sessionSecret = process.env.ASV_SESSION_SECRET || gasToken;

  if (!gasUrl) {
    return res.status(500).json({
      status: 'error',
      message: 'GAS_WEB_APP_URL belum disetel di Environment Variables Vercel'
    });
  }

  const sessionToken = req.headers['x-asv-session'] || (req.query && req.query.session) || '';

  try {
    if (req.method === 'GET') {
      const action = String((req.query && req.query.action) || '').trim();

      if (!ALLOWED_GET_ACTIONS.has(action)) {
        return res.status(400).json({ status: 'error', message: 'Action GET tidak diizinkan.' });
      }

      const session = verifySessionToken(sessionToken, sessionSecret);
      if (!session) {
        return res.status(401).json({
          status: 'error',
          message: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.'
        });
      }

      const fetchUrl = `${gasUrl}?action=${encodeURIComponent(action)}&token=${encodeURIComponent(gasToken)}`;
      const response = await fetch(fetchUrl, {
        method: 'GET',
        redirect: 'follow'
      });

      const data = await response.json();
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const bodyData = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const action = String(bodyData.action || '').trim();

      if (!ALLOWED_POST_ACTIONS.has(action)) {
        return res.status(400).json({ status: 'error', message: 'Action POST tidak diizinkan.' });
      }

      // Semua aksi selain checkLogin wajib menyertakan sesi yang sah
      let session = null;
      if (action !== 'checkLogin') {
        session = verifySessionToken(sessionToken, sessionSecret);
        if (!session) {
          return res.status(401).json({
            status: 'error',
            success: false,
            message: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.'
          });
        }
      }

      // Cegah user mengubah password milik NPK lain
      if (action === 'updatePassword' && session && session.npk) {
        bodyData.npk = session.npk;
      }

      bodyData.token = gasToken;

      const response = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(bodyData),
        redirect: 'follow'
      });

      const data = await response.json();

      // Terbitkan signed session token saat login berhasil
      if (action === 'checkLogin' && data && data.success && data.user) {
        data.sessionToken = createSessionToken(data.user, sessionSecret);
      }

      return res.status(200).json(data);
    }

    return res.status(405).json({ status: 'error', message: 'Method Not Allowed' });
  } catch (error) {
    console.error('Proxy Catch Error:', error);
    return res.status(500).json({ status: 'error', message: 'Terjadi kesalahan pada server proxy.' });
  }
}
