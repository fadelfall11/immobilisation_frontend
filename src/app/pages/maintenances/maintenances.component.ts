import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { CardComponent, TableComponent, ModalComponent, BtnComponent, AlertComponent } from '../../shared/components/ui/ui.components';

const TYPES_MAINT = ['PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'GARANTIE', 'REVISION'];

function badge(text: string, color: string) {
  const colors: Record<string, string> = {
    green:   'color:var(--green);background:rgba(52,211,153,0.1);border:1px solid rgba(52,211,153,0.2)',
    amber:   'color:var(--amber);background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.2)',
    blue:    'color:var(--blue-bright);background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2)',
    default: 'color:var(--text-3);background:rgba(255,255,255,0.05);border:1px solid var(--border-1)',
  };
  const s = colors[color] || colors['default'];
  return `<span style="display:inline-flex;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:800;${s}">${text}</span>`;
}

@Component({
  selector: 'app-maintenances',
  standalone: true,
  imports: [CommonModule, FormsModule, CardComponent, TableComponent, ModalComponent, BtnComponent, AlertComponent],
  template: `
    <div class="page-shell">
      <div class="page-in" style="margin-bottom:32px;display:flex;align-items:center;justify-content:space-between">
        <div>
          <h1 style="font-size:28px;font-weight:900;letter-spacing:-0.03em;background:linear-gradient(135deg,var(--text-1),var(--blue-bright));-webkit-background-clip:text;-webkit-text-fill-color:transparent">Maintenances</h1>
          <p style="font-size:14px;color:var(--text-3);margin-top:4px">Suivi des interventions et entretiens préventifs</p>
        </div>
        <ui-btn size="lg" (click)="showCreate.set(true)" [extraStyle]="{borderRadius:'16px'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="16" height="16"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
          Nouvelle intervention
        </ui-btn>
      </div>

      <ui-alert *ngIf="success()" type="success" style="margin-bottom:24px">{{success()}}</ui-alert>

      <!-- Select immo to filter -->
      <div style="margin-bottom:24px;display:flex;gap:12px;align-items:center">
        <div style="display:flex;flex-direction:column;gap:6px;min-width:320px">
          <label style="font-size:11px;font-weight:700;color:var(--text-3)">FILTRER PAR ACTIF</label>
          <select [(ngModel)]="selectedImmoId" (ngModelChange)="onImmoSelect($event)"
            style="padding:10px 14px;border-radius:12px;font-size:13.5px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)">
            <option value="">Tous les actifs</option>
            <option *ngFor="let i of immobils()" [value]="i.id">{{i.codeFull}} – {{i.libelle}}</option>
          </select>
        </div>
      </div>

      <ui-card [extraStyle]="{padding:0,overflow:'hidden'}">
        <ui-table [columns]="columns" [data]="data()" [loading]="loading()"
          emptyIcon="🔧" emptyTitle="Aucune maintenance" emptyDesc="Enregistrez la première intervention"></ui-table>
      </ui-card>

      <!-- MODAL CREATE -->
      <ui-modal [open]="showCreate()" (close)="showCreate.set(false);createError.set('')"
        title="Enregistrer une intervention"
        eyebrow="Atelier maintenance"
        subtitle="Documentez chaque intervention avec le bon actif, le type d'opération, le prestataire et le cout associe."
        tone="emerald"
        visualLabel="Maintenance"
        visualTitle="Journal technique"
        visualSubtitle="Une saisie propre pour un suivi fiable des interventions"
        [showFooter]="true"
        [bodyPadding]="'26px 28px 22px'"
        [width]="620">
        <div style="display:flex;flex-direction:column;gap:20px">
          <div class="pro-grid-2" style="gap:14px">
            <div class="modal-summary-card" style="background:linear-gradient(180deg, rgba(37,99,235,0.12), rgba(37,99,235,0.04)), rgba(255,255,255,0.88);border-color:rgba(37,99,235,0.16)">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:var(--blue-bright);margin-bottom:8px">Traceabilite</div>
              <div style="font-size:14px;font-weight:800;color:var(--text-1);margin-bottom:4px">Suivi rigoureux</div>
              <div style="font-size:12.5px;color:var(--text-3)">Chaque action est rattachee a un actif pour un meilleur historique technique.</div>
            </div>
            <div class="modal-summary-card">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:var(--text-3);margin-bottom:8px">Pilotage</div>
              <div style="font-size:14px;font-weight:800;color:var(--text-1);margin-bottom:4px">Budget et prestataire</div>
              <div style="font-size:12.5px;color:var(--text-3)">Renseignez le cout et les observations pour faciliter les arbitrages.</div>
            </div>
          </div>

          <ui-alert *ngIf="createError()" type="error">{{createError()}}</ui-alert>

          <div class="pro-field">
            <label class="pro-label">Immobilisation *</label>
            <select [(ngModel)]="form.immobilisationId"
              class="pro-select">
              <option value="">Sélectionner un actif…</option>
              <option *ngFor="let i of immobils()" [value]="i.id">{{i.codeFull}} – {{i.libelle}}</option>
            </select>
          </div>

          <div class="pro-grid-2">
            <div class="pro-field">
              <label class="pro-label">Type d'intervention *</label>
              <select [(ngModel)]="form.typeMaintenance"
                class="pro-select">
                <option value="">Choisir…</option>
                <option *ngFor="let t of types" [value]="t">{{t}}</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">Date d'intervention *</label>
              <input type="date" [(ngModel)]="form.dateIntervention"
                class="pro-input"/>
            </div>
          </div>

          <div class="pro-grid-2">
            <div class="pro-field">
              <label class="pro-label">Prestataire</label>
              <input placeholder="Nom du prestataire…" [(ngModel)]="form.prestataire"
                class="pro-input"/>
            </div>
            <div class="pro-field">
              <label class="pro-label">Coût (XOF)</label>
              <input type="number" placeholder="0" [(ngModel)]="form.cout"
                class="pro-input"/>
            </div>
          </div>

          <div class="pro-field">
            <label class="pro-label">Commentaire / Observations</label>
            <textarea placeholder="Détails de l'intervention, pièces remplacées…" [(ngModel)]="form.commentaire"
              class="pro-textarea"></textarea>
          </div>

          <div modal-footer style="display:flex;gap:12px;justify-content:flex-end;width:100%">
            <ui-btn variant="ghost" (click)="showCreate.set(false);createError.set('')">Annuler</ui-btn>
            <ui-btn (click)="create()" [loading]="creating()" [disabled]="creating()||!form.immobilisationId||!form.typeMaintenance||!form.dateIntervention">Enregistrer</ui-btn>
          </div>
        </div>
      </ui-modal>
    </div>
  `
})
export class MaintenancesComponent implements OnInit {
  data = signal<any[]>([]);
  immobils = signal<any[]>([]);
  loading = signal(false);
  showCreate = signal(false);
  creating = signal(false);
  createError = signal('');
  success = signal('');
  selectedImmoId = '';
  types = TYPES_MAINT;
  form = { immobilisationId: '', typeMaintenance: '', dateIntervention: '', prestataire: '', cout: '', commentaire: '' };

  columns = [
    { key: 'immobilisationId', label: 'Actif', render: (v: any) => `Actif #${v}` },
    { key: 'typeMaintenance', label: 'Type', renderHtml: (v: any) => {
        const c = v === 'PREVENTIVE' ? 'green' : v === 'CORRECTIVE' ? 'amber' : 'blue';
        return badge(v || '—', c);
      }
    },
    { key: 'dateIntervention', label: 'Date', render: (v: any) => v ? new Date(v).toLocaleDateString('fr-FR') : '—' },
    { key: 'prestataire', label: 'Prestataire', render: (v: any) => v || '—' },
    { key: 'cout', label: 'Coût', renderHtml: (v: any) => v != null ? `<span style="font-weight:700;color:var(--amber)">${Number(v).toLocaleString('fr-FR')} XOF</span>` : '—' },
    { key: 'commentaire', label: 'Observations', render: (v: any) => v ? (v.length > 50 ? v.substring(0, 50) + '…' : v) : '—' },
  ];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getImmobilisations().then(r => this.immobils.set(this.api.extractList(r))).catch(() => {});
  }

  onImmoSelect(id: string) {
    if (!id) { this.data.set([]); return; }
    this.loading.set(true);
    this.api.getMaintenances(id)
      .then(r => this.data.set(this.api.extractList(r)))
      .catch(() => this.data.set([]))
      .finally(() => this.loading.set(false));
  }

  async create() {
    this.creating.set(true); this.createError.set('');
    try {
      await this.api.createMaintenance({
        immobilisationId: parseInt(this.form.immobilisationId),
        typeMaintenance: this.form.typeMaintenance,
        dateIntervention: this.form.dateIntervention,
        prestataire: this.form.prestataire,
        cout: this.form.cout ? parseFloat(this.form.cout) : null,
        commentaire: this.form.commentaire,
      });
      this.showCreate.set(false);
      this.form = { immobilisationId: '', typeMaintenance: '', dateIntervention: '', prestataire: '', cout: '', commentaire: '' };
      this.success.set('Intervention enregistrée avec succès');
      if (this.selectedImmoId) this.onImmoSelect(this.selectedImmoId);
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) { this.createError.set(e.message || 'Erreur'); }
    finally { this.creating.set(false); }
  }
}
