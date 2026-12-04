import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { DataTableComponent } from '../../shared/components/ui/ui.components';

function typeColor(t: string) {
  if (!t) return 'default';
  const l = t.toLowerCase();
  if (l === 'scan') return 'green';
  if (l === 'transfert') return 'blue';
  if (l === 'cession') return 'amber';
  if (l.includes('rebut')) return 'red';
  return 'default';
}
const COLORS: Record<string, string> = {
  green: 'color:var(--green);background:var(--green-soft);border:1px solid var(--green-border)',
  blue:  'color:var(--blue);background:var(--blue-soft);border:1px solid var(--border)',
  amber: 'color:var(--amber);background:var(--amber-soft);border:1px solid var(--amber-border)',
  red:   'color:var(--red);background:var(--red-soft);border:1px solid var(--red-border)',
  default: 'color:var(--text-3);background:var(--surface-2);border:1px solid var(--border)',
};
function badge(text: string, color: string) {
  const s = COLORS[color] || COLORS['default'];
  return `<span style="display:inline-flex;align-items:center;padding:2px 10px;border-radius:99px;font-size:11px;font-weight:600;${s}">${text}</span>`;
}

@Component({
  selector: 'app-mouvements',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  template: `
    <div class="page-shell page-in">
      <div class="page-header">
        <div class="page-title-group">
          <div class="page-eyebrow"><span class="page-eyebrow-dot"></span>Historique</div>
          <h1 class="page-title">Mouvements</h1>
          <p class="page-subtitle">Suivi complet des transferts, scans et cessions d'actifs.</p>
        </div>

        <div style="display:flex;align-items:center;gap:12px">
          <div class="relative min-w-[280px]">
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 text-text-4" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>
            <input placeholder="Rechercher..." [(ngModel)]="search" class="pro-input pl-9 h-9 text-text-1" />
          </div>
        </div>
      </div>

      <div class="section-card">
        <div style="padding:16px">
          <ui-data-table
            [toolbar]="false"
            [columns]="columns"
            [data]="filtered()"
            [loading]="loading()"
            [pageSizeOptions]="[10, 25, 50]"
            emptyIcon="↔️"
            emptyTitle="Aucun mouvement"
            emptyDesc="L'historique des transferts s'affichera ici."
          ></ui-data-table>
        </div>
      </div>
    </div>
  `
})
export class MouvementsComponent implements OnInit {
  data = signal<any[]>([]);
  loading = signal(true);
  search = '';

  columns = [
    { key: 'typeMouvement', label: 'Type', sortable: true, renderHtml: (v: any) => badge(v || '—', typeColor(v)) },
    { key: 'immobilisationCodeFull', label: 'Immobilisation', sortable: true, renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12px;color:var(--blue)">${v || '—'}</span>` },
    { key: 'origineGeo', label: 'Origine', sortable: true, renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12px">${v || '—'}</span>` },
    { key: 'destinationGeo', label: 'Destination', sortable: true, renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12px;color:var(--blue)">${v || '—'}</span>` },
    { key: 'commentaire', label: 'Commentaire', renderHtml: (v: any) => v ? `<span style="color:var(--text-2);font-size:13px">${v}</span>` : '—' },
    { key: 'dateMouvement', label: 'Date', sortable: true, render: (v: any) => v ? new Date(v).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—' },
  ];

  filtered = () => this.data().filter(m =>
    !this.search || [m.typeMouvement, m.origineGeo, m.destinationGeo, m.immobilisationCodeFull]
      .some((v: any) => v?.toLowerCase().includes(this.search.toLowerCase()))
  );

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getMouvements().then(r => this.data.set(this.api.extractList(r))).catch(() => this.data.set([])).finally(() => this.loading.set(false));
  }
}
