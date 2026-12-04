import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { CardComponent, TableComponent, ModalComponent, BtnComponent, AlertComponent } from '../../shared/components/ui/ui.components';

const NORMES = ['IFRS', 'PCG'];

@Component({
  selector: 'app-reevaluations',
  standalone: true,
  imports: [CommonModule, FormsModule, CardComponent, TableComponent, ModalComponent, BtnComponent, AlertComponent],
  template: `
    <div style="padding-bottom:60px">
      <div class="page-in" style="margin-bottom:32px;display:flex;align-items:center;justify-content:space-between">
        <div>
          <h1 style="font-size:28px;font-weight:900;letter-spacing:-0.03em;background:linear-gradient(to right,#fff,#94a3b8);-webkit-background-clip:text;-webkit-text-fill-color:transparent">Réévaluations d'Actifs</h1>
          <p style="font-size:14px;color:var(--text-3);margin-top:4px">Mises à jour de la valeur juste selon les normes comptables</p>
        </div>
        <ui-btn size="lg" (click)="showCreate.set(true)" [extraStyle]="{borderRadius:'16px'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="16" height="16"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
          Nouvelle réévaluation
        </ui-btn>
      </div>

      <ui-alert *ngIf="success()" type="success" style="margin-bottom:24px">{{success()}}</ui-alert>

      <ui-card [extraStyle]="{padding:0,overflow:'hidden'}">
        <ui-table [columns]="columns" [data]="data()" [loading]="loading()"
          emptyIcon="💰" emptyTitle="Aucune réévaluation" emptyDesc="Créez votre première réévaluation d'actif"></ui-table>
      </ui-card>

      <!-- MODAL -->
      <ui-modal [open]="showCreate()" (close)="showCreate.set(false);createError.set('')"
        title="Nouvelle réévaluation"
        eyebrow="Comite de valorisation"
        subtitle="Cadrez la mise a jour de valeur avec la norme appliquee, les montants compares et la justification associee."
        tone="amber"
        visualLabel="Valorisation"
        visualTitle="Decision documentee"
        visualSubtitle="Une presentation nette pour les arbitrages et la conformite"
        [showFooter]="true"
        [bodyPadding]="'26px 28px 22px'"
        [width]="640">
        <div style="display:flex;flex-direction:column;gap:20px">
          <div class="pro-grid-2" style="gap:14px">
            <div class="modal-summary-card" style="background:linear-gradient(180deg, rgba(251,191,36,0.12), rgba(251,191,36,0.04)), rgba(4,10,24,0.55);border-color:rgba(251,191,36,0.18)">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#fde68a;margin-bottom:8px">Conformite</div>
              <div style="font-size:14px;font-weight:800;color:var(--text-1);margin-bottom:4px">Norme et date</div>
              <div style="font-size:12.5px;color:var(--text-3)">Encadrez l'operation selon le referentiel comptable retenu.</div>
            </div>
            <div class="modal-summary-card">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:var(--text-3);margin-bottom:8px">Impact</div>
              <div style="font-size:14px;font-weight:800;color:var(--text-1);margin-bottom:4px">Variation de valeur</div>
              <div style="font-size:12.5px;color:var(--text-3)">Comparez l'ancienne et la nouvelle base de valorisation en toute clarte.</div>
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
              <label class="pro-label">Norme appliquée *</label>
              <select [(ngModel)]="form.normeAppliquee"
                class="pro-select">
                <option value="">Choisir…</option>
                <option *ngFor="let n of normes" [value]="n">{{n}}</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">Date de réévaluation *</label>
              <input type="date" [max]="today" [(ngModel)]="form.dateReevaluation"
                class="pro-input"/>
            </div>
          </div>

          <div class="pro-field">
            <label class="pro-label">Nouvelle valeur nette (XOF) *</label>
            <input type="number" min="0.01" step="0.01" placeholder="0" [(ngModel)]="form.nouvelleValeur"
              class="pro-input"/>
          </div>

          <div class="pro-field">
            <label class="pro-label">Commentaire</label>
            <textarea placeholder="Justification de la réévaluation…" [(ngModel)]="form.commentaire"
              class="pro-textarea"></textarea>
          </div>

          <div modal-footer style="display:flex;gap:12px;justify-content:flex-end;width:100%">
            <ui-btn variant="ghost" (click)="showCreate.set(false);createError.set('')">Annuler</ui-btn>
            <ui-btn (click)="create()" [loading]="creating()" [disabled]="creating()||isFormInvalid()">Confirmer</ui-btn>
          </div>
        </div>
      </ui-modal>
    </div>
  `
})
export class ReevaluationsComponent implements OnInit {
  data = signal<any[]>([]);
  immobils = signal<any[]>([]);
  loading = signal(true);
  showCreate = signal(false);
  creating = signal(false);
  createError = signal('');
  success = signal('');
  normes = NORMES;
  today = new Date().toISOString().slice(0, 10);
  form = { immobilisationId: '', normeAppliquee: '', dateReevaluation: this.today, nouvelleValeur: '', commentaire: '' };

