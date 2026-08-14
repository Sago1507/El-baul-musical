# El Baúl Musical — Guía para hacer tu propia versión

## 0. Qué es este documento

Este archivo **no** es un manual de uso de "El Baúl Musical" como app terminada.
Es una guía técnica para cualquier persona que quiera **tomar este proyecto como
base y montar su propia versión**, con su propio backend, sus propias
credenciales y control total sobre sus datos.

El proyecto está publicado bajo licencia **PolyForm Noncommercial 1.0.0**
(ver `LICENSE.txt`): puedes usarlo, copiarlo y modificarlo libremente para
fines no comerciales, siempre conservando el aviso de copyright original.

Está pensado para tres formas de uso:

| Forma | Archivo de entrada | Para qué sirve |
|---|---|---|
| Web | `El-Baul-Musical.html` (servido con Firebase Hosting) | Usarlo desde cualquier navegador |
| Escritorio (Windows/Mac/Linux) | proyecto Electron (`main.js`, `preload.js`, etc.) | Instalador nativo, ícono y ventana propia |
| Android | proyecto Capacitor (`capacitor.config.ts`, carpeta `android/`) | APK instalable en el teléfono |

Las tres comparten el mismo HTML de un solo archivo como fuente de verdad.

---

## 1. Antes de empezar: por qué NO debes usar las credenciales originales

Dentro de `El-Baul-Musical.html` hay un bloque `firebaseConfig` que pertenece
al proyecto de Firebase personal del autor original, en la capa gratuita
("Spark plan"). Ese plan tiene cuota limitada y compartida.

**Si generas tu propia versión, tienes que reemplazar esas credenciales por
las de tu propio proyecto de Firebase.** Esto no es solo cortesía: es lo que
te da control real sobre tus propios datos. Mientras uses credenciales
ajenas, tu información vive en un proyecto que no administras tú.

Sobre el uso de los datos: la app, tal como está diseñada, **no envía tu
información a ningún servidor del autor ni a terceros**. Todo lo que subes
(álbumes, portadas, notas) viaja únicamente entre tu navegador/app y el
proyecto de Firebase que tú mismo configures — el autor original no tiene
acceso a esos datos salvo que sigas usando su proyecto compartido, y aun así
solo se almacenan ahí, sin ningún tipo de recolección, análisis ni reventa.
La recomendación de crear tu propio proyecto de Firebase es precisamente
para que esa separación quede garantizada por diseño y no dependa de la
buena fe de nadie.

---

## 2. Paso a paso: crear tu propio proyecto de Firebase

