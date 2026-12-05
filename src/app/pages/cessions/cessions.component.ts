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
          <ui-btn size="lg" (click)="openCreate()" [extraStyle]="{borderRadius:'16px'}">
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
      <ui-modal [open]="showCreate()" (close)="closeCreate()" title="Enregistrer une sortie d'actif"
        eyebrow="Sortie du patrimoine"
        subtitle="Sélectionnez le bien concerné et documentez les conditions de sa sortie."
        tone="amber"
        [showFooter]="true"
        [fitViewport]="true"
        [bodyPadding]="'20px 22px'"
        [width]="680">
        <div class="form-modal-stack">
          <ui-alert *ngIf="createError()" type="error">{{createError()}}</ui-alert>

          <div class="pro-field">
            <label class="pro-label">Immobilisation concernée *</label>
            <select [(ngModel)]="form.immobilisationId" (ngModelChange)="onAssetChange($event)" class="pro-select">
              <option value="">Sélectionner un actif…</option>
              <option *ngFor="let i of immobils()" [value]="i.id">{{i.codeFull}} – {{i.libelle}}</option>
            </select>
          </div>

          <div *ngIf="selectedAsset() as asset" class="form-context-card">
            <div class="form-context-heading">
              <div>
                <span class="form-context-eyebrow">Bien sélectionné</span>
                <strong>{{asset.libelle}}</strong>
                <span class="form-context-code">{{asset.codeFull}}</span>
              </div>
              <span class="form-context-value">{{formatMoney(asset.valeur)}} XOF</span>
            </div>
            <div class="form-context-meta">
              <span>Acquisition : <strong>{{asset.dateAcquisition ? (asset.dateAcquisition | date:'dd/MM/yyyy') : '—'}}</strong></span>
              <span>Méthode : <strong>{{asset.methodeAmortissement || '—'}}</strong></span>
            </div>
          </div>

          <div *ngIf="assetCheckLoading()" class="form-status-note">Vérification du plan et de l'historique d'amortissement…</div>
          <div *ngIf="assetManualAmortExists()" class="form-warning-note">
            Des amortissements manuels sont enregistrés pour ce bien. Ils doivent être rapprochés du plan avant la cession.
          </div>
          <div *ngIf="assetMissingPlan()" class="form-warning-note">
            Le plan d'amortissement doit être généré avant de pouvoir céder ce bien.
          </div>
          <div *ngIf="assetCheckError()" class="form-error-note">{{assetCheckError()}}</div>

          <div class="form-section-card">
            <div class="form-section-heading">Informations de sortie</div>
            <div class="form-modal-grid">
              <div class="pro-field">
                <label class="pro-label">Type de sortie *</label>
                <select [(ngModel)]="form.typeSortie" class="pro-select">
                  <option value="">Choisir…</option>
                  <option *ngFor="let t of types" [value]="t">{{t.replace('_',' ')}}</option>
                </select>
              </div>
              <div class="pro-field">
                <label class="pro-label">Date de cession *</label>
                <input type="date" [min]="selectedAsset()?.dateAcquisition || null" [max]="today"
                  [(ngModel)]="form.dateCession" class="pro-input"/>
              </div>
              <div class="pro-field form-modal-full">
                <label class="pro-label">Prix de cession (XOF)</label>
                <input type="number" min="0" step="0.01" placeholder="0"
                  [(ngModel)]="form.prixCession" class="pro-input"/>
                <span class="form-field-help">Laissez vide pour une sortie sans produit de cession.</span>
              </div>
              <div class="pro-field form-modal-full">
                <label class="pro-label">Motif / Commentaire</label>
                <textarea maxlength="500" rows="3" placeholder="Raison de la sortie d'actif…"
                  [(ngModel)]="form.motif" class="pro-textarea"></textarea>
                <span class="form-field-help">{{form.motif.length}} / 500 caractères</span>
              </div>
              <div class="pro-field form-modal-full">
                <label class="pro-label">Référence document</label>
                <input maxlength="100" placeholder="N° contrat, acte de cession…"
                  [(ngModel)]="form.documentRef" class="pro-input"/>
              </div>
            </div>
          </div>

          <div class="form-info-note">La valeur nette comptable et le gain ou la perte sont calculés par le serveur à partir du plan d'amortissement.</div>
        </div>
        <div modal-footer class="form-modal-actions">
          <ui-btn variant="ghost" (click)="closeCreate()">Annuler</ui-btn>
          <ui-btn (click)="create()" [loading]="creating()" [disabled]="creating() || isFormInvalid()">Confirmer la sortie</ui-btn>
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
  assetCheckLoading = signal(false);
  assetManualAmortExists = signal(false);
  assetMissingPlan = signal(false);
  assetCheckError = signal('');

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

  selectedAsset(): any | null {
    return this.immobils().find(item => String(item.id) === String(this.form.immobilisationId)) || null;
  }

  formatMoney(value: any): string {
    const amount = Number(value);
    return Number.isFinite(amount)
      ? amount.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
      : '0';
  }

  openCreate(): void {
    this.form = {
      immobilisationId: '',
      typeSortie: '',
      dateCession: this.today,
      prixCession: '',
      motif: '',
      documentRef: ''
    };
    this.assetCheckLoading.set(false);
    this.assetManualAmortExists.set(false);
    this.assetMissingPlan.set(false);
    this.assetCheckError.set('');
    this.createError.set('');
    this.showCreate.set(true);
  }

  closeCreate(): void {
    this.showCreate.set(false);
    this.createError.set('');
    this.assetCheckError.set('');
  }

  onAssetChange(id: string): void {
    this.form.immobilisationId = id;
    this.assetManualAmortExists.set(false);
    this.assetMissingPlan.set(false);
    this.assetCheckError.set('');
    if (!id) {
      this.assetCheckLoading.set(false);
      return;
    }

    this.assetCheckLoading.set(true);
    const assetId = String(id);
    Promise.all([
      this.api.getAmortissements(assetId),
      this.api.getPlanAmortissement(assetId),
      this.api.getImmobilisation(Number(assetId))
    ]).then(([amortResponse, planResponse, assetResponse]) => {
      if (String(this.form.immobilisationId) !== assetId) return;
      const amortissements = this.api.extractList(amortResponse);
      const plan = this.api.extractList(planResponse);
      const asset = this.api.extractData(assetResponse) || this.selectedAsset();
      this.assetManualAmortExists.set(amortissements.length > 0);
      const requiresPlan = Number(asset?.tauxAmortissement) > 0
        && String(asset?.methodeAmortissement || '').toUpperCase() !== 'UNITE_OEUVRE';
      this.assetMissingPlan.set(requiresPlan && plan.length === 0);
    }).catch((e: any) => {
      if (String(this.form.immobilisationId) !== assetId) return;
      this.assetCheckError.set(e?.message || "Impossible de vérifier le plan d'amortissement.");
    }).finally(() => {
      if (String(this.form.immobilisationId) === assetId) this.assetCheckLoading.set(false);
    });
  }

  isFormInvalid(): boolean {
    const asset = this.selectedAsset();
    const price = this.form.prixCession === '' ? 0 : Number(this.form.prixCession);
    const acquisitionDate = asset?.dateAcquisition ? String(asset.dateAcquisition).slice(0, 10) : '';
    return !asset
      || !this.form.typeSortie
      || !this.types.includes(this.form.typeSortie)
      || !this.form.dateCession
      || this.form.dateCession > this.today
      || (!!acquisitionDate && this.form.dateCession < acquisitionDate)
      || (this.form.prixCession !== '' && (!Number.isFinite(price) || price < 0))
      || this.form.motif.length > 500
      || this.form.documentRef.length > 100
      || this.assetCheckLoading()
      || !!this.assetCheckError()
      || this.assetManualAmortExists()
      || this.assetMissingPlan();
  }

  async create() {
    if (this.isFormInvalid()) {
      this.createError.set('Vérifiez les champs et les conditions de cession avant de continuer.');
      return;
    }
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
