// npm run dev: avvia insieme il backend Python (porta 8000) e il frontend (porta 3000, che inoltra /api al backend).
// Funziona su Windows, Mac e Linux. Ctrl+C li spegne tutti e due; se uno si ferma, si ferma anche l'altro.
// Solo il frontend: npm run dev:frontend. Solo il backend: npm run api.
import { spawn, spawnSync } from 'node:child_process';

const windows = process.platform === 'win32';
// Fuori da Windows ogni comando ha il suo gruppo di processi, così si spegne insieme ai figli (uvicorn --reload ne lancia uno).
const processi = ['api', 'dev:frontend'].map(nome =>
  spawn(`npm run ${nome}`, { shell: true, stdio: ['ignore', 'inherit', 'inherit'], detached: !windows }));

let chiuso = false;
function ferma(codice) {
  if (chiuso) return;
  chiuso = true;
  for (const { pid } of processi) {
    if (!pid) continue;
    if (windows) spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
    else try { process.kill(-pid, 'SIGTERM'); } catch { /* già spento */ }
  }
  process.exit(codice);
}

processi.forEach(p => p.on('exit', codice => ferma(codice ?? 1)));
['SIGINT', 'SIGTERM', 'SIGHUP'].forEach(s => process.on(s, () => ferma(0)));
