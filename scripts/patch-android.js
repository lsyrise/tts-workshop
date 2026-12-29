const fs = require('fs');
const path = require('path');
const { LAUNCHER_PNG, FOREGROUND_PNG } = require('./icon-assets');

const root = path.resolve(__dirname, '..', 'android');
const manifestPath = path.join(root, 'app/src/main/AndroidManifest.xml');

let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('android.intent.action.TTS_SERVICE')) {
  manifest = manifest.replace(
    '    <!-- Permissions -->',
    '    <queries>\n' +
    '        <intent>\n' +
    '            <action android:name="android.intent.action.TTS_SERVICE" />\n' +
    '        </intent>\n' +
    '    </queries>\n\n' +
    '    <!-- Permissions -->'
  );
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

const launcher = Buffer.from(LAUNCHER_PNG, 'base64');
const foreground = Buffer.from(FOREGROUND_PNG, 'base64');
for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
  const dir = path.join(root, 'app/src/main/res', 'mipmap-' + d);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'ic_launcher.png'), launcher);
  fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), launcher);
  fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), foreground);
}

const adaptiveDir = path.join(root, 'app/src/main/res/mipmap-anydpi-v26');
fs.mkdirSync(adaptiveDir, { recursive: true });
for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
  fs.writeFileSync(path.join(adaptiveDir, name),
    '<?xml version="1.0" encoding="utf-8"?>\n' +
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n' +
    '    <background android:drawable="@color/ic_launcher_background"/>\n' +
    '    <foreground android:drawable="@mipmap/ic_launcher"/>\n' +
    '</adaptive-icon>\n'
  );
}

console.log('Android manifest 与图标补丁完成');
