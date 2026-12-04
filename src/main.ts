import 'zone.js';

import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

function showBootstrapError(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  const root = document.querySelector('app-root');
  const html = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#030712;color:#fecaca;font-family:system-ui,sans-serif;">
      <div style="max-width:520px;padding:28px;border-radius:16px;border:1px solid rgba(248,113,113,0.35);background:rgba(24,24,27,0.9)">
        <h1 style="font-size:18px;margin-bottom:12px;color:#f9fafb">Impossible de démarrer l’application</h1>
        <p style="font-size:14px;line-height:1.5;color:#fca5a5;margin-bottom:16px">${msg.replace(/</g, '&lt;')}</p>
        <p style="font-size:13px;color:#9ca3af">Ouvrez la console du navigateur (F12) pour le détail technique.</p>
      </div>
    </div>`;
  if (root) root.innerHTML = html;
  else document.body.innerHTML = html;
}

bootstrapApplication(App, appConfig).catch(err => {
  console.error(err);
  showBootstrapError(err);
});
