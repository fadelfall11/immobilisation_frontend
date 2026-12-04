import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { TableComponent, ModalComponent, BtnComponent, AlertComponent, StatCardComponent } from '../../shared/components/ui/ui.components';

const TYPES_SORTIE = ['VENTE', 'REBUT', 'DEMANTELEMENT', 'DON'];

function badge(text: string, color: string) {
  const colors: Record<string, string> = {
    green: 'color:var(--green);background:rgba(52,211,153,0.1);border:1px solid rgba(52,211,153,0.2)',
    red:   'color:var(--red);background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.2)',
    amber: 'color:var(--amber);background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.2)',
    blue:  'color:var(--blue-bright);background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2)',
    default:'color:var(--text-3);background:rgba(255,255,255,0.05);border:1px solid var(--border-1)',
  };
  const s = colors[color] || colors['default'];
  return `<span style="display:inline-flex;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:800;${s}">${text}</span>`;
}

@Component({
  selector: 'app-cessions',
  standalone: true,
  imports: [CommonModule, FormsModule, TableComponent, ModalComponent, BtnComponent, AlertComponent, StatCardComponent],
  template: `
    <div class="page-shell">
      <section class="page-hero page-in">
        <div class="page-hero-inner">
          <div class="page-hero-copy">
            <div class="page-kicker">Sorties d'actifs</div>
            <h1 class="page-title">Cessions & sorties</h1>
            <p class="page-subtitle">Suivez les cessions, rebuts, dons et sinistres avec une lecture plus exécutive des impacts financiers.</p>
          </div>
          <ui-btn size="lg" (click)="showCreate.set(true)" [extraStyle]="{borderRadius:'16px'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="16" height="16"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
            Nouvelle sortie
          </ui-btn>
        </div>
      </section>

      <ui-alert *ngIf="success()" type="success" style="margin-bottom:24px">{{success()}}</ui-alert>
      <ui-alert *ngIf="loadError()" type="error" style="margin-bottom:24px">{{loadError()}}</ui-alert>

      <div class="pro-grid-3" style="margin-bottom:32px">
        <ui-stat-card [accent]="true" label="Total cessions" [value]="data().length" [loading]="loading()"></ui-stat-card>
        <ui-stat-card label="Produits de cession" [value]="fmtCFA(totalPrix())" [loading]="loading()"></ui-stat-card>
        <ui-stat-card label="Gain / Perte net" [value]="fmtCFA(totalGainPerte())" [loading]="loading()"></ui-stat-card>
      </div>

      <div class="section-card">
        <ui-table [columns]="columns" [data]="data()" [loading]="loading()"
          emptyIcon="📤" emptyTitle="Aucune cession enregistrée"></ui-table>
      </div>

      <!-- MODAL CREATE -->
      <ui-modal [open]="showCreate()" (close)="showCreate.set(false);createError.set('')" title="Enregistrer une sortie d'actif" [width]="680">
        <div style="display:flex;flex-direction:column;gap:20px">
          <ui-alert *ngIf="createError()" type="error">{{createError()}}</ui-alert>

          <div style="display:flex;flex-direction:column;gap:8px">
            <label style="font-size:12px;font-weight:700;color:var(--text-3)">Immobilisation *</label>
            <select [(ngModel)]="form.immobilisationId"
              style="padding:12px 16px;border-radius:var(--r-sm);font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)">
              <option value="">Sélectionner un actif…</option>
              <option *ngFor="let i of immobils()" [value]="i.id">{{i.codeFull}} – {{i.libelle}}</option>
            </select>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
            <div style="display:flex;flex-direction:column;gap:8px">
              <label style="font-size:12px;font-weight:700;color:var(--text-3)">Type de sortie *</label>
              <select [(ngModel)]="form.typeSortie"
                style="padding:12px 16px;border-radius:var(--r-sm);font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)">
                <option value="">Choisir…</option>
                <option *ngFor="let t of types" [value]="t">{{t.replace('_',' ')}}</option>
              </select>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <label style="font-size:12px;font-weight:700;color:var(--text-3)">Date de cession *</label>
              <input type="date" [max]="today" [(ngModel)]="form.dateCession"
                style="padding:12px 16px;border-radius:var(--r-sm);font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)"/>
            </div>
          </div>

          <div class="pro-field">
            <label style="font-size:12px;font-weight:700;color:var(--text-3)">Prix de cession (XOF)</label>
            <input type="number" min="0" step="0.01" placeholder="0" [(ngModel)]="form.prixCession"
              style="padding:12px 16px;border-radius:var(--r-sm);font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)"/>
          </div>
          <div style="font-size:12px;color:var(--text-3)">La VNC et le gain/perte sont calculés par le backend à partir du plan d'amortissement validé.</div>

          <div style="display:flex;flex-direction:column;gap:8px">
            <label style="font-size:12px;font-weight:700;color:var(--text-3)">Motif / Commentaire</label>
            <input placeholder="Raison de la sortie d'actif…" [(ngModel)]="form.motif"
              style="padding:12px 16px;border-radius:var(--r-sm);font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)"/>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px">
            <label style="font-size:12px;font-weight:700;color:var(--text-3)">Référence document</label>
            <input placeholder="N° contrat, acte de cession…" [(ngModel)]="form.documentRef"
              style="padding:12px 16px;border-radius:var(--r-sm);font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)"/>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;padding-top:12px;border-top:1px solid var(--border-1)">
            <ui-btn variant="ghost" (click)="showCreate.set(false);createError.set('')">Annuler</ui-btn>
            <ui-btn (click)="create()" [loading]="creating()" [disabled]="creating() || !form.immobilisationId || !form.typeSortie || !form.dateCession || form.dateCession > today">Confirmer</ui-btn>
          </div>
        </div>
      </ui-modal>
    </div>
  `
})
export class CessionsComponent implements OnInit {
  data = signal<any[]>([]);
  immobils = signal<any[]>([]);
  loading = signal(true);
  showCreate = signal(false);
  creating = signal(false);
  createError = signal('');
  success = signal('');
  loadError = signal('');
  types = TYPES_SORTIE;
  today = new Date().toISOString().slice(0, 10);
  form = { immobilisationId: '', typeSortie: '', dateCession: this.today, prixCession: '', motif: '', documentRef: '' };

