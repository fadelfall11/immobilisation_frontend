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
    <div class="page-shell">
      <header class="page-header page-in">
        <div>
          <h1 class="page-title">Réévaluations d’actifs</h1>
          <p class="page-subtitle">Mise à jour de la juste valeur des immobilisations selon les normes comptables.</p>
        </div>
        <ui-btn size="lg" (click)="openCreate()" [extraStyle]="{borderRadius:'16px'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="16" height="16"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
          Nouvelle réévaluation
        </ui-btn>
      </header>

      <ui-alert *ngIf="success()" type="success" style="margin-bottom:24px">{{success()}}</ui-alert>

      <ui-card [extraStyle]="{padding:0,overflow:'hidden'}">
        <ui-table [columns]="columns" [data]="data()" [loading]="loading()"
          emptyIcon="💰" emptyTitle="Aucune réévaluation" emptyDesc="Créez votre première réévaluation d'actif"></ui-table>
      </ui-card>

      <!-- MODAL -->
      <ui-modal [open]="showCreate()" (close)="closeCreate()"
        title="Nouvelle réévaluation"
        eyebrow="Comité de valorisation"
        subtitle="Cadrez la mise à jour de valeur avec la norme appliquée, les montants comparés et la justification associée."
        tone="amber"
        visualLabel="Valorisation"
        visualTitle="Décision documentée"
        visualSubtitle="Une présentation nette pour les arbitrages et la conformité"
        [showFooter]="true"
        [fitViewport]="true"
        [bodyPadding]="'20px 22px'"
        [width]="680">
        <div class="form-modal-stack">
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
              <option *ngFor="let i of immobils()" [value]="i.id" [disabled]="i.etat === 'CEDE'">{{i.codeFull}} – {{i.libelle}}</option>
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
              <input type="date" [min]="minAllowedDate()" [max]="maxAllowedDate()"
                [(ngModel)]="form.dateReevaluation" class="pro-input"/>
            </div>
          </div>

          <div class="pro-field">
            <label class="pro-label">Nouvelle valeur nette (XOF) *</label>
            <input type="number" min="0" step="0.01" placeholder="Ex. 1250000" [(ngModel)]="form.nouvelleValeur"
              class="pro-input"/>
          </div>

          <div class="pro-field">
            <label class="pro-label">Commentaire</label>
            <textarea maxlength="1000" rows="3" placeholder="Justification de la réévaluation…" [(ngModel)]="form.commentaire"
              class="pro-textarea"></textarea>
            <span class="form-field-help">{{form.commentaire.length}} / 1 000 caractères</span>
          </div>

          <div *ngIf="selectedAsset() as asset" class="form-context-card">
            <div class="form-context-heading">
              <div>
                <span class="form-context-eyebrow">Valeur actuelle</span>
                <strong>{{asset.libelle}}</strong>
                <span class="form-context-code">{{asset.codeFull}}</span>
              </div>
              <span class="form-context-value">{{formatMoney(asset.valeur)}} XOF</span>
            </div>
            <div class="form-context-meta">
              <span>Acquisition : <strong>{{asset.dateAcquisition ? (asset.dateAcquisition | date:'dd/MM/yyyy') : '—'}}</strong></span>
              <span>Dernière réévaluation : <strong>{{lastReevaluationDate() ? (lastReevaluationDate() | date:'dd/MM/yyyy') : 'Aucune'}}</strong></span>
            </div>
          </div>
          <div *ngIf="form.nouvelleValeur !== '' && selectedAsset()" class="form-calculation-preview">
            <span>Écart de réévaluation estimé</span>
            <strong [class.is-negative]="estimatedDifference() < 0">
              {{estimatedDifference() > 0 ? '+' : ''}}{{formatMoney(estimatedDifference())}} XOF
            </strong>
          </div>
        </div>
        <div modal-footer class="form-modal-actions">
          <ui-btn variant="ghost" (click)="closeCreate()">Annuler</ui-btn>
          <ui-btn (click)="create()" [loading]="creating()" [disabled]="creating() || isFormInvalid()">Enregistrer la réévaluation</ui-btn>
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

  selectedAsset(): any | null {
    return this.immobils().find(item => String(item.id) === String(this.form.immobilisationId)) || null;
  }

  lastReevaluationDate(): string | null {
    const rows = this.data()
      .filter(item => String(item.immobilisationId) === String(this.form.immobilisationId))
      .map(item => String(item.dateReevaluation || '').slice(0, 10))
      .filter(Boolean)
      .sort();
    return rows.length ? rows[rows.length - 1] : null;
  }

  minAllowedDate(): string | null {
    const acquisition = this.selectedAsset()?.dateAcquisition
      ? String(this.selectedAsset().dateAcquisition).slice(0, 10)
      : null;
    const latest = this.lastReevaluationDate();
    if (acquisition && latest) return acquisition > latest ? acquisition : latest;
    return acquisition || latest;
  }

  maxAllowedDate(): string {
    return this.today;
  }

  formatMoney(value: any): string {
    const amount = Number(value);
    return Number.isFinite(amount)
      ? amount.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
      : '0';
  }

  estimatedDifference(): number {
    const current = Number(this.selectedAsset()?.valeur);
    const next = Number(this.form.nouvelleValeur);
    return Number.isFinite(current) && Number.isFinite(next) ? next - current : 0;
  }

  openCreate(): void {
    this.form = {
      immobilisationId: '',
      normeAppliquee: '',
      dateReevaluation: this.today,
      nouvelleValeur: '',
      commentaire: ''
    };
    this.createError.set('');
    this.showCreate.set(true);
  }

  closeCreate(): void {
    this.showCreate.set(false);
    this.createError.set('');
  }

  isFormInvalid(): boolean {
    const asset = this.selectedAsset();
    const newValue = Number(this.form.nouvelleValeur);
    const acquisitionDate = asset?.dateAcquisition ? String(asset.dateAcquisition).slice(0, 10) : '';
    const latestDate = this.lastReevaluationDate();

    return !asset
      || asset.etat === 'CEDE'
      || !this.normes.includes(this.form.normeAppliquee)
      || !this.form.dateReevaluation
      || this.form.dateReevaluation > this.today
      || (!!acquisitionDate && this.form.dateReevaluation < acquisitionDate)
      || (!!latestDate && this.form.dateReevaluation < latestDate)
      || this.data().some(item =>
        String(item.immobilisationId) === String(this.form.immobilisationId)
        && item.dateReevaluation === this.form.dateReevaluation)
      || this.form.nouvelleValeur === ''
      || !Number.isFinite(newValue)
      || newValue < 0
      || this.form.commentaire.length > 1000;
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
    if (this.isFormInvalid()) {
      this.createError.set("Vérifiez le bien, la norme, la date et la nouvelle valeur avant d'enregistrer.");
      return;
    }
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
