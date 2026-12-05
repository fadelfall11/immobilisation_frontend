import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { DataTableComponent, ModalComponent, BtnComponent, AlertComponent } from '../../shared/components/ui/ui.components';

@Component({
  selector: 'app-amortissements',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent, BtnComponent, AlertComponent],
  template: `
    <div class="page-shell page-in">
      <div class="page-header">
        <div class="page-title-group">
          <div class="page-eyebrow"><span class="page-eyebrow-dot"></span>Finance & valeur</div>
          <h1 class="page-title">Amortissements</h1>
          <p class="page-subtitle">Suivi des dotations et calcul des valeurs nettes comptables.</p>
        </div>

        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <select [(ngModel)]="selectedImmoId" (ngModelChange)="onImmoSelect($event)"
            class="pro-select" style="min-width:260px">
            <option value="">Choisir un actif pour son historique…</option>
            <option *ngFor="let i of immobils()" [value]="i.id">{{i.codeFull}} – {{i.libelle}}</option>
          </select>
          <div class="relative min-w-[240px]">
            <svg class="absolute left-3 top-1/2 -translate-y-1/2" style="color:var(--text-4)" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>
            <input placeholder="Rechercher..." [(ngModel)]="search" class="pro-input" style="padding-left:34px;height:36px"/>
          </div>
          <ui-btn (click)="openCreate()" [disabled]="!selectedImmoId">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="14" height="14"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
            Enregistrer
          </ui-btn>
        </div>
      </div>

      <ui-alert *ngIf="success()" type="success">{{success()}}</ui-alert>
      <ui-alert *ngIf="error()" type="error">{{error()}}</ui-alert>
      <div *ngIf="success()" style="margin-bottom:24px"></div>

      <div class="section-card">
        <div style="padding:16px">
          <ui-data-table [columns]="columns" [data]="filtered()" [loading]="loading()" [toolbar]="false"
            emptyIcon="📊" emptyTitle="Aucun amortissement" emptyDesc="Les dotations calculées apparaîtront ici."></ui-data-table>
        </div>
      </div>

      <ui-modal [open]="showCreate()" (close)="closeCreate()" title="Enregistrer un amortissement"
        eyebrow="Saisie comptable"
        subtitle="Enregistrez une dotation manuelle et contrôlez la valeur nette comptable du bien."
        tone="emerald"
        [showFooter]="true"
        [fitViewport]="true"
        [bodyPadding]="'20px'"
        [width]="720">
        <div class="amort-create-form">
          <ui-alert *ngIf="createError()" type="error">{{createError()}}</ui-alert>

          <div class="pro-field">
            <label class="pro-label">Immobilisation concernée *</label>
            <select [(ngModel)]="selectedImmoId" (ngModelChange)="onImmoSelect($event)" class="pro-select">
              <option value="">Sélectionner une immobilisation…</option>
              <option *ngFor="let i of immobils()" [value]="i.id" [disabled]="i.etat === 'CEDE'">
                {{i.codeFull}} – {{i.libelle}}
              </option>
            </select>
            <span class="amort-field-help">Choisissez un bien sans plan d'amortissement automatique pour effectuer une saisie manuelle.</span>
          </div>

          <div *ngIf="selectedAsset() as asset" class="amort-asset-summary">
            <div class="amort-asset-summary-heading">
              <div>
                <span class="amort-summary-kicker">Bien sélectionné</span>
                <strong>{{asset.libelle}}</strong>
                <span class="amort-asset-code">{{asset.codeFull}}</span>
              </div>
              <span class="amort-manual-tag">Saisie manuelle</span>
            </div>
            <div class="amort-summary-grid">
              <div class="amort-summary-item">
                <span>Valeur d'origine</span>
                <strong>{{formatMoney(asset.valeur)}} XOF</strong>
              </div>
              <div class="amort-summary-item">
                <span>Méthode</span>
                <strong>{{asset.methodeAmortissement || '—'}}</strong>
              </div>
              <div class="amort-summary-item">
                <span>Date d'acquisition</span>
                <strong>{{asset.dateAcquisition ? (asset.dateAcquisition | date:'dd/MM/yyyy') : '—'}}</strong>
              </div>
              <div class="amort-summary-item">
                <span>Amortissements antérieurs</span>
                <strong>{{formatMoney(previousAmortizedTotal())}} XOF</strong>
              </div>
            </div>
          </div>

          <div *ngIf="selectedImmoId && !planCheckDone()" class="amort-status-note">
            Vérification du plan d'amortissement en cours…
          </div>
          <div *ngIf="selectedImmoId && planCheckDone() && hasAutomaticPlan()" class="amort-warning-note">
            Un plan d'amortissement automatique existe pour ce bien. La saisie manuelle est bloquée afin d'éviter un double amortissement.
          </div>
          <div *ngIf="selectedAsset()?.etat === 'CEDE'" class="amort-warning-note">
            Ce bien a été cédé et ne peut plus recevoir de dotation.
          </div>

          <div class="amort-form-section">
            <div class="amort-form-section-title">
              <span class="amort-section-number">01</span>
              Période et date de calcul
            </div>
            <div class="amort-form-grid">
              <div class="pro-field">
                <label class="pro-label">Période comptable *</label>
                <input type="month" [(ngModel)]="form.periode" [min]="acquisitionPeriod()" [max]="currentPeriod()" class="pro-input"/>
                <span *ngIf="form.periode && isPeriodDuplicate()" class="amort-field-error">
                  Un amortissement existe déjà pour cette période.
                </span>
              </div>
              <div class="pro-field">
                <label class="pro-label">Date de calcul *</label>
                <input type="date" [(ngModel)]="form.dateCalcul"
                  [min]="selectedAsset()?.dateAcquisition || null" [max]="today" class="pro-input"/>
              </div>
            </div>
          </div>

          <div class="amort-form-section">
            <div class="amort-form-section-title">
              <span class="amort-section-number">02</span>
              Montant de la dotation
            </div>
            <div class="amort-form-grid">
              <div class="pro-field">
                <label class="pro-label">Montant amorti (XOF) *</label>
                <input type="number" min="0.01" [max]="remainingBeforeDotation()" step="0.01"
                  placeholder="Ex. 125000" [(ngModel)]="form.montantAmorti"
                  (ngModelChange)="updateCalculatedNetValue()" class="pro-input"/>
                <span class="amort-field-help">Plafond disponible : {{formatMoney(remainingBeforeDotation())}} XOF</span>
                <span *ngIf="amountExceedsAvailable()" class="amort-field-error">
                  Le montant dépasse la valeur nette disponible avant dotation.
                </span>
              </div>
              <div class="pro-field">
                <label class="pro-label">VNC après dotation (XOF)</label>
                <input type="number" min="0" step="0.01" [ngModel]="form.valeurNette" readonly
                  placeholder="Calculée automatiquement" class="pro-input amort-calculated-input"/>
                <span class="amort-field-help">Valeur restante après déduction de cette dotation.</span>
              </div>
            </div>
          </div>

          <div *ngIf="selectedAsset() && form.montantAmorti && !isFormInvalid()" class="amort-calculation-preview">
            <span>Valeur nette comptable après cette dotation</span>
            <strong>{{formatMoney(form.valeurNette)}} XOF</strong>
          </div>
        </div>

        <div modal-footer class="amort-create-footer">
          <ui-btn variant="ghost" (click)="closeCreate()">Annuler</ui-btn>
          <ui-btn (click)="create()" [loading]="creating()" [disabled]="creating() || isFormInvalid()">
            Enregistrer l'amortissement
          </ui-btn>
        </div>
      </ui-modal>

    </div>
  `
})
export class AmortissementsComponent implements OnInit {
  data = signal<any[]>([]);
  immobils = signal<any[]>([]);
  loading = signal(true);
  error = signal('');
  search = '';
  selectedImmoId = '';
  showCreate = signal(false);
  creating = signal(false);
  createError = signal('');
  success = signal('');
  hasAutomaticPlan = signal(false);
  planCheckDone = signal(false);
  today = new Date().toISOString().slice(0, 10);
  form = {
    immobilisationId: '',
    periode: '',
    dateCalcul: new Date().toISOString().slice(0, 10),
    montantAmorti: '',
    valeurNette: ''
  };

