import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { TableComponent, BtnComponent, SpinnerComponent, AlertComponent, StatCardComponent } from '../../shared/components/ui/ui.components';

@Component({
  selector: 'app-plan-amortissement',
  standalone: true,
  imports: [CommonModule, FormsModule, TableComponent, BtnComponent, SpinnerComponent, AlertComponent, StatCardComponent],
  template: `
    <div class="page-shell">
      <section class="page-hero page-in">
        <div class="page-hero-inner">
          <div class="page-hero-copy">
            <div class="page-kicker">Projection comptable</div>
            <h1 class="page-title">Plan d'amortissement</h1>
            <p class="page-subtitle">Visualisez, recalculez et exportez le plan détaillé de chaque actif dans un environnement plus clair pour la finance.</p>
          </div>
          <div class="hero-metrics">
            <div class="hero-metric">
              <div class="hero-metric-label">Selection</div>
              <div class="hero-metric-value">{{selectedId ? '1' : '0'}}</div>
              <div class="hero-metric-sub">Actif charge</div>
            </div>
            <div class="hero-metric">
              <div class="hero-metric-label">Lignes</div>
              <div class="hero-metric-value">{{plan().length}}</div>
              <div class="hero-metric-sub">Projection affichee</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Selector -->
      <div class="toolbar-card" style="margin-bottom:32px">
        <div class="toolbar-row" style="align-items:flex-end">
          <div class="pro-field" style="flex:1">
            <label class="pro-label">Sélectionner une immobilisation</label>
            <select [(ngModel)]="selectedId" (ngModelChange)="onSelect($event)"
              class="pro-select">
              <option value="">Choisir un actif…</option>
              <option *ngFor="let i of immobils()" [value]="i.id">{{i.codeFull}} – {{i.libelle}}</option>
            </select>
          </div>
          <ui-btn *ngIf="!isUnitMethod() && canEditPlan()" variant="ghost" (click)="recalculate()" [loading]="recalculating()" [disabled]="!selectedId || recalculating()" [extraStyle]="{borderRadius:'14px',padding:'12px 20px'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16" style="margin-right:8px">
              <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Recalculer
          </ui-btn>
          <ui-btn variant="ghost" (click)="exportPdf()" [disabled]="!selectedId || !plan().length" [extraStyle]="{borderRadius:'14px',padding:'12px 20px'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16" style="margin-right:8px">
              <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1M12 12V3m0 9l4-4m-4 4l-4-4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Export PDF
          </ui-btn>
        </div>
      </div>

      <ui-alert *ngIf="success()" type="success" style="margin-bottom:24px">{{success()}}</ui-alert>
      <ui-alert *ngIf="error()" type="error" style="margin-bottom:24px">{{error()}}</ui-alert>

      <div *ngIf="isUnitMethod()" class="section-card" style="margin-bottom:24px;padding:24px">
        <div class="section-head">
          <div>
            <div class="section-title">Dotation à l'unité d'œuvre</div>
            <div class="section-subtitle">
              Volume total : {{selectedAsset()?.totalUnitesOeuvre ?? '—'}} unités. Saisissez les consommations dans l'ordre des exercices.
              <strong class="units-remaining-label">Restant : {{remainingUnits()}} unités</strong>
            </div>
          </div>
        </div>
        <div *ngIf="canEditPlan()" class="toolbar-row" style="align-items:flex-end;gap:16px">
          <div class="pro-field">
            <label class="pro-label">Exercice</label>
            <input type="number" [min]="acquisitionYear()" [max]="currentYear" step="1" required
              [(ngModel)]="unitsForm.annee" class="pro-input"/>
          </div>
          <div class="pro-field">
            <label class="pro-label">Unités réellement consommées *</label>
            <input type="number" min="0" [max]="remainingUnits()" step="1" required
              [(ngModel)]="unitsForm.unitesRealisees" class="pro-input"/>
            <span class="form-field-help">Maximum autorisé pour cette année : {{remainingUnits()}} unités.</span>
          </div>
          <ui-btn (click)="saveUnits()" [loading]="savingUnits()"
            [disabled]="savingUnits() || !selectedId || unitsInvalid()">
            Enregistrer les unités
          </ui-btn>
        </div>
      </div>

      <!-- Stats -->
      <div *ngIf="plan().length" class="pro-grid-4" style="margin-bottom:32px;gap:24px">
        <ui-stat-card [accent]="true" label="Années totales" [value]="plan().length"></ui-stat-card>
        <ui-stat-card label="Valeur Brute" [value]="fmtCFA(plan()[0]?.vnc + plan()[0]?.dotation)"></ui-stat-card>
        <ui-stat-card label="Total Amorti" [value]="fmtCFA(plan()[plan().length-1]?.amortCumule)"></ui-stat-card>
        <ui-stat-card label="VNC Finale" [value]="fmtCFA(plan()[plan().length-1]?.vnc)"></ui-stat-card>
      </div>

      <!-- Table -->
      <div class="section-card">
        <div class="section-head">
          <div>
            <div class="section-title">Tableau d'amortissement</div>
            <div class="section-subtitle">Répartition annuelle des dotations selon la méthode sélectionnée.</div>
          </div>
        </div>
        <div *ngIf="planLoading()" style="padding:60px;display:flex;justify-content:center">
          <ui-spinner [size]="32"></ui-spinner>
        </div>
        <ui-table *ngIf="!planLoading()" [columns]="columns" [data]="plan()"
          emptyIcon="📋" emptyTitle="Aucun plan disponible" emptyDesc="Sélectionnez un actif pour voir son plan"></ui-table>
      </div>
    </div>
  `
})
export class PlanAmortissementComponent implements OnInit {
  immobils = signal<any[]>([]);
  assetDetails = signal<any>(null);
  plan = signal<any[]>([]);
  planLoading = signal(false);
  recalculating = signal(false);
  savingUnits = signal(false);
  success = signal('');
  error = signal('');
  selectedId = '';
  currentYear = new Date().getFullYear();
  unitsForm: { annee: number; unitesRealisees: number | '' } = {
    annee: this.currentYear,
    unitesRealisees: ''
  };

