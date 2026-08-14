# El Baúl Musical — versión de escritorio

Proyecto Electron que empaqueta `El-Baul-Musical.html` como app nativa,
con instalador NSIS para Windows (con licencia y accesos directos) y
soporte para generar la versión de Mac.

**Nota:** este empaquetado no se genera aquí en el chat — el entorno
donde yo trabajo no tiene acceso a internet ni npm, así que corres estos
pasos en tu propia computadora. Necesitas **Node.js 18+**:
https://nodejs.org

## Estructura del proyecto

```
el-baul-musical-desktop/
├── main.js                  ← proceso principal de Electron
├── preload.js                ← puente seguro hacia la página
├── google-oauth-config.js    ← tus credenciales de login (rellenar)
├── package.json
├── LICENSE.txt                ← PolyForm Noncommercial 1.0.0
├── icon.ico / icon.icns / icon.png  ← íconos (Win / Mac / Linux)
└── renderer/
    └── El-Baul-Musical.html  ← tu app
```

## 1. Instalar dependencias

```bash
npm install
```

## 2. Probar antes de compilar

```bash
npm start
```

## 3. Login con Google — configurar credenciales

El botón "Continuar con Google" abre tu navegador del sistema (no un
popup dentro de la app). Para que funcione necesitas un client ID de
OAuth propio:

1. Ve a https://console.cloud.google.com/apis/credentials, en el mismo
   proyecto de tu Firebase (`el-baul-musical`).
2. Si no la has configurado, define la "Pantalla de consentimiento de
   OAuth" (tipo "External"; en modo prueba basta con agregarte como
   "test user").
3. "Crear credenciales" → "ID de cliente de OAuth" → tipo
   **"Aplicación de escritorio"** (NO "Aplicación web").
4. Copia el Client ID y el Client secret y pégalos en
   `google-oauth-config.js`, reemplazando los `PEGA_AQUI_...`.

Nota: Google pide un "client secret" también para este tipo de cliente,
pero no se considera confidencial en apps instaladas (queda embebido en
la app, es un comportamiento esperado de OAuth para escritorio).

## 4. Compilar

Windows (instalador NSIS con licencia y accesos directos, según tu
`package.json`):
```bash
npm run dist:win
```

Linux (AppImage + .deb):
```bash
npm run dist:linux
```

Mac (.dmg) — **debes correr esto en una Mac**, electron-builder no puede
generar el paquete de macOS desde Windows o Linux (usa herramientas
propias de Apple como `codesign` y `hdiutil`):
```bash
npm run dist:mac
```

Si no tienes una Mac a mano, alternativas: pedirle a alguien que la
compile en la suya, o automatizarlo con un runner de macOS en GitHub
Actions.

Todo lo compilado queda en `dist/`.

## 5. Sobre los íconos

Te dejé unos íconos genéricos (vinilo, con los colores ámbar/teal de tu
app) en `icon.ico`, `icon.icns` e `icon.png`, solo para que el build no
falle por archivos faltantes. Si tienes tu propio logo, reemplázalos
(mismos nombres, mismas carpetas) — idealmente cuadrados y de al menos
1024×1024 para que se vean bien en todos los tamaños.

## 6. Otras cosas a tener en cuenta

- La app sigue dependiendo de **internet y Firebase** (Auth + Firestore).
  Empaquetarla no la vuelve offline — le da ventana, ícono e instalador
  propios. La persistencia offline que ya tenía el HTML sigue funcionando
  igual.
- `main.js` ya incluye `backgroundThrottling: false`, necesario para que
  la sincronización con Firestore no se corte mientras la ventana queda
  tapada por el navegador durante el login.
- Los scripts `android:*` que trae tu `package.json` (Capacitor) no están
  configurados en este proyecto — si quieres la versión Android, es un
  paso aparte (crear el proyecto de Capacitor, `cap add android`, etc.).
- Si compartes esta app, recuerda la nota original del HTML sobre las
  credenciales de Firebase: comparten tu cuota gratuita salvo que cada
  quien tenga su propio proyecto.
