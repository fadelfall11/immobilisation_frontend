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
          <ui-btn (click)="showCreate.set(true)" [disabled]="!selectedImmoId">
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

      <ui-modal [open]="showCreate()" (close)="showCreate.set(false); createError.set('')" title="Enregistrer un amortissement" [width]="500">
        <div style="display:flex;flex-direction:column;gap:24px">
          <ui-alert *ngIf="createError()" type="error">{{createError()}}</ui-alert>

          <div class="pro-field">
            <label class="pro-label">Immobilisation *</label>
            <select [(ngModel)]="selectedImmoId" (ngModelChange)="onImmoSelect($event)" class="pro-select">
              <option value="">Sélectionner une immobilisation…</option>
              <option *ngFor="let i of immobils()" [value]="i.id">{{i.codeFull}} – {{i.libelle}}</option>
            </select>
          </div>

          <div class="pro-grid-2">
            <div class="pro-field">
              <label class="pro-label">Période *</label>
              <input type="month" [(ngModel)]="form.periode" class="pro-input"/>
            </div>
            <div class="pro-field">
              <label class="pro-label">Date de calcul *</label>
              <input type="date" [(ngModel)]="form.dateCalcul" class="pro-input"/>
            </div>
          </div>

          <div class="pro-grid-2">
            <div class="pro-field">
              <label class="pro-label">Montant amorti (XOF) *</label>
              <input type="number" min="0.01" step="0.01" placeholder="0" [(ngModel)]="form.montantAmorti" class="pro-input"/>
            </div>
            <div class="pro-field">
              <label class="pro-label">Valeur nette comptable *</label>
              <input type="number" min="0" step="0.01" placeholder="0" [(ngModel)]="form.valeurNette" class="pro-input"/>
            </div>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px">
            <ui-btn variant="ghost" (click)="showCreate.set(false); createError.set('')">Annuler</ui-btn>
            <ui-btn (click)="create()" [loading]="creating()" [disabled]="creating() || isFormInvalid()">
              Enregistrer
            </ui-btn>
          </div>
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

  onImmoSelect(id: string) {
    this.selectedImmoId = id;
    this.form.immobilisationId = id;
    this.error.set('');
    if (!id) {
      this.data.set([]);
      return;
    }
    this.loading.set(true);
    this.api.getAmortissements(id)
      .then(r => this.data.set(this.api.extractList(r)))
      .catch((e: Error) => {
        this.data.set([]);
        this.error.set(e.message);
      })
      .finally(() => this.loading.set(false));
  }

  isFormInvalid(): boolean {
    const amount = Number(this.form.montantAmorti);
    const netValue = Number(this.form.valeurNette);
    return !this.form.immobilisationId
      || !/^\d{4}-(0[1-9]|1[0-2])$/.test(this.form.periode)
      || !this.form.dateCalcul
      || !Number.isFinite(amount)
      || amount <= 0
      || this.form.valeurNette === ''
      || !Number.isFinite(netValue)
      || netValue < 0;
  }

  async create() {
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
        dateCalcul: new Date().toISOString().slice(0, 10),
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
