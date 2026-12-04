import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { BtnComponent, AlertComponent } from '../../shared/components/ui/ui.components';

interface ReportDef { id: string; title: string; desc: string; icon: string; color: string; }

const REPORTS: ReportDef[] = [
  { id: 'immobilisations', title: 'Parc Immobilisé Complet', desc: "État global de tous les actifs avec valeurs et localisation.", icon: '📦', color: 'var(--blue)' },
  { id: 'amortissements', title: 'Tableau d\'Amortissements', desc: "Dotations par actif, VNC et historique complet.", icon: '📊', color: 'var(--indigo)' },
];

@Component({
  selector: 'app-rapports',
  standalone: true,
  imports: [CommonModule, BtnComponent, AlertComponent],
  template: `
    <div class="page-shell">
      <section class="page-hero page-in">
        <div class="page-hero-inner">
          <div class="page-hero-copy">
            <div class="page-kicker">Direction financiere</div>
            <h1 class="page-title">Rapports & exports</h1>
            <p class="page-subtitle">Générez en un clic des supports propres pour la direction, l’audit et les opérations, dans une présentation plus premium.</p>
          </div>
          <div class="hero-metrics">
            <div class="hero-metric">
              <div class="hero-metric-label">Formats</div>
              <div class="hero-metric-value">PDF</div>
              <div class="hero-metric-sub">Diffusion rapide</div>
            </div>
            <div class="hero-metric">
              <div class="hero-metric-label">Rapports</div>
              <div class="hero-metric-value">{{reports.length}}</div>
              <div class="hero-metric-sub">Modeles disponibles</div>
            </div>
          </div>
        </div>
      </section>

      <ui-alert *ngIf="success()" type="success" style="margin-bottom:24px">{{success()}}</ui-alert>
      <ui-alert *ngIf="error()" type="error" style="margin-bottom:24px">{{error()}}</ui-alert>

      <!-- Main export cards -->
      <div class="pro-grid-2" style="margin-bottom:40px;gap:28px">
        <ng-container *ngFor="let r of reports">
          <div class="section-card" style="padding:32px;transition:all 0.3s var(--ease);position:relative"
            (mouseenter)="$any($event.currentTarget).style.transform='translateY(-4px)'"
            (mouseleave)="$any($event.currentTarget).style.transform=''">
            <div style="position:absolute;top:-40px;right:-40px;width:120px;height:120px;border-radius:50%;opacity:0.06"
              [style.background]="r.color"></div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px">
              <div style="font-size:36px">{{r.icon}}</div>
              <span style="font-size:11px;font-weight:800;color:var(--blue-bright);background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2);padding:4px 10px;border-radius:99px;letter-spacing:0.05em">PDF</span>
            </div>
            <h3 style="font-size:18px;font-weight:800;margin-bottom:8px;color:var(--text-1)">{{r.title}}</h3>
            <p style="font-size:13px;color:var(--text-3);line-height:1.6;margin-bottom:24px">{{r.desc}}</p>
            <ui-btn [loading]="downloading()[r.id]" (click)="download(r.id)"
              [extraStyle]="{width:'100%',justifyContent:'center',borderRadius:'14px',padding:'12px 20px'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16" style="margin-right:8px">
                <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M12 12V3m0 9l4-4m-4 4l-4-4" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              {{downloading()[r.id] ? 'Génération…' : 'Télécharger PDF'}}
            </ui-btn>
          </div>
        </ng-container>
      </div>

      <!-- Info banner -->
      <div class="toolbar-card" style="background:rgba(99,102,241,0.05);border-color:rgba(99,102,241,0.15)">
        <div style="display:flex;align-items:center;gap:16px">
          <div style="width:44px;height:44px;background:linear-gradient(135deg,var(--blue),var(--indigo));border-radius:12px;display:grid;place-items:center;flex-shrink:0">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" width="22" height="22">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 8v4m0 4h.01" stroke-linecap="round"/>
            </svg>
          </div>
          <div>
            <div style="font-size:14px;font-weight:700;color:var(--text-1);margin-bottom:4px">Rapports conformes SYSCOHADA</div>
            <div style="font-size:13px;color:var(--text-3);line-height:1.5">Tous les rapports sont générés selon les normes SYSCOHADA Révisé et incluent les données en temps réel de votre parc immobilisé.</div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class RapportsComponent {
  reports = REPORTS;
  downloading = signal<Record<string, boolean>>({});
  success = signal('');
  error = signal('');

  constructor(private api: ApiService) {}

  async download(id: string) {
    this.downloading.update(d => ({ ...d, [id]: true }));
    this.error.set('');
    try {
      const blob = await this.api.exportImmobilisationsPdf();
      const url = URL.createObjectURL(blob as Blob);
      const a = document.createElement('a');
      a.href = url; a.download = `rapport-${id}-${new Date().toISOString().slice(0,10)}.pdf`; a.click();
      URL.revokeObjectURL(url);
      this.success.set('Rapport téléchargé avec succès !');
      setTimeout(() => this.success.set(''), 4000);
    } catch { this.error.set('La génération du rapport a échoué. Vérifiez que le serveur est disponible.'); setTimeout(() => this.error.set(''), 5000); }
    finally { this.downloading.update(d => ({ ...d, [id]: false })); }
  }
}
