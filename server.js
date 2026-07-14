import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = Number(process.env.PORT || 4000);
const SSO_BASE_URL = (process.env.SSO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const CLIENT_ID = process.env.CLIENT_ID || '';
const CLIENT_SECRET = process.env.CLIENT_SECRET || '';
const REDIRECT_URI = process.env.REDIRECT_URI || `http://localhost:${PORT}/callback`;
const AUTH_ROUTE_PATH = process.env.AUTH_ROUTE_PATH || 'sso';

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/config', (_req, res) => {
  res.json({
    ssoBaseUrl: SSO_BASE_URL,
    clientId: CLIENT_ID,
    redirectUri: REDIRECT_URI,
    authRoutePath: AUTH_ROUTE_PATH,
  });
});

/** Paso 3 del README: canjear code por tokens (server-to-server). */
app.post('/auth/callback', async (req, res) => {
  const { code } = req.body ?? {};

  if (!code) {
    return res.status(400).json({ error: 'Falta el authorization code.' });
  }

  if (!CLIENT_ID || !CLIENT_SECRET) {
    return res.status(500).json({
      error: 'Faltan CLIENT_ID / CLIENT_SECRET en .env. Registrá la app en el panel admin del SSO.',
    });
  }

  try {
    const tokenRes = await fetch(`${SSO_BASE_URL}/${AUTH_ROUTE_PATH}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
        redirect_uri: REDIRECT_URI,
      }),
    });

    const tokens = await tokenRes.json();

    if (!tokenRes.ok) {
      return res.status(tokenRes.status).json({
        error: tokens.message || tokens.error || 'No se pudo canjear el code.',
        details: tokens,
      });
    }

    const meRes = await fetch(`${SSO_BASE_URL}/${AUTH_ROUTE_PATH}/me`, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    const user = await meRes.json();

    if (!meRes.ok) {
      return res.status(meRes.status).json({
        error: user.message || 'No se pudo obtener /me.',
        tokens,
        details: user,
      });
    }

    return res.json({ user, tokens });
  } catch (err) {
    console.error(err);
    return res.status(502).json({
      error: 'Error de red al hablar con el SSO.',
      details: err instanceof Error ? err.message : String(err),
    });
  }
});

/** Paso 5 del README: renovar access token. */
app.post('/auth/refresh', async (req, res) => {
  const { refresh_token } = req.body ?? {};

  if (!refresh_token) {
    return res.status(400).json({ error: 'Falta refresh_token.' });
  }

  try {
    const refreshRes = await fetch(`${SSO_BASE_URL}/${AUTH_ROUTE_PATH}/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token }),
    });

    const data = await refreshRes.json();

    if (!refreshRes.ok) {
      return res.status(refreshRes.status).json({
        error: data.message || 'No se pudo renovar el token.',
        details: data,
      });
    }

    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(502).json({
      error: 'Error de red al renovar el token.',
      details: err instanceof Error ? err.message : String(err),
    });
  }
});

/** redirect_uri registrada: el flujo real usa postMessage, no navegación. */
app.get('/callback', (_req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Callback SSO</title></head>
<body style="font-family:system-ui;padding:2rem">
  <p>Callback OK. Si ves esto, el popup debería haber cerrado solo vía <code>postMessage</code>.</p>
</body></html>`);
});

app.listen(PORT, () => {
  console.log(`sso-frvm-test en http://localhost:${PORT}`);
  console.log(`SSO: ${SSO_BASE_URL}/${AUTH_ROUTE_PATH}`);
  console.log(`client_id: ${CLIENT_ID || '(sin configurar)'}`);
  console.log(`redirect_uri: ${REDIRECT_URI}`);
});
