/* dev/src/ 의 조각을 한 칸 위(배포되는 폴더)로 묶음:  node build.js [빌드번호] */
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, 'src'), OUT = path.join(__dirname, '..');
const cfgPath = path.join(__dirname, 'config.json');
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
if (process.argv[2]) { cfg.build = Number(process.argv[2]); fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n'); }
const js = fs.readdirSync(SRC).filter(f => /^\d\d-.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'app.js'), "/* 항차 상황판 · 소스는 src/ 에 있어. 이 파일은 build.js 가 묶은 것 */\n(function () {\n'use strict';\nwindow.HC_CONFIG = " + JSON.stringify(cfg) + ";\n" + js + "\n})();\n");
fs.writeFileSync(path.join(OUT, 'app.css'), fs.readFileSync(path.join(SRC, 'app.css'), 'utf8'));
fs.writeFileSync(path.join(OUT, 'index.html'), fs.readFileSync(path.join(SRC, 'index.html'), 'utf8').replace(/__BUILD__/g, cfg.build));
fs.writeFileSync(path.join(OUT, 'version.json'), JSON.stringify({ build: cfg.build }) + '\n');
fs.writeFileSync(path.join(OUT, 'sw.js'), fs.readFileSync(path.join(SRC, 'sw.js'), 'utf8').replace(/__BUILD__/g, cfg.build));
for (const f of ['manifest.webmanifest', 'privacy.html', 'terms.html']) fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
console.log('build', cfg.build, 'app.js', fs.statSync(path.join(OUT, 'app.js')).size);