  totalPrix = () => this.data().reduce((s, c) => s + (parseFloat(c.prixCession) || 0), 0);
  totalGainPerte = () => this.data().reduce((s, c) => s + (parseFloat(c.gainPerte) || 0), 0);

  columns = [
    { key: 'immobilisationCode', label: 'Code actif', renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12.5px;color:var(--blue-bright)">${v || '—'}</span>` },
    { key: 'immobilisationLibelle', label: 'Libellé', render: (v: any) => v || '—' },
    { key: 'typeSortie', label: 'Type', renderHtml: (v: any) => {
        const c = v === 'VENTE' ? 'blue' : v === 'DON' ? 'green' : 'amber';
        return badge(v?.replace('_', ' ') || '—', c);
      }
    },
    { key: 'dateCession', label: 'Date', render: (v: any) => v ? new Date(v).toLocaleDateString('fr-FR') : '—' },
    { key: 'vncCession', label: 'VNC', render: (v: any) => v != null ? Number(v).toLocaleString('fr-FR') + ' XOF' : '—' },
    { key: 'prixCession', label: 'Prix cession', renderHtml: (v: any) => `<span style="font-weight:700;color:var(--green)">${v != null ? Number(v).toLocaleString('fr-FR') + ' XOF' : '—'}</span>` },
    { key: 'gainPerte', label: 'Gain / Perte', renderHtml: (v: any) => {
        const n = Number(v); const c = n >= 0 ? 'var(--green)' : 'var(--red)';
        return v != null ? `<span style="font-weight:800;color:${c}">${n >= 0 ? '+' : ''}${n.toLocaleString('fr-FR')} XOF</span>` : '—';
      }
    },
    { key: 'motif', label: 'Motif', render: (v: any) => v || '—' },
  ];

  constructor(private api: ApiService) {}

  ngOnInit() {
    Promise.all([
      this.api.getCessions(),
      this.api.getImmobilisations(),
    ]).then(([cessions, assets]) => {
      const savedCessions = this.api.extractList(cessions);
      this.data.set(savedCessions);
      const cededIds = new Set(savedCessions.map(c => c.immobilisationId));
      this.immobils.set(this.api.extractList(assets)
        .filter(asset => asset.etat !== 'CEDE' && !cededIds.has(asset.id)));
    }).catch((error: Error) => {
      this.loadError.set(error.message);
    }).finally(() => this.loading.set(false));
  }

  async create() {
    this.creating.set(true); this.createError.set('');
    try {
      await this.api.createCession({
        immobilisationId: parseInt(this.form.immobilisationId),
        typeSortie: this.form.typeSortie,
        dateCession: this.form.dateCession,
        prixCession: this.form.prixCession ? parseFloat(this.form.prixCession) : null,
        motif: this.form.motif,
        documentRef: this.form.documentRef,
      });
      this.showCreate.set(false);
      this.form = { immobilisationId: '', typeSortie: '', dateCession: this.today, prixCession: '', motif: '', documentRef: '' };
      this.success.set('Cession enregistrée avec succès');
      const r = await this.api.getCessions();
      const savedCessions = this.api.extractList(r);
      this.data.set(savedCessions);
      const cededIds = new Set(savedCessions.map(c => c.immobilisationId));
      this.immobils.update(assets => assets.filter(asset => !cededIds.has(asset.id)));
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) { this.createError.set(e.message || 'Erreur'); }
    finally { this.creating.set(false); }
  }

  fmtCFA(v: any) { return v != null ? Number(v).toLocaleString('fr-FR') + ' XOF' : '—'; }
}
