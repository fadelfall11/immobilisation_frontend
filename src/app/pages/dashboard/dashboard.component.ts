import { Component, OnDestroy, OnInit, AfterViewInit, ElementRef, ViewChild, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { AlertComponent, DataTableColumn, DataTableComponent } from '../../shared/components/ui/ui.components';
import Chart from 'chart.js/auto';

interface DashboardMetric {
  label: string;
  value: string;
  comparison: number | null;
  available: boolean;
  icon: 'acquisitions' | 'value' | 'movements' | 'disposals';
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, AlertComponent, DataTableComponent],
  template: `
    <div class="page-shell dashboard-page">
      <section class="dashboard-welcome" aria-label="Bienvenue sur ImmobManager">
        <div class="dashboard-welcome-copy">
          <span class="dashboard-welcome-kicker">IMMOBMANAGER · GESTION DU PATRIMOINE</span>
          <h1>Votre patrimoine, sous contrôle.</h1>
          <p>Gérez vos immobilisations et suivez leur évolution en toute simplicité.</p>
          <div class="dashboard-welcome-actions">
            <span class="dashboard-welcome-period">Exercice {{ currentYear }}</span>
            <button type="button" class="dashboard-welcome-button" (click)="loadData()" [disabled]="loading()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0112-2L20 12M4 12l2.4 5a7 7 0 0012-2"/>
              </svg>
              Actualiser les données
            </button>
          </div>
        </div>
        <div class="dashboard-welcome-art" aria-hidden="true">
          <div class="welcome-building welcome-building-back"></div>
          <div class="welcome-building welcome-building-front"></div>
          <div class="welcome-orb"></div>
        </div>
      </section>

      <ui-alert *ngIf="loadError()" type="error">{{ loadError() }}</ui-alert>

      <section class="dashboard-portfolio" aria-label="Résumé du parc immobilisé">
        <div class="dashboard-portfolio-copy">
          <span class="dashboard-portfolio-eyebrow">PARC IMMOBILISÉ</span>
          <span class="dashboard-portfolio-title">Vue globale du patrimoine</span>
        </div>
        <div class="dashboard-portfolio-stats">
          <div class="dashboard-portfolio-stat">
            <span class="dashboard-portfolio-label">Actifs recensés</span>
            <strong>{{ loading() || !assetsAvailable() ? '—' : formatNumber(immobils().length) }}</strong>
          </div>
          <div class="dashboard-portfolio-divider"></div>
          <div class="dashboard-portfolio-stat">
            <span class="dashboard-portfolio-label">Valeur d’origine du parc</span>
            <strong>{{ loading() || !assetsAvailable() ? '—' : formatXof(totalVal()) }}</strong>
          </div>
        </div>
      </section>

      <section class="dashboard-kpi-grid" aria-label="Indicateurs de l’exercice">
        <article class="dashboard-kpi-card" *ngFor="let metric of metrics()">
          <div class="dashboard-kpi-top">
            <div class="dashboard-kpi-icon" [ngSwitch]="metric.icon">
              <svg *ngSwitchCase="'acquisitions'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M12 5v14M5 12h14" stroke-linecap="round"/>
                <rect x="3" y="3" width="18" height="18" rx="5"/>
              </svg>
              <svg *ngSwitchCase="'value'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <circle cx="12" cy="12" r="9"/>
                <path d="M15 8.5h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9m3-12v2m0 9v2" stroke-linecap="round"/>
              </svg>
              <svg *ngSwitchCase="'movements'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M4 7h15m0 0-4-4m4 4-4 4M20 17H5m0 0 4 4m-4-4 4-4" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <svg *ngSwitchCase="'disposals'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M8 7H4V3m0 4a8 8 0 1 1-1 8" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M4 7l4 4" stroke-linecap="round"/>
              </svg>
            </div>
            <span class="dashboard-kpi-period">ANNÉE {{ currentYear }}</span>
          </div>
          <div class="dashboard-kpi-label">{{ metric.label }}</div>
          <div class="dashboard-kpi-value">{{ loading() || !metric.available ? '—' : metric.value }}</div>
          <div class="dashboard-kpi-comparison" [ngClass]="comparisonClass(metric.comparison)">
            <svg *ngIf="metric.comparison !== null" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path [attr.d]="metric.comparison >= 0 ? 'M3 11 11 3M5 3h6v6' : 'M3 5l8 8M5 13h6V7'"
                stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            {{ metric.available ? comparisonText(metric.comparison) : 'Données indisponibles' }}
          </div>
        </article>
      </section>

      <section class="dashboard-panel dashboard-chart-panel">
        <div class="dashboard-panel-heading">
          <div>
            <h2>Valeur d’origine par date d’acquisition</h2>
            <p>Valeur des actifs présents dans le parc, regroupés par date d’acquisition (XOF).</p>
          </div>
          <label class="dashboard-period-control">
            <span>Exercice</span>
            <select [value]="selectedYear()" (change)="changeYear($any($event.target).value)">
              <option *ngFor="let year of yearOptions()" [value]="year">{{ year }}</option>
            </select>
          </label>
        </div>
        <div class="dashboard-chart-body"
          [class.dashboard-chart-empty]="!loading() && (!assetsAvailable() || selectedYearAssets().length === 0)">
          <canvas #acquisitionChart role="img"
            [attr.aria-label]="'Valeur d’origine mensuelle par date d’acquisition pour ' + selectedYear()"></canvas>
          <div *ngIf="!loading() && (!assetsAvailable() || selectedYearAssets().length === 0)" class="dashboard-chart-empty-message">
            <span class="dashboard-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" stroke-linejoin="round"/>
                <path d="m8 12 2.5 2.5L16 9" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
            <strong>{{ assetsAvailable() ? 'Aucun actif acquis dans le parc en ' + selectedYear() : 'Graphique indisponible' }}</strong>
            <span>{{ assetsAvailable() ? 'Les données apparaîtront ici lorsqu’elles seront disponibles.' : 'Impossible de charger les immobilisations.' }}</span>
          </div>
        </div>
      </section>

      <section class="dashboard-panel dashboard-assets-panel">
        <div class="dashboard-panel-heading dashboard-table-heading">
          <div>
            <h2>Parc immobilisé</h2>
            <p>Actifs enregistrés et leurs principales informations.</p>
          </div>
        </div>
        <ui-data-table
          [columns]="assetColumns"
          [data]="assetRows()"
          [loading]="loading()"
          [toolbar]="true"
          filterPlaceholder="Rechercher un actif…"
          [pageSizeOptions]="[5, 10, 25]"
          emptyIcon="◈"
          [emptyTitle]="assetsAvailable() ? 'Aucun actif à afficher' : 'Parc immobilisé indisponible'"
          [emptyDesc]="assetsAvailable() ? 'Les immobilisations enregistrées apparaîtront ici.' : 'Impossible de charger les immobilisations.'"
        ></ui-data-table>
      </section>
    </div>
  `,
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly currentYear = new Date().getFullYear();
  immobils = signal<any[]>([]);
  mouvements = signal<any[]>([]);
  cessions = signal<any[]>([]);
  assetsAvailable = signal(false);
  movementsAvailable = signal(false);
  disposalsAvailable = signal(false);
  loading = signal(true);
  loadError = signal('');
  selectedYear = signal(this.currentYear);

  @ViewChild('acquisitionChart') acquisitionChartRef?: ElementRef<HTMLCanvasElement>;
  private chartInstance?: Chart;
  private chartReady = false;

  readonly yearOptions = computed(() => {
    const years = new Set<number>([this.currentYear]);
    this.immobils().forEach((asset) => {
      const year = this.yearOf(asset.dateAcquisition);
      if (year !== null) years.add(year);
    });
    return [...years].sort((a, b) => b - a);
  });

  readonly selectedYearAssets = computed(() =>
    this.immobils().filter((asset) => this.yearOf(asset.dateAcquisition) === this.selectedYear())
  );

  readonly monthlyAcquisitionValues = computed(() => {
    const totals = Array<number>(12).fill(0);
    this.selectedYearAssets().forEach((asset) => {
      const month = Number(String(asset.dateAcquisition).slice(5, 7)) - 1;
      const amount = Number(asset.valeur ?? 0);
      if (month >= 0 && month < 12 && Number.isFinite(amount)) totals[month] += amount;
    });
    return totals;
  });

  readonly totalVal = computed(() =>
    this.immobils().reduce((sum, asset) => {
      const amount = Number(asset.valeur ?? 0);
      return sum + (Number.isFinite(amount) ? amount : 0);
    }, 0)
  );

  readonly metrics = computed<DashboardMetric[]>(() => {
    const previousYear = this.currentYear - 1;
    const yearAssets = this.immobils().filter((asset) => this.yearOf(asset.dateAcquisition) === this.currentYear);
    const previousYearAssets = this.immobils().filter((asset) => this.yearOf(asset.dateAcquisition) === previousYear);
    const yearMovements = this.mouvements().filter((item) => this.yearOf(item.dateMouvement) === this.currentYear);
    const previousYearMovements = this.mouvements().filter((item) => this.yearOf(item.dateMouvement) === previousYear);
    const yearDisposals = this.cessions().filter((item) => this.yearOf(item.dateCession) === this.currentYear);
    const previousYearDisposals = this.cessions().filter((item) => this.yearOf(item.dateCession) === previousYear);
    const acquisitionValue = this.sumValues(yearAssets);
    const previousAcquisitionValue = this.sumValues(previousYearAssets);

    return [
      {
        label: 'Acquisitions en parc',
        value: yearAssets.length.toLocaleString('fr-FR'),
        comparison: this.percentChange(yearAssets.length, previousYearAssets.length),
        available: this.assetsAvailable(),
        icon: 'acquisitions',
      },
      {
        label: 'Valeur acquise',
        value: this.formatXof(acquisitionValue),
        comparison: this.percentChange(acquisitionValue, previousAcquisitionValue),
        available: this.assetsAvailable(),
        icon: 'value',
      },
      {
        label: 'Mouvements',
        value: yearMovements.length.toLocaleString('fr-FR'),
        comparison: this.percentChange(yearMovements.length, previousYearMovements.length),
        available: this.movementsAvailable(),
        icon: 'movements',
      },
      {
        label: 'Cessions',
        value: yearDisposals.length.toLocaleString('fr-FR'),
        comparison: this.percentChange(yearDisposals.length, previousYearDisposals.length),
        available: this.disposalsAvailable(),
        icon: 'disposals',
      },
    ];
  });

  readonly assetRows = computed(() =>
    [...this.immobils()].sort((a, b) =>
      String(b.dateAcquisition ?? '').localeCompare(String(a.dateAcquisition ?? ''))
    )
  );

  readonly assetColumns: DataTableColumn[] = [
    { key: 'codeFull', label: 'Code actif', sortable: true },
    { key: 'libelle', label: 'Immobilisation', sortable: true },
    {
      key: 'locationLabel',
      label: 'Localisation',
      sortable: true,
      render: (value: string, row: any) => value || row.currentGeoCode || row.geoCode || '—',
    },
    {
      key: 'etat',
      label: 'État',
      sortable: true,
      renderHtml: (value: string) => {
        const states: Record<string, { label: string; tone: string }> = {
          EN_SERVICE: { label: 'En service', tone: 'green' },
          DEGRADE: { label: 'Dégradé', tone: 'amber' },
          HORS_SERVICE: { label: 'Hors service', tone: 'red' },
        };
        const state = states[value];
        return state ? `<span class="badge-pill ${state.tone}">${state.label}</span>` : '—';
      },
    },
    {
      key: 'dateAcquisition',
      label: 'Date d’acquisition',
      sortable: true,
      render: (value: string) => this.formatDate(value),
    },
    {
      key: 'valeur',
      label: 'Valeur d’origine',
      sortable: true,
      render: (value: number) => this.formatXof(value),
    },
  ];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadData();
  }

  ngAfterViewInit() {
    this.chartReady = true;
    this.renderChart();
  }

  async loadData() {
    this.loading.set(true);
    this.loadError.set('');
    const [assets, movements, disposals] = await Promise.allSettled([
      this.api.getImmobilisations(),
      this.api.getMouvements(),
      this.api.getCessions(),
    ]);

    this.immobils.set(assets.status === 'fulfilled' ? this.api.extractList(assets.value) : []);
    this.mouvements.set(movements.status === 'fulfilled' ? this.api.extractList(movements.value) : []);
    this.cessions.set(disposals.status === 'fulfilled' ? this.api.extractList(disposals.value) : []);
    this.assetsAvailable.set(assets.status === 'fulfilled');
    this.movementsAvailable.set(movements.status === 'fulfilled');
    this.disposalsAvailable.set(disposals.status === 'fulfilled');

    const failedRequests = [
      assets.status === 'rejected' ? 'les immobilisations' : null,
      movements.status === 'rejected' ? 'les mouvements' : null,
      disposals.status === 'rejected' ? 'les cessions' : null,
    ].filter((item): item is string => item !== null);
    if (failedRequests.length > 0) {
      this.loadError.set(`Impossible de charger ${failedRequests.join(', ')}. Certaines données sont indisponibles.`);
    }

    this.loading.set(false);
    this.renderChart();
  }

  changeYear(value: string) {
    const year = Number(value);
    if (!this.yearOptions().includes(year)) return;
    this.selectedYear.set(year);
    this.renderChart();
  }

  formatXof(value: number | null | undefined): string {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
    return `${Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} XOF`;
  }

  formatNumber(value: number): string {
    return value.toLocaleString('fr-FR');
  }

  formatDate(value: string | null | undefined): string {
    if (!value) return '—';
    const year = this.yearOf(value);
    const month = Number(value.slice(5, 7));
    const day = Number(value.slice(8, 10));
    if (year === null || month < 1 || month > 12 || day < 1 || day > 31) return '—';
    return new Date(year, month - 1, day).toLocaleDateString('fr-FR');
  }

  comparisonClass(value: number | null): string {
    if (value === null) return 'is-unavailable';
    return value >= 0 ? 'is-up' : 'is-down';
  }

  comparisonText(value: number | null): string {
    if (value === null) return `Comparaison ${this.currentYear - 1} indisponible`;
    const sign = value > 0 ? '+' : '';
    return `${sign}${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}% vs ${this.currentYear - 1}`;
  }

  private percentChange(current: number, previous: number): number | null {
    if (previous <= 0) return null;
    return Math.round(((current - previous) / previous) * 1000) / 10;
  }

  private sumValues(assets: any[]): number {
    return assets.reduce((sum, asset) => {
      const value = Number(asset.valeur ?? 0);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);
  }

  private yearOf(value: string | null | undefined): number | null {
    if (!value || !/^\d{4}-\d{2}-\d{2}/.test(value)) return null;
    return Number(value.slice(0, 4));
  }

  private renderChart() {
    const canvas = this.acquisitionChartRef?.nativeElement;
    if (!this.chartReady || !canvas) return;
    this.chartInstance?.destroy();

    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#167D6D';
    const grid = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#E1ECE8';
    const muted = getComputedStyle(document.documentElement).getPropertyValue('--text-3').trim() || '#6D8580';
    const labels = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

    this.chartInstance = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Valeur acquise',
          data: this.monthlyAcquisitionValues(),
          borderColor: accent,
          backgroundColor: 'rgba(22,125,109,0.10)',
          borderWidth: 2.5,
          pointRadius: 3,
          pointHoverRadius: 5,
          pointBackgroundColor: accent,
          pointBorderColor: '#FFFFFF',
          pointBorderWidth: 2,
          fill: true,
          tension: 0.35,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#193A3C',
            titleColor: '#FFFFFF',
            bodyColor: '#E8F4F1',
            borderColor: grid,
            borderWidth: 1,
            padding: 12,
            displayColors: false,
            callbacks: {
              title: (items) => `${items[0].label} ${this.selectedYear()}`,
              label: (context) => this.formatXof(context.parsed.y),
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: muted, maxRotation: 0, autoSkip: true, font: { size: 11 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: grid },
            border: { display: false },
            ticks: {
              color: muted,
              maxTicksLimit: 6,
              font: { size: 11 },
              callback: (value) => Number(value).toLocaleString('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }),
            },
          },
        },
      },
    });
  }

  ngOnDestroy() {
    this.chartInstance?.destroy();
  }
}