  columns = [
    { key: 'immobilisationCode', label: 'Immobilisation', sortable: true, renderHtml: (v: any, r: any) => `<span style="font-family:var(--mono);font-size:12px;color:var(--blue)">${v || r.immobilisationId || '—'}</span>` },
    { key: 'periode', label: 'Période', sortable: true, renderHtml: (v: any) => `<span style="font-weight:600;font-family:var(--mono)">${v || '—'}</span>` },
    { key: 'dateCalcul', label: 'Date Calcul', sortable: true, render: (v: any) => v ? new Date(v).toLocaleDateString('fr-FR') : '—' },
    { key: 'montantAmorti', label: 'Montant Amorti', sortable: true, renderHtml: (v: any) => `<span style="font-weight:600;color:var(--amber)">${v != null ? Number(v).toLocaleString('fr-FR') + ' XOF' : '—'}</span>` },
    { key: 'valeurNette', label: 'VNC', sortable: true, renderHtml: (v: any) => `<span style="font-weight:600;color:${Number(v)>0?'var(--green)':'var(--text-1)'}">${v != null ? Number(v).toLocaleString('fr-FR') + ' XOF' : '—'}</span>` },
  ];

  filtered = () => this.data().filter(a =>
    !this.search || [a.immobilisationCode, a.periode]
      .some((v: any) => v?.toLowerCase().includes(this.search.toLowerCase()))
  );

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getImmobilisations()
      .then(r => this.immobils.set(this.api.extractList(r)))
      .catch((e: Error) => this.error.set(e.message))
      .finally(() => this.loading.set(false));
  }

  selectedAsset(): any | null {
    return this.immobils().find(i => String(i.id) === String(this.selectedImmoId)) || null;
  }

  currentPeriod(): string {
    return this.today.slice(0, 7);
  }

  acquisitionPeriod(): string | null {
    const date = this.selectedAsset()?.dateAcquisition;
    return date ? String(date).slice(0, 7) : null;
  }

  formatMoney(value: any): string {
    const amount = Number(value);
    return Number.isFinite(amount)
      ? amount.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
      : '0';
  }

  previousAmortizedTotal(): number {
    return this.data().reduce((total, item) => total + (Number(item.montantAmorti) || 0), 0);
  }

  private roundMoney(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  remainingBeforeDotation(): number {
    const grossValue = Number(this.selectedAsset()?.valeur);
    if (!Number.isFinite(grossValue)) return 0;
    return Math.max(0, this.roundMoney(grossValue - this.previousAmortizedTotal()));
  }

  amountExceedsAvailable(): boolean {
    const amount = Number(this.form.montantAmorti);
    return this.form.montantAmorti !== ''
      && Number.isFinite(amount)
      && amount > this.remainingBeforeDotation();
  }

  updateCalculatedNetValue(): void {
    if (!this.form.montantAmorti || !this.selectedAsset()) {
      this.form.valeurNette = '';
      return;
    }
    const amount = Number(this.form.montantAmorti);
    if (!Number.isFinite(amount) || amount <= 0) {
      this.form.valeurNette = '';
      return;
    }
    const netValue = this.roundMoney(this.remainingBeforeDotation() - amount);
    this.form.valeurNette = Math.max(0, netValue).toFixed(2);
  }

  isPeriodDuplicate(): boolean {
    return !!this.form.periode && this.data().some(item => item.periode === this.form.periode);
  }

  openCreate(): void {
    if (!this.selectedImmoId) return;
    this.createError.set('');
    this.form = {
      immobilisationId: this.selectedImmoId,
      periode: '',
      dateCalcul: this.today,
      montantAmorti: '',
      valeurNette: ''
    };
    if (!this.planCheckDone()) this.onImmoSelect(this.selectedImmoId);
    this.showCreate.set(true);
  }

  closeCreate(): void {
    this.showCreate.set(false);
    this.createError.set('');
  }

  onImmoSelect(id: string) {
    this.selectedImmoId = id;
    this.form.immobilisationId = id;
    this.form.periode = '';
    this.form.montantAmorti = '';
    this.form.valeurNette = '';
    this.error.set('');
    this.createError.set('');
    this.hasAutomaticPlan.set(false);
    this.planCheckDone.set(false);

    if (!id) {
      this.data.set([]);
      this.loading.set(false);
      return;
    }

    this.data.set([]);
    this.loading.set(true);
    const selectedId = String(id);
    Promise.all([
      this.api.getAmortissements(selectedId),
      this.api.getPlanAmortissement(selectedId)
    ]).then(([amortissements, plan]) => {
      if (String(this.selectedImmoId) !== selectedId) return;
      this.data.set(this.api.extractList(amortissements));
      this.hasAutomaticPlan.set(this.api.extractList(plan).length > 0);
      this.planCheckDone.set(true);
      this.updateCalculatedNetValue();
    }).catch((e: Error) => {
      if (String(this.selectedImmoId) !== selectedId) return;
      this.data.set([]);
      this.planCheckDone.set(false);
      this.error.set(e.message);
      this.createError.set("Impossible de vérifier l'historique et le plan d'amortissement de ce bien.");
    }).finally(() => {
      if (String(this.selectedImmoId) === selectedId) this.loading.set(false);
    });
  }

  isFormInvalid(): boolean {
    const asset = this.selectedAsset();
    const amount = Number(this.form.montantAmorti);
    const netValue = Number(this.form.valeurNette);
    const remaining = this.remainingBeforeDotation();
    const acquisitionDate = asset?.dateAcquisition ? String(asset.dateAcquisition).slice(0, 10) : '';
    const expectedNetValue = this.roundMoney(remaining - amount);

    return !asset
      || !this.form.immobilisationId
      || !this.planCheckDone()
      || this.hasAutomaticPlan()
      || asset.etat === 'CEDE'
      || !/^\d{4}-(0[1-9]|1[0-2])$/.test(this.form.periode)
      || this.form.periode > this.currentPeriod()
      || (!!acquisitionDate && this.form.periode < acquisitionDate.slice(0, 7))
      || !this.form.dateCalcul
      || this.form.dateCalcul > this.today
      || (!!acquisitionDate && this.form.dateCalcul < acquisitionDate)
      || !Number.isFinite(amount)
      || amount <= 0
      || amount > remaining
      || this.form.valeurNette === ''
      || !Number.isFinite(netValue)
      || netValue < 0
      || Math.abs(netValue - expectedNetValue) > 0.01
      || this.isPeriodDuplicate();
  }

  async create() {
    if (this.isFormInvalid()) {
      this.createError.set("Vérifiez le bien, la période, la date et le montant de la dotation avant l'enregistrement.");
      return;
    }
    this.creating.set(true); this.createError.set('');
    try {
      await this.api.createAmortissement({
        immobilisationId: parseInt(this.form.immobilisationId),
        periode: this.form.periode,
        dateCalcul: this.form.dateCalcul,
        montantAmorti: parseFloat(this.form.montantAmorti),
        valeurNette: this.form.valeurNette ? parseFloat(this.form.valeurNette) : null,
      });
      this.showCreate.set(false);
      this.form = {
        immobilisationId: this.selectedImmoId,
        periode: '',
        dateCalcul: this.today,
        montantAmorti: '',
        valeurNette: ''
      };
      this.success.set('Amortissement enregistré avec succès');
      this.onImmoSelect(this.selectedImmoId);
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) { this.createError.set(e.message || 'Erreur lors de la création'); }
    finally { this.creating.set(false); }
  }
}
