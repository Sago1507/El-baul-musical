# Android (Capacitor)

La fuente web de la aplicación sigue siendo `renderer/El-Baul-Musical.html`.
Antes de cada sincronización, `npm run android:prepare` genera
`android-web/index.html` para Capacitor. No edites ese archivo generado.

## Configurar Firebase y Google

1. En Firebase Console, abre el mismo proyecto que usa la aplicación.
2. Agrega una aplicación Android con el identificador de paquete
   `com.sago.elbaulmusical`.
3. Descarga `google-services.json` y colócalo en
   `android/app/google-services.json` (no lo subas a un repositorio público).
4. En Google Cloud Console, agrega las huellas SHA-1 de tus certificados de
   depuración y de publicación a esa aplicación Android. Para la compilación
   de depuración se puede consultar con `gradlew signingReport` desde
   `android`.
5. Confirma que el proveedor Google está habilitado en Firebase Authentication.

El inicio de sesión de Android usa el plugin nativo de Firebase. Electron
mantiene su inicio de sesión mediante navegador del sistema y el navegador
web continúa usando su popup de Firebase.

## Abrir y generar

```powershell
npm run android:sync
npm run android:open
```

Android Studio abrirá la carpeta `android`. Espera a que termine la
sincronización de Gradle, selecciona un emulador o teléfono y pulsa Run.

Para generar un APK de pruebas desde la terminal:

```powershell
npm run android:apk
```

El APK queda en `android/app/build/outputs/apk/debug/app-debug.apk`.

Después de modificar el HTML de `renderer`, ejecuta de nuevo `npm run
android:sync` antes de compilar o ejecutar desde Android Studio.
