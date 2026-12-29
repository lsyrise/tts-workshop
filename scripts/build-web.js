const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const localMaster = path.resolve(root, 'cat-prepositions-3d.html');
const parentMaster = path.resolve(root, '../cat-prepositions-3d.html');
const master = fs.existsSync(localMaster) ? localMaster : parentMaster;
const out = path.resolve(root, 'www/index.html');

let html = fs.readFileSync(master, 'utf8');

// 在 Three.js / 主游戏脚本之前注入安卓原生 TTS 垫片
const firstScript = html.indexOf('<script>');
if (firstScript < 0) throw new Error('找不到脚本标签');
html = html.slice(0, firstScript) + '<script src="tts-bridge.js"></script>\n' + html.slice(firstScript);

// 手机适配：口音标签不换行；禁用的重播按钮彻底隐藏
html = html.replace(
  '  .accent-row .cfg-label{align-self:center;font-size:14px;}',
  '  .accent-row .cfg-label{align-self:center;font-size:14px;white-space:nowrap;flex-shrink:0;}'
);
html = html.replace(
  '  .listen-fab:disabled{opacity:.4;pointer-events:none;animation:none;}',
  '  .listen-fab:disabled{opacity:0;pointer-events:none;animation:none;}'
);

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html, 'utf8');
console.log('生成 www/index.html (' + (html.length / 1024).toFixed(0) + ' KB)');