  columns = [
    { key: 'annee', label: 'Année', renderHtml: (v: any) => `<span style="font-weight:900;color:var(--blue-bright);font-family:var(--mono);font-size:16px">${v}</span>` },
    { key: 'methode', label: 'Méthode', renderHtml: (v: any) => v ? `<span style="font-size:11px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em">${v}</span>` : '—' },
    { key: 'unitesOeuvre', label: 'Unités réalisées', render: (v: any) => v ?? '—' },
    { key: 'dotation', label: 'Dotation annuelle', renderHtml: (v: any) => `<span style="font-weight:700;color:var(--amber)">${this.fmtCFA(v)}</span>` },
    { key: 'amortCumule', label: 'Amort. cumulé', renderHtml: (v: any) => `<span style="font-weight:700;color:var(--text-2)">${this.fmtCFA(v)}</span>` },
    {
      key: 'vnc', label: 'VNC', renderHtml: (v: any) => {
        const col = Number(v) <= 0 ? 'var(--red)' : 'var(--green)';
        return `<span style="font-weight:800;color:${col};font-size:15px">${this.fmtCFA(v)}</span>`;
      }
    },
  ];

  constructor(private api: ApiService, private auth: AuthService) {}

  ngOnInit() {
    this.api.getImmobilisations()
      .then(r => this.immobils.set(this.api.extractList(r)))
      .catch((e: Error) => this.error.set(e.message));
  }

