const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const source = path.join(projectRoot, 'renderer', 'El-Baul-Musical.html');
const outputDir = path.join(projectRoot, 'android-web');
const output = path.join(outputDir, 'index.html');

if (!fs.existsSync(source)) {
  throw new Error(`No se encontró el frontend: ${source}`);
}

fs.mkdirSync(outputDir, { recursive: true });
fs.copyFileSync(source, output);
console.log('Frontend Android preparado en android-web/index.html');