  columns = [
    { key: 'immobilisationCode', label: 'Code actif', renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12.5px;color:var(--blue-bright)">${v || '—'}</span>` },
    { key: 'immobilisationLibelle', label: 'Libellé', render: (v: any) => v || '—' },
    { key: 'normeAppliquee', label: 'Norme', renderHtml: (v: any) => v ? `<span style="display:inline-flex;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:800;color:var(--blue-bright);background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2)">${v}</span>` : '—' },
    { key: 'dateReevaluation', label: 'Date', render: (v: any) => v ? new Date(v).toLocaleDateString('fr-FR') : '—' },
    { key: 'ancienneValeur', label: 'Ancienne valeur', render: (v: any) => v != null ? Number(v).toLocaleString('fr-FR') + ' XOF' : '—' },
    { key: 'nouvelleValeur', label: 'Nouvelle valeur', renderHtml: (v: any) => `<span style="font-weight:800;color:var(--green)">${v != null ? Number(v).toLocaleString('fr-FR') + ' XOF' : '—'}</span>` },
    { key: 'ecartReevaluation', label: 'Écart', renderHtml: (v: any) => {
        const n = Number(v); return v != null ? `<span style="font-weight:700;color:${n>=0?'var(--green)':'var(--red)'}">${n>=0?'+':''}${n.toLocaleString('fr-FR')} XOF</span>` : '—';
      }
    },
  ];

  constructor(private api: ApiService) {}

  isFormInvalid(): boolean {
    const newValue = Number(this.form.nouvelleValeur);
    return !this.form.immobilisationId
      || !this.form.normeAppliquee
      || !this.form.dateReevaluation
      || this.form.dateReevaluation > this.today
      || !Number.isFinite(newValue)
      || newValue <= 0;
  }

  ngOnInit() {
    Promise.all([
      this.api.getReevaluations().catch(() => ({ data: [] })),
      this.api.getImmobilisations().catch(() => ({ data: [] })),
    ]).then(([r, i]) => {
      this.data.set(this.api.extractList(r));
      this.immobils.set(this.api.extractList(i));
    }).finally(() => this.loading.set(false));
  }

  async create() {
    this.creating.set(true); this.createError.set('');
    try {
      await this.api.createReevaluation({
        immobilisationId: parseInt(this.form.immobilisationId),
        normeAppliquee: this.form.normeAppliquee,
        dateReevaluation: this.form.dateReevaluation,
        nouvelleValeur: parseFloat(this.form.nouvelleValeur),
        commentaire: this.form.commentaire,
      });
      this.showCreate.set(false);
      this.form = { immobilisationId: '', normeAppliquee: '', dateReevaluation: this.today, nouvelleValeur: '', commentaire: '' };
      this.success.set('Réévaluation enregistrée avec succès');
      const r2 = await this.api.getReevaluations();
      this.data.set(this.api.extractList(r2));
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) { this.createError.set(e.message || 'Erreur'); }
    finally { this.creating.set(false); }
  }
}
