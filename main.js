const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const http = require('http');
const https = require('https');
const crypto = require('crypto');
const fs = require('fs');
const { CLIENT_ID, CLIENT_SECRET } = require('./google-oauth-config');

const RENDERER_DIR = path.join(__dirname, 'renderer');
const ENTRY_FILE = 'El-Baul-Musical.html';

const MIME_TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon'
};

let appServer;

// ── Servidor que sirve la propia app (necesario para que Firebase Auth
// acepte el origen: no reconoce file://, pero localhost sí está
// autorizado por defecto en todo proyecto de Firebase). ──────────────────
function startAppServer(rootDir) {
  return new Promise((resolve, reject) => {
    appServer = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      const filePath = path.join(rootDir, urlPath === '/' ? ENTRY_FILE : urlPath);
      fs.readFile(filePath, (err, data) => {
        if (err) { res.writeHead(404); res.end('Not found'); return; }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });
    appServer.listen(0, '127.0.0.1', () => resolve(appServer.address().port));
    appServer.on('error', reject);
  });
}

function base64url(buffer) {
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function postForm(url, params) {
  return new Promise((resolve, reject) => {
    const body = new URLSearchParams(params).toString();
    const req = https.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body)
      }
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(parsed);
          else reject(new Error(parsed.error_description || parsed.error || `HTTP ${res.statusCode}`));
        } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ── Flujo de login "en el navegador" (RFC 8252, apps instaladas) ─────────
// 1. Abre accounts.google.com en el navegador del sistema, con un servidor
//    local temporal en 127.0.0.1 como redirect_uri.
// 2. El usuario inicia sesión ahí, fuera de la app.
// 3. Google redirige al servidor local con un "code".
// 4. Ese code se intercambia por un id_token, que se manda de vuelta a la
//    página para completar el login con signInWithCredential de Firebase.
function iniciarLoginGoogleEnNavegador() {
  return new Promise((resolve, reject) => {
    if (!CLIENT_ID || CLIENT_ID.startsWith('PEGA_AQUI')) {
      reject(new Error('Falta configurar CLIENT_ID/CLIENT_SECRET en google-oauth-config.js'));
      return;
    }

    const codeVerifier = base64url(crypto.randomBytes(32));
    const codeChallenge = base64url(crypto.createHash('sha256').update(codeVerifier).digest());
    const state = base64url(crypto.randomBytes(16));

    const callbackServer = http.createServer(async (req, res) => {
      const reqUrl = new URL(req.url, 'http://127.0.0.1');
      if (reqUrl.pathname !== '/') { res.writeHead(404); res.end(); return; }

      const code = reqUrl.searchParams.get('code');
      const returnedState = reqUrl.searchParams.get('state');
      const error = reqUrl.searchParams.get('error');

      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<html><body style="font-family:sans-serif;text-align:center;padding-top:80px;">
        ${error ? '<h2>No se pudo iniciar sesión</h2><p>Puedes cerrar esta ventana.</p>'
                : '<h2>Sesión iniciada ✓</h2><p>Puedes cerrar esta ventana y volver a la app.</p>'}
      </body></html>`);

      callbackServer.close();

      if (error) { reject(new Error(error)); return; }
      if (!code || returnedState !== state) { reject(new Error('Respuesta de login inválida')); return; }

      try {
        const redirectUri = `http://127.0.0.1:${callbackServer.__port}/`;
        const tokenResponse = await postForm('https://oauth2.googleapis.com/token', {
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          code,
          code_verifier: codeVerifier,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri
        });
        resolve({ idToken: tokenResponse.id_token });
      } catch (err) {
        reject(err);
      }
    });

    callbackServer.listen(0, '127.0.0.1', () => {
      const port = callbackServer.address().port;
      callbackServer.__port = port;
      const redirectUri = `http://127.0.0.1:${port}/`;

      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', CLIENT_ID);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'openid email profile');
      authUrl.searchParams.set('code_challenge', codeChallenge);
      authUrl.searchParams.set('code_challenge_method', 'S256');
      authUrl.searchParams.set('state', state);
      authUrl.searchParams.set('prompt', 'select_account');

      shell.openExternal(authUrl.toString());
    });

    callbackServer.on('error', reject);
  });
}

// El nombre del canal IPC debe calzar exactamente con el que usa preload.js
// ("google-signin-system-browser").
ipcMain.handle('google-signin-system-browser', async () => {
  return iniciarLoginGoogleEnNavegador();
});

async function createWindow() {
  const port = await startAppServer(RENDERER_DIR);

  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    // Evita que Chromium "congele"/cierre recursos (incluida la conexión
    // de IndexedDB que usa Firestore) cuando la ventana queda tapada por
    // el navegador del sistema durante el login. Sin esto, al volver del
    // login la app puede fallar con errores tipo "database is closing".
    backgroundThrottling: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
  });

  win.loadURL(`http://localhost:${port}/${ENTRY_FILE}`);

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (appServer) appServer.close();
});
