// يبني نسخة ملف واحد: HTML فيه كل الـCSS والـJS والخطوط جواه، وتشتغل offline بالدبل كليك
import fs from 'fs';
import path from 'path';

const root = path.dirname(new URL(import.meta.url).pathname);
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const b64 = (f, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, f)).toString('base64');

const MIME = { woff: 'font/woff', woff2: 'font/woff2', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml' };

function inlineCss(file) {
  let css = read(file);
  css = css.replace(/url\(["']?([^"')]+)["']?\)/g, (m, url) => {
    if (/^(data:|https?:)/.test(url)) return m;
    const p = path.join(root, url);
    if (!fs.existsSync(p)) { console.warn('MISSING asset', url); return m; }
    const ext = url.split('.').pop().toLowerCase();
    return 'url("' + b64(url, MIME[ext] || 'application/octet-stream') + '")';
  });
  return css;
}

let html = read('index.html');

// CSS داخلي
const cssFiles = ['fonts.css', 'theme.css', 'style.css'];
html = html.replace(/<link rel="stylesheet" href="[^"]+">\s*/g, '');
html = html.replace('</head>', () => '<style>\n' + cssFiles.map(inlineCss).join('\n') + '\n</style>\n</head>');

// المانيفست والأيقونة
html = html.replace(/<link rel="manifest"[^>]*>\s*/g, '');
html = html.replace(/<link rel="icon"[^>]*>/, () => '<link rel="icon" href="' + b64('icon.svg', MIME.svg) + '">');

// JS داخلي
const jsFiles = ['vendor/xlsx.full.min.js', 'vendor/qrcode.min.js', 'core.js', 'excel.js', 'views.js', 'print.js', 'auth.js'];
html = html.replace(/<script src="[^"]+"><\/script>\s*/g, '');
const js = jsFiles.map(f => '/* ===== ' + f + ' ===== */\n' + read(f)).join('\n;\n').replace(/<\/script/gi, '<\\/script');
html = html.replace('<script>\nApp.start();', () => '<script>\n' + js + '\n;\nApp.start();');
// من غير service worker في نسخة الملف الواحد
html = html.replace(/if \("serviceWorker" in navigator\)[^\n]*\n?/, '');

const out = path.join(root, 'dist');
fs.mkdirSync(out, { recursive: true });
const dest = path.join(out, 'exam-control.html');
fs.writeFileSync(dest, html, 'utf8');
console.log(JSON.stringify({ file: dest, bytes: fs.statSync(dest).size, kb: Math.round(fs.statSync(dest).size / 1024) }));
