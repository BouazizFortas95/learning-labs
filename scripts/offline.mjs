/**
 * Puts the built app into a folder that works on a Windows computer without internet and without installing anything.
 *
 *   npm run offline     builds the app, then writes offline-copy/<Arabic name>/ and a .zip of it
 *
 * The program in it is compiled from offline/Program.cs with the C# compiler that is part of Windows.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => join(ROOT, ...p), stop = (why) => { console.error(why); process.exit(1); };
const { version } = JSON.parse(readFileSync(at('package.json'), 'utf8')), labs = JSON.parse(readFileSync(at('src/labs.json'), 'utf8'));
const WIN = process.env.SystemRoot ?? '', csc = join(WIN, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'), shell = join(WIN, 'System32/WindowsPowerShell/v1.0/powershell.exe');
const run = (cmd, args, env) => { const r = spawnSync(cmd, args, { encoding: 'utf8', env: { ...process.env, ...env } }); if (r.status !== 0) stop(`${cmd}\n${r.stdout}${r.stderr}`); };

if (process.platform !== 'win32' || !existsSync(csc)) stop('The offline copy is a Windows program and can only be made on Windows.');
const missing = labs.filter((l) => !existsSync(at('dist/games', l.id, 'index.html'))).map((l) => l.id); if (missing.length) stop(`Not built yet: ${missing.join(', ')}. Run "npm run games" and "npm run build" first.`);

const NAME = 'مختبرات التعلّم', out = at('offline-copy'), box = join(out, NAME), tmp = mkdtempSync(join(tmpdir(), 'labs-'));
rmSync(out, { recursive: true, force: true }); mkdirSync(box, { recursive: true });

writeFileSync(join(tmp, 'Program.cs'), readFileSync(at('offline/Program.cs'), 'utf8').replace('"0.0.0.0"', `"${version}.0"`));
run(csc, ['/nologo', '/target:winexe', '/optimize+', '/codepage:65001', `/out:${join(tmp, 'LearningLabs.exe')}`, `/win32icon:${at('offline/icon.ico')}`, `/win32manifest:${at('offline/app.manifest')}`, '/r:System.Drawing.dll', '/r:System.Windows.Forms.dll', join(tmp, 'Program.cs')]);
copyFileSync(join(tmp, 'LearningLabs.exe'), join(box, 'ابدأ.exe')); rmSync(tmp, { recursive: true, force: true });

cpSync(at('dist'), join(box, 'files'), { recursive: true });
// This copy is for an Arabic class, while the browsers of a school are often set to another language. The button for the language works as always.
const page = join(box, 'files/index.html'), html = readFileSync(page, 'utf8'), first = `<script>try { localStorage.getItem('learning-labs') || localStorage.setItem('learning-labs', '{"lang":"ar"}') } catch {}</script>`;
if (!html.includes('<title>')) stop('dist/index.html has no title to put the language in front of.'); writeFileSync(page, html.replace('<title>', `${first}\n    <title>`));

writeFileSync(join(box, 'دليل الأستاذ.html'), readFileSync(at('offline/guide.html'), 'utf8').replaceAll('{version}', version));
copyFileSync(at('LICENSE'), join(box, 'LICENSE.txt'));

const zip = join(out, `learning-labs-offline-${version}.zip`);
run(shell, ['-NoProfile', '-Command', '[AppContext]::SetSwitch("Switch.System.IO.Compression.ZipFile.UseBackslash", $false); Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory($env:BOX, $env:ZIP, "Optimal", $true, [Text.Encoding]::UTF8)'], { BOX: box, ZIP: zip });
console.log(`${box}\n${zip} (${(statSync(zip).size / 1e6).toFixed(1)} MB)`);