  onSelect(id: string) {
    this.selectedId = id;
    this.error.set('');
    if (!id) {
      this.plan.set([]);
      this.assetDetails.set(null);
      return;
    }
    this.planLoading.set(true);
    Promise.all([
      this.api.getPlanAmortissement(id),
      this.api.getImmobilisation(Number(id))
    ])
      .then(([planResponse, assetResponse]) => {
        const rows = this.api.extractList(planResponse);
        this.assetDetails.set(this.api.extractData(assetResponse));
        this.plan.set(rows);
        this.setNextUnitsYear(rows);
      })
      .catch((e: Error) => {
        this.plan.set([]);
        this.error.set(e.message);
      })
      .finally(() => this.planLoading.set(false));
  }

  selectedAsset(): any {
    return this.assetDetails();
  }

  isUnitMethod(): boolean {
    return this.selectedAsset()?.methodeAmortissement?.toUpperCase() === 'UNITE_OEUVRE';
  }

  canEditPlan(): boolean {
    const role = this.auth.user()?.role;
    return role === 'ADMIN' || role === 'FINANCE';
  }

  acquisitionYear(): number {
    return this.selectedAsset()?.dateAcquisition
      ? Number(String(this.selectedAsset().dateAcquisition).slice(0, 4))
      : this.currentYear;
  }

  remainingUnits(): number {
    const total = Number(this.selectedAsset()?.totalUnitesOeuvre);
    const selectedYear = Number(this.unitsForm.annee);
    const usedBeforeYear = this.plan()
      .filter(row => Number(row.annee) < selectedYear)
      .reduce((sum, row) => sum + (Number(row.unitesOeuvre) || 0), 0);
    return Number.isFinite(total) ? Math.max(0, total - usedBeforeYear) : 0;
  }

  unitsInvalid(): boolean {
    const units = Number(this.unitsForm.unitesRealisees);
    return this.unitsForm.unitesRealisees === ''
      || !Number.isSafeInteger(units)
      || this.remainingUnits() <= 0
      || units < 0
      || units > this.remainingUnits()
      || !Number.isInteger(this.unitsForm.annee)
      || this.unitsForm.annee < this.acquisitionYear()
      || this.unitsForm.annee > this.currentYear;
  }

  private setNextUnitsYear(rows: any[]) {
    const nextYear = rows.length
      ? Number(rows[rows.length - 1].annee) + 1
      : this.acquisitionYear();
    this.unitsForm.annee = Math.min(nextYear, this.currentYear);
    this.unitsForm.unitesRealisees = '';
  }

  async saveUnits() {
    if (!this.selectedId || this.unitsInvalid()) {
      this.error.set("Vérifiez l'exercice et le nombre d'unités réellement consommées avant l'enregistrement.");
      return;
    }
    this.savingUnits.set(true);
    this.error.set('');
    try {
      const result = await this.api.enregistrerUnitesOeuvre(
        this.selectedId,
        Number(this.unitsForm.annee),
        Number(this.unitsForm.unitesRealisees)
      );
      const rows = this.api.extractList(result);
      this.plan.set(rows);
      this.setNextUnitsYear(rows);
      this.success.set('Unités d’œuvre enregistrées avec succès');
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) {
      this.error.set(e.message || 'Impossible d’enregistrer les unités d’œuvre');
    } finally {
      this.savingUnits.set(false);
    }
  }

  async recalculate() {
    if (!this.selectedId) return;
    this.recalculating.set(true);
    this.error.set('');
    try {
      await this.api.recalculerPlan(this.selectedId);
      this.success.set('Plan recalculé avec succès');
      this.onSelect(this.selectedId);
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) { this.error.set(e.message); }
    finally { this.recalculating.set(false); }
  }

  async exportPdf() {
    try {
      const blob = await this.api.exportPlanAmortissementPdf(this.selectedId);
      const url = URL.createObjectURL(blob as Blob);
      const a = document.createElement('a'); a.href = url; a.download = `plan-amortissement-${this.selectedId}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { alert('Export non disponible'); }
  }

  fmtCFA(v: any) { return v != null ? Number(v).toLocaleString('fr-FR') + ' XOF' : '—'; }
}