1. Entra a [https://console.firebase.google.com](https://console.firebase.google.com)
   con tu cuenta de Google y crea un proyecto nuevo (el nombre no importa,
   puede ser distinto al del autor original).
2. En el menú lateral, entra a **Compilación → Authentication**:
   - Pestaña "Sign-in method" → habilita el proveedor **Google**.
   - No hace falta configurar nada más para empezar (dominio autorizado
     `localhost` ya viene habilitado por defecto en todo proyecto nuevo).
3. En el menú lateral, entra a **Compilación → Firestore Database**:
   - Crea la base de datos (modo producción).
   - Elige la región más cercana a tus usuarios.
4. Configura las **reglas de seguridad** de Firestore (pestaña "Reglas"),
   para que cada usuario solo pueda leer/escribir sus propios documentos.
   La app guarda cada álbum en la ruta `users/{uid}/albums/{albumId}`, así
   que las reglas mínimas son:

   ```
   match /users/{uid}/albums/{albumId} {
     allow read, write: if request.auth != null && request.auth.uid == uid;
   }
   ```

   Si además quieres que funcione la opción "Compartir álbum" (enlaces de
   solo lectura sin necesidad de iniciar sesión), añade también:

   ```
   match /publicShares/{albumId} {
     allow read: if true;
     allow write: if request.auth != null;
   }
   ```

5. Ve a **Configuración del proyecto → Tus apps** y registra una app web
   (ícono `</>`). Ahí Firebase te entrega tu propio objeto `firebaseConfig`
   (con tu `apiKey`, `authDomain`, `projectId`, etc.).
6. En `El-Baul-Musical.html`, busca el bloque `const firebaseConfig = {...}`
   cerca del inicio del `<script type="module">` y reemplázalo completo por
   el que te entregó tu proyecto.

A partir de aquí, esa copia del HTML ya es autosuficiente: cualquiera que la
abra (web, Electron o Android) usará tu Firebase, no el del autor.

> Nota sobre el `apiKey` de Firebase: no es un secreto en el sentido
> estricto — está pensado para viajar dentro del código del cliente. Lo que
> realmente protege tus datos son las **reglas de seguridad de Firestore**
> del paso 4, no ocultar esta clave.

---

## 3. Inicio de sesión: cómo funciona en cada plataforma

- **Web:** usa `signInWithPopup` de Firebase Auth directamente en el
  navegador. No requiere configuración adicional aparte de habilitar el
  proveedor Google (paso 2 de arriba).
- **Escritorio (Electron):** el botón "Continuar con Google" abre el
  **navegador del sistema**, no un popup dentro de la app (esto es
  intencional: Google restringe los popups embebidos en apps de
  escritorio). Para esto necesitas credenciales de OAuth separadas:
  1. Ve a [https://console.cloud.google.com/apis/credentials](https://console.cloud.google.com/apis/credentials),
     dentro del mismo proyecto de Google Cloud que tu Firebase.
  2. Configura la "Pantalla de consentimiento de OAuth" (tipo "External"; en
     modo prueba basta con agregarte como "test user").
  3. "Crear credenciales" → "ID de cliente de OAuth" → tipo
     **"Aplicación de escritorio"** (no "Aplicación web": ese tipo no
     admite el flujo con redirección a `http://127.0.0.1` que usa
     `main.js`).
  4. Copia el `Client ID` y el `Client secret` en `google-oauth-config.js`.
     Google exige un "client secret" también para clientes de escritorio,
     pero no se considera confidencial en este tipo de apps: queda
     embebido en la aplicación instalada, es el comportamiento esperado
     del estándar (RFC 8252).
- **Android (Capacitor):** usa el plugin nativo `@capacitor-firebase/authentication`,
  que habla directo con Firebase Auth sin pasar por un navegador externo.
  Necesita:
  1. Registrar una app Android en tu proyecto de Firebase con el
     identificador de paquete que definas (por defecto
     `com.sago.elbaulmusical`; cámbialo por el tuyo en
     `capacitor.config.ts` y en Android Studio si haces tu propia versión).
  2. Descargar `google-services.json` desde Firebase y colocarlo en
     `android/app/google-services.json`. **Este archivo no debe subirse a
     un repositorio público** — ver sección 5.
  3. Agregar en Google Cloud Console las huellas SHA-1 de tus certificados
     de depuración y de publicación a esa app Android (se obtienen con
     `gradlew signingReport` desde la carpeta `android`).

En los tres casos, cada usuario que inicia sesión con Google solo puede ver
y modificar sus propios álbumes, gracias a las reglas de Firestore del
paso 4 de la sección anterior.

---

## 4. Administrar tus propios datos

Si haces tu propia versión con tu propio proyecto de Firebase:

- Tus datos (álbumes, metadatos, portadas) quedan en **tu** Firestore, bajo
  tu control total. Puedes verlos, exportarlos o borrarlos en cualquier
  momento desde la consola de Firebase.
- Puedes borrar la cuenta o los datos de un usuario específico eliminando
  su nodo `users/{uid}` desde la consola de Firestore.
- Si en algún momento quieres dejar de depender de Firebase por completo,
  la app también guarda todo localmente en el navegador vía **IndexedDB**
  (persistencia offline), así que sigue funcionando sin conexión aunque el
  proyecto de Firebase deje de estar disponible temporalmente — pero eso no
  reemplaza tener tu propio backend si vas a distribuir la app a más
  personas.

---

## 5. Claves de acceso: qué compartir y qué no

| Archivo / dato | ¿Se puede compartir o subir a un repo público? |
|---|---|
| `firebaseConfig` (dentro del HTML) | Sí, no es secreto — protégelo con reglas de Firestore, no ocultándolo |
| `google-oauth-config.js` (CLIENT_ID/CLIENT_SECRET de escritorio) | No lo subas a un repositorio público; agrégalo a `.gitignore` (ver `_gitignore`) |
| `android/app/google-services.json` | No lo subas a un repositorio público |
| Certificados de firma de Android (`.jks`/`.keystore`) | Nunca los subas a ningún repositorio, ni público ni privado |

En resumen: lo que identifica tu proyecto (`firebaseConfig`) puede viajar
dentro del código porque está protegido por las reglas de seguridad; lo que
identifica *tu aplicación cliente* ante Google (client secret, certificados
de firma) debe quedarse fuera del control de versiones.

---

## 6. Android Studio: qué necesitas

1. Instala **Android Studio** (incluye el SDK de Android) y **Node.js 18+**.
2. Desde la carpeta del proyecto:
   ```bash
   npm install
   npm run android:prepare   # genera android-web/ a partir del HTML
   npm run android:add       # crea la carpeta android/ con Capacitor
   ```
3. Coloca `google-services.json` en `android/app/` (ver sección 3).
4. Para abrir el proyecto en el IDE:
   ```bash
   npm run android:open
   ```
   Android Studio abrirá la carpeta `android`. Espera a que termine la
   sincronización de Gradle, elige un emulador o un teléfono conectado y
   pulsa "Run".
5. Para generar un APK de pruebas sin abrir el IDE:
   ```bash
   npm run android:apk
   ```
   El archivo queda en `android/app/build/outputs/apk/debug/app-debug.apk`.

Cada vez que modifiques `El-Baul-Musical.html`, vuelve a correr
`npm run android:sync` antes de compilar o ejecutar desde Android Studio,
para que el cambio se refleje en la app.

---

## 7. Uso normal de la app y copias de seguridad

Una vez configurada con tus propias credenciales, la app puede usarse con
total normalidad — no hay ninguna limitación funcional respecto a la
versión original del autor.

Aun así, **se recomienda mantener el hábito de hacer copias de seguridad
con frecuencia**, usando la opción "Exportar copia" incluida en la propia
app. Esto aplica sin importar si usas Firestore, la persistencia offline
por IndexedDB, o ambas: ninguna base de datos —propia o de terceros— sustituye
tener tu colección respaldada en un archivo bajo tu control. Un buen hábito
es exportar después de cada sesión en la que agregues o edites varios
álbumes.

---

## 8. Resumen rápido para alguien que empieza desde cero

1. Crea tu propio proyecto en Firebase (Authentication + Firestore).
2. Reemplaza `firebaseConfig` dentro del HTML.
3. Configura las reglas de seguridad de Firestore.
4. Si vas a usar la versión de escritorio: crea credenciales OAuth tipo
   "Aplicación de escritorio" y complétalas en `google-oauth-config.js`.
5. Si vas a usar la versión Android: registra la app en Firebase, descarga
   `google-services.json`, agrega las huellas SHA-1, y sigue los pasos de
   Android Studio de la sección 6.
6. Usa la app con normalidad y exporta copias de seguridad seguido.

Cualquier duda puntual sobre un paso específico, revisa también
`LEEME.md` (versión de escritorio) y `ANDROID.md` (versión Android), que
traen más detalle operativo de cada plataforma.
