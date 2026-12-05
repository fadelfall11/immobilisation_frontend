import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import {
  AlertComponent,
  BtnComponent,
  DataTableComponent,
  EmptyStateComponent,
  ModalComponent,
  SpinnerComponent
} from '../../shared/components/ui/ui.components';

type LocationType = 'SITE' | 'BUILDING' | 'FLOOR' | 'ROOM';

interface LocationNode {
  id: number;
  code: string;
  label: string;
  locationType: LocationType;
  parentId: number | null;
  parentLabel?: string;
  geoCode?: string;
  geoLabel?: string;
  path: string;
  depth: number;
  sortOrder: number;
  childrenCount: number;
  assetsCount: number;
  degradedCount: number;
  totalValue: number;
  children: LocationNode[];
  directChildren: any[];
  breakdownByBuilding: any[];
  breakdownByFloor: any[];
  breakdownByRoom: any[];
  stateDistribution: any[];
}

const TYPE_ORDER: LocationType[] = ['SITE', 'BUILDING', 'FLOOR', 'ROOM'];

function num(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeLocationType(value: unknown): LocationType {
  const type = String(value ?? 'SITE').toUpperCase();
  return (TYPE_ORDER.includes(type as LocationType) ? type : 'SITE') as LocationType;
}

function normalizeLocation(raw: any, depth = 0, inheritedPath = ''): LocationNode {
  const id = num(raw?.id ?? raw?.locationId);
  const code = String(raw?.code ?? raw?.locationCode ?? '').trim();
  const label = String(raw?.label ?? raw?.locationLabel ?? '').trim();
  const children = Array.isArray(raw?.children) ? raw.children.map((child: any) => normalizeLocation(child, depth + 1)) : [];
  const computedPath = String((raw?.path ?? raw?.locationPath ?? inheritedPath) || [label].filter(Boolean).join(' / '));
  const node: LocationNode = {
    id,
    code,
    label,
    locationType: normalizeLocationType(raw?.locationType),
    parentId: raw?.parentId != null ? num(raw.parentId) : null,
    parentLabel: raw?.parentLabel ?? undefined,
    geoCode: raw?.geoCode ?? undefined,
    geoLabel: raw?.geoLabel ?? undefined,
    path: computedPath,
    depth: raw?.depth != null ? num(raw.depth) : depth,
    sortOrder: num(raw?.sortOrder),
    childrenCount: num(raw?.childrenCount ?? children.length),
    assetsCount: num(raw?.assetsCount),
    degradedCount: num(raw?.degradedCount),
    totalValue: num(raw?.totalValue),
    children: [],
    directChildren: Array.isArray(raw?.directChildren) ? raw.directChildren : [],
    breakdownByBuilding: Array.isArray(raw?.breakdownByBuilding) ? raw.breakdownByBuilding : [],
    breakdownByFloor: Array.isArray(raw?.breakdownByFloor) ? raw.breakdownByFloor : [],
    breakdownByRoom: Array.isArray(raw?.breakdownByRoom) ? raw.breakdownByRoom : [],
    stateDistribution: Array.isArray(raw?.stateDistribution) ? raw.stateDistribution : [],
  };
  node.children = children.map((child: any) => normalizeLocation(
    { ...child, path: child.path || `${node.path}${child.label ? ` / ${child.label}` : ''}`, depth: child.depth ?? node.depth + 1 },
    child.depth ?? node.depth + 1,
    `${node.path}${child.label ? ` / ${child.label}` : ''}`
  ));
  return node;
}

function flattenLocations(nodes: LocationNode[], output: LocationNode[] = []): LocationNode[] {
  for (const node of nodes) {
    output.push(node);
    flattenLocations(node.children, output);
  }
  return output;
}

function visibleNodes(nodes: LocationNode[], collapsed: Set<number>, output: LocationNode[] = []): LocationNode[] {
  for (const node of nodes) {
    output.push(node);
    if (!collapsed.has(node.id)) visibleNodes(node.children, collapsed, output);
  }
  return output;
}

function normalizeAsset(raw: any): any {
  return {
    ...raw,
    valeur: num(raw?.valeur),
    locationId: raw?.locationId != null ? num(raw.locationId) : null,
    locationCode: raw?.locationCode ?? raw?.currentGeoCode ?? '',
    locationLabel: raw?.locationLabel ?? raw?.geoLibelle ?? '',
    locationPath: raw?.locationPath ?? raw?.locationLabel ?? raw?.currentGeoCode ?? '',
  };
}

function isServiceState(value: string): boolean {
  const s = String(value || '').toLowerCase();
  return !s || s.includes('bon') || s.includes('service') || s.includes('neuf');
}

function isDegradedState(value: string): boolean {
  const s = String(value || '').toLowerCase();
  return s.includes('hors') || s.includes('degrad') || s.includes('repar') || s.includes('panne');
}

function isExitedState(value: string): boolean {
  const s = String(value || '').toLowerCase();
  return s.includes('cédé') || s.includes('cede') || s.includes('sortie');
}

function badgeColor(type: LocationType): string {
  switch (type) {
    case 'SITE': return 'var(--blue)';
    case 'BUILDING': return 'var(--accent)';
    case 'FLOOR': return 'var(--amber)';
    case 'ROOM': return 'var(--green)';
    default: return 'var(--text-3)';
  }
}

@Component({
  selector: 'app-localisations',
  standalone: true,
  imports: [CommonModule, FormsModule, AlertComponent, BtnComponent, DataTableComponent, EmptyStateComponent, ModalComponent, SpinnerComponent],
  styles: [`
    .locations-grid { display:grid; grid-template-columns: 340px minmax(0, 1fr); gap: 22px; }
    .tree-shell { display:flex; flex-direction:column; min-height: 720px; }
    .tree-list { padding: 10px; display:flex; flex-direction:column; gap: 6px; }
    .tree-node {
      display:flex; align-items:center; gap:10px; width:100%;
      min-height: 54px; border-radius: 16px; border:1px solid var(--border);
      background:#fff; color:var(--text-2); transition:all .2s var(--ease);
    }
    .tree-node:hover { transform: translateY(-1px); border-color: var(--border-md); box-shadow: var(--shadow-sm); }
    .tree-node.active { border-color: rgba(37,99,235,0.24); background: #f8fbff; box-shadow: var(--shadow-sm); }
    .tree-node-toggle {
      width:28px; height:28px; border-radius:10px; border:1px solid var(--border);
      background:var(--surface-1); display:grid; place-items:center; color:var(--text-3);
    }
    .tree-node-icon {
      width:34px; height:34px; border-radius:12px; display:grid; place-items:center; color:#fff;
      box-shadow: inset 0 1px 0 rgba(255,255,255,.25);
    }
    .tree-node-copy { min-width:0; text-align:left; flex:1; }
    .tree-node-title { font-size:13px; font-weight:700; color:var(--text-1); }
    .tree-node-meta { font-size:11px; color:var(--text-3); display:flex; gap:8px; flex-wrap:wrap; }
    .detail-grid { display:grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .detail-stat {
      padding:18px; border-radius:18px; border:1px solid var(--border); background:#fff; box-shadow: var(--shadow-xs);
    }
    .detail-stat-label { font-size:10px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--text-4); margin-bottom:8px; }
    .detail-stat-value { font-size:24px; font-weight:800; color:var(--text-1); letter-spacing:-.03em; }
    .detail-card { padding: 22px; border-bottom:1px solid var(--border); }
    .detail-card:last-child { border-bottom: none; }
    .path-chip {
      display:inline-flex; align-items:center; gap:8px; padding:8px 12px; border-radius:999px;
      border:1px solid var(--border); background:#fff; color:var(--text-2); font-size:12px; font-weight:600;
    }
    .state-line { display:flex; align-items:center; gap:12px; }
    .state-line-bar { flex:1; height:8px; border-radius:999px; background:var(--surface-2); overflow:hidden; }
    .state-line-bar > span { display:block; height:100%; border-radius:inherit; background: linear-gradient(90deg, var(--accent), #60a5fa); }
    .child-cards { display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
    .child-card { padding:16px; border-radius:16px; border:1px solid var(--border); background:#fff; }
    .filter-grid { display:grid; grid-template-columns: 1fr auto; gap: 14px; align-items:center; }
    .location-form-grid { display:grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
    .hint-box { padding:14px 16px; border-radius:16px; background: var(--blue-soft); border:1px solid var(--border); color:var(--text-2); font-size:12px; }
    @media (max-width: 1180px) {
      .locations-grid { grid-template-columns: 1fr; }
      .tree-shell { min-height: auto; }
    }
    @media (max-width: 820px) {
      .detail-grid, .location-form-grid, .filter-grid { grid-template-columns: 1fr; }
    }
  `],
  template: `
    <div class="page-shell page-in">
      <div class="page-header animate-stagger">
        <div class="page-title-group">
          <div class="page-eyebrow">Structure patrimoniale</div>
          <h1 class="page-title">Localisations hiérarchiques</h1>
          <p class="page-subtitle">
            Arborescence multi-niveaux, indicateurs par emplacement et pilotage du parc par site, bâtiment, étage et local.
          </p>
        </div>

        <div class="page-hero-actions">
          <div class="stat-chips-row">
            <div class="stat-chip stat-chip-indigo">
              <span class="stat-chip-label">Sites</span>
              <span class="stat-chip-value">{{ numDash('totalSites') }}</span>
            </div>
            <div class="stat-chip stat-chip-violet">
              <span class="stat-chip-label">Bâtiments</span>
              <span class="stat-chip-value">{{ numDash('totalBuildings') }}</span>
            </div>
            <div class="stat-chip stat-chip-amber">
              <span class="stat-chip-label">Locaux</span>
              <span class="stat-chip-value">{{ numDash('totalRooms') }}</span>
            </div>
            <div class="stat-chip stat-chip-emerald">
              <span class="stat-chip-label">Valeur logée</span>
              <span class="stat-chip-value">{{ fmtShort(numDash('totalValue')) }}</span>
            </div>
          </div>

          <div class="section-toolbar-actions">
            <ui-btn variant="surface" (click)="openCreate('SITE')">
              Nouveau site
            </ui-btn>
            <ui-btn (click)="openCreate(nextTypeForSelected())">
              Nouvel emplacement
            </ui-btn>
          </div>
        </div>
      </div>

      <ui-alert *ngIf="success()" type="success">{{ success() }}</ui-alert>
      <div *ngIf="success()" style="margin-bottom:18px"></div>
      <ui-alert *ngIf="error()" type="error">{{ error() }}</ui-alert>
      <div *ngIf="error()" style="margin-bottom:18px"></div>

      <div class="locations-grid">
        <div class="glow-card tree-shell animate-stagger">
          <div class="glow-card-inner">
            <div class="section-toolbar">
              <div>
                <div class="section-title">Arborescence</div>
                <div class="section-subtitle">Navigation hiérarchique temps réel</div>
              </div>

              <div class="section-toolbar-actions">
                <div class="search-premium" style="min-width:230px">
                  <svg class="search-premium-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>
                  <input [ngModel]="treeSearch()" (ngModelChange)="treeSearch.set($event)" placeholder="Rechercher un emplacement..." />
                </div>
                <ui-btn variant="ghost" size="sm" (click)="toggleExpandAll()">
                  {{ allExpanded() ? 'Réduire' : 'Déployer' }}
                </ui-btn>
              </div>
            </div>

            <div *ngIf="loading()" style="display:flex;justify-content:center;padding:60px">
              <ui-spinner [size]="34"></ui-spinner>
            </div>

            <div *ngIf="!loading() && treeRows().length === 0">
              <ui-empty-state icon="📍" title="Aucune localisation" desc="Créez votre première structure pour organiser le parc." />
            </div>

            <div *ngIf="!loading() && treeRows().length > 0" class="tree-list">
              <button
                *ngFor="let node of treeRows()"
                type="button"
                class="tree-node"
                [class.active]="selectedId() === node.id"
                [style.paddingLeft.px]="14 + (node.depth * 18)"
                (click)="selectLocation(node.id)">
                <button
                  *ngIf="node.children.length > 0"
                  type="button"
                  class="tree-node-toggle"
                  (click)="toggleCollapse(node.id); $event.stopPropagation()">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path [attr.d]="isCollapsed(node.id) ? 'M9 18l6-6-6-6' : 'M6 9l6 6 6-6'"></path>
                  </svg>
                </button>
                <span *ngIf="node.children.length === 0" style="width:28px"></span>

                <span class="tree-node-icon" [style.background]="nodeColor(node.locationType)">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path [attr.d]="nodeIcon(node.locationType)"></path>
                  </svg>
                </span>

                <span class="tree-node-copy">
                  <span class="tree-node-title">{{ node.label }}</span>
                  <span class="tree-node-meta">
                    <span>{{ typeLabel(node.locationType) }}</span>
                    <span>{{ node.code }}</span>
                    <span>{{ node.assetsCount }} actif(s)</span>
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-6">
          <div class="glow-card animate-stagger stagger-2">
            <div class="glow-card-inner">
              <div *ngIf="detailLoading()" style="display:flex;justify-content:center;padding:70px">
                <ui-spinner [size]="34"></ui-spinner>
              </div>

              <div *ngIf="!detailLoading() && detail()" class="scale-in">
                <div class="detail-card">
                  <div style="display:flex;justify-content:space-between;gap:20px;align-items:flex-start;flex-wrap:wrap">
                    <div>
                      <div class="page-eyebrow" style="margin-bottom:8px">{{ typeLabel(detail()!.locationType) }}</div>
                      <div class="section-title" style="margin-bottom:6px">{{ detail()!.label }}</div>
                      <div class="section-subtitle">{{ detail()!.code }} · {{ detail()!.geoLabel || detail()!.geoCode || 'Axe interne' }}</div>
                    </div>
                    <div class="section-toolbar-actions">
                      <ui-btn variant="surface" (click)="openCreate(nextType(detail()!.locationType), detail()!)">Ajouter un enfant</ui-btn>
                      <ui-btn variant="ghost" (click)="openEdit()">Modifier</ui-btn>
                      <ui-btn variant="danger" (click)="deleteSelected()">Supprimer</ui-btn>
                    </div>
                  </div>

                  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px">
                    <span class="path-chip">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 20l-5.447-2.724A1 1 0 013 16.382V7.618a1 1 0 01.553-.894L9 4m0 16V4m0 16l6-3m-6-13l6 3m0 10l5.447-2.724A1 1 0 0021 16.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4"/></svg>
                      {{ detail()!.path }}
                    </span>
                    <span class="path-chip" *ngIf="detail()!.parentLabel">Parent · {{ detail()!.parentLabel }}</span>
                    <span class="path-chip">Niveau {{ detail()!.depth + 1 }}</span>
                  </div>
                </div>

                <div class="detail-card">
                  <div class="detail-grid">
                    <div class="detail-stat">
                      <div class="detail-stat-label">Actifs rattachés</div>
                      <div class="detail-stat-value">{{ detail()!.assetsCount }}</div>
                    </div>
                    <div class="detail-stat">
                      <div class="detail-stat-label">Emplacements enfants</div>
                      <div class="detail-stat-value">{{ detail()!.childrenCount }}</div>
                    </div>
                    <div class="detail-stat">
                      <div class="detail-stat-label">États dégradés</div>
                      <div class="detail-stat-value">{{ detail()!.degradedCount }}</div>
                    </div>
                    <div class="detail-stat">
                      <div class="detail-stat-label">Valeur totale</div>
                      <div class="detail-stat-value">{{ fmtShort(detail()!.totalValue) }}</div>
                    </div>
                  </div>
                </div>

                <div class="detail-card">
                  <div class="section-title" style="margin-bottom:14px">Répartition des états</div>
                  <div *ngIf="(detail()!.stateDistribution || []).length === 0">
                    <ui-empty-state icon="📊" title="Pas encore de distribution d'état" desc="Les actifs de cet emplacement apparaîtront ici." />
                  </div>
                  <div *ngIf="(detail()!.stateDistribution || []).length > 0" class="flex flex-col gap-3">
                    <div class="state-line" *ngFor="let item of detail()!.stateDistribution">
                      <div style="width:130px;font-size:12px;font-weight:700;color:var(--text-2)">{{ item.etat || 'Non renseigné' }}</div>
                      <div class="state-line-bar">
                        <span [style.width.%]="statePct(item.count)"></span>
                      </div>
                      <div style="min-width:88px;text-align:right;font-size:12px;color:var(--text-3)">{{ item.count || 0 }} actif(s)</div>
                    </div>
                  </div>
                </div>

                <div class="detail-card">
                  <div class="section-title" style="margin-bottom:14px">Sous-structures directes</div>
                  <div *ngIf="(detail()!.directChildren || []).length === 0">
                    <ui-empty-state icon="🧭" title="Aucun enfant direct" desc="Ajoutez un sous-emplacement pour compléter l'arborescence." />
                  </div>
                  <div *ngIf="(detail()!.directChildren || []).length > 0" class="child-cards">
                    <div class="child-card" *ngFor="let child of detail()!.directChildren">
                      <div style="font-size:10px;font-weight:700;color:var(--text-4);letter-spacing:.12em;text-transform:uppercase;margin-bottom:8px">
                        {{ typeLabel(child.locationType) }}
                      </div>
                      <div class="text-[14px] font-bold text-text-1">{{ child.label }}</div>
                      <div class="text-[12px] text-text-3 mt-1">{{ child.code }}</div>
                      <div style="display:flex;justify-content:space-between;gap:12px;margin-top:14px;font-size:12px;color:var(--text-2)">
                        <span>{{ child.assetsCount || 0 }} actif(s)</span>
                        <span>{{ fmtShort(child.totalValue || 0) }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div *ngIf="!detailLoading() && !detail()" style="padding:70px 24px">
                <ui-empty-state icon="🗺️" title="Sélectionnez une localisation" desc="Choisissez un nœud de l'arborescence pour afficher ses KPIs et ses immobilisations." />
              </div>
            </div>
          </div>

          <div class="glow-card animate-stagger stagger-3">
            <div class="glow-card-inner">
              <div class="section-toolbar">
                <div>
                  <div class="section-title">Immobilisations de l'emplacement</div>
                  <div class="section-subtitle">{{ detail()?.path || 'Sélection en cours' }}</div>
                </div>
                <div class="status-filter-row">
                  <button type="button" class="status-pill" [class.active]="assetEtat() === 'all'" (click)="assetEtat.set('all')">Tous</button>
                  <button type="button" class="status-pill" [class.active]="assetEtat() === 'service'" (click)="assetEtat.set('service')">
                    <span class="status-pill-dot green"></span> En service
                  </button>
                  <button type="button" class="status-pill" [class.active]="assetEtat() === 'degrade'" (click)="assetEtat.set('degrade')">
                    <span class="status-pill-dot red"></span> Dégradés
                  </button>
                  <button type="button" class="status-pill" [class.active]="assetEtat() === 'sortie'" (click)="assetEtat.set('sortie')">
                    <span class="status-pill-dot red"></span> Sortis
                  </button>
                </div>
              </div>

              <div style="padding:20px 24px 0">
                <div class="filter-grid">
                  <div class="search-premium">
                    <svg class="search-premium-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>
                    <input [ngModel]="assetSearch()" (ngModelChange)="assetSearch.set($event)" placeholder="Rechercher par code, libellé ou chemin de localisation..." />
                  </div>
                  <ui-btn variant="ghost" size="sm" (click)="reloadAssets()" [disabled]="!selectedId()">Rafraîchir</ui-btn>
                </div>
              </div>

              <div style="padding:12px 8px 8px">
                <ui-data-table
                  [toolbar]="false"
                  [columns]="assetColumns"
                  [data]="filteredAssets()"
                  [loading]="assetsLoading()"
                  [pageSizeOptions]="[8, 16, 32]"
                  emptyIcon="📦"
                  emptyTitle="Aucune immobilisation"
                  emptyDesc="Aucun actif n'est encore rattaché à cette localisation."
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <ui-modal
        [open]="showForm()"
        (close)="closeForm()"
        [title]="editingId() ? 'Modifier la localisation' : 'Créer une localisation'"
        eyebrow="Structure patrimoniale"
        subtitle="Configurez les codes, la hiérarchie et le rattachement géographique de vos emplacements."
        tone="indigo"
        [showFooter]="true"
        [fitViewport]="true"
        [bodyPadding]="'20px 22px'"
        [width]="760">
        <div class="form-modal-stack">
          <ui-alert *ngIf="formError()" type="error">{{ formError() }}</ui-alert>

          <div class="hint-box">
            Le parent est filtré automatiquement selon le type choisi : un bâtiment dépend d'un site, un étage d'un bâtiment et un local d'un étage.
          </div>

          <div class="location-form-grid">
            <div class="pro-field">
              <label class="pro-label">Code *</label>
              <input class="pro-input" [(ngModel)]="form.code" maxlength="50" required placeholder="Ex: ABJ-SI-01" />
            </div>
            <div class="pro-field">
              <label class="pro-label">Libellé *</label>
              <input class="pro-input" [(ngModel)]="form.label" maxlength="160" required placeholder="Ex: Siège Abidjan" />
            </div>
            <div class="pro-field">
              <label class="pro-label">Type *</label>
              <select class="pro-select" [(ngModel)]="form.locationType" (ngModelChange)="onFormTypeChange($event)">
                <option *ngFor="let type of typeOptions" [value]="type">{{ typeLabel(type) }}</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">Parent</label>
              <select class="pro-select" [ngModel]="form.parentId ?? ''" (ngModelChange)="form.parentId = toNullableNumber($event)">
                <option value="">Aucun parent</option>
                <option *ngFor="let item of parentOptions()" [ngValue]="item.id">{{ item.path }}</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">
                Code géographique
                <span *ngIf="form.locationType === 'SITE'">*</span>
              </label>
              <input class="pro-input" [(ngModel)]="form.geoCode" maxlength="10" [required]="form.locationType === 'SITE'" placeholder="Ex: ABJ" />
            </div>
            <div class="pro-field">
              <label class="pro-label">Ordre d'affichage</label>
              <input class="pro-input" type="number" min="0" step="1" [ngModel]="form.sortOrder" (ngModelChange)="form.sortOrder = numInput($event)" placeholder="0" />
            </div>
          </div>

        </div>
        <div modal-footer class="form-modal-actions">
          <ui-btn variant="ghost" (click)="closeForm()">Annuler</ui-btn>
          <ui-btn (click)="save()" [loading]="saving()" [disabled]="saving() || !canSave()">
            {{ editingId() ? 'Enregistrer les modifications' : 'Créer la localisation' }}
          </ui-btn>
        </div>
      </ui-modal>
    </div>
  `
})
export class LocalisationsComponent implements OnInit {
  loading = signal(true);
  detailLoading = signal(false);
  assetsLoading = signal(false);
  saving = signal(false);
  tree = signal<LocationNode[]>([]);
  dashboard = signal<any>({});
  selectedId = signal<number | null>(null);
  collapsedIds = signal<Set<number>>(new Set<number>());
  treeSearch = signal('');
  detail = signal<LocationNode | null>(null);
  assets = signal<any[]>([]);
  assetSearch = signal('');
  assetEtat = signal<'all' | 'service' | 'degrade' | 'sortie'>('all');
  showForm = signal(false);
  editingId = signal<number | null>(null);
  formError = signal('');
  success = signal('');
  error = signal('');

  typeOptions: LocationType[] = ['SITE', 'BUILDING', 'FLOOR', 'ROOM'];

  form: { code: string; label: string; locationType: LocationType; parentId: number | null; geoCode: string; sortOrder: number } = {
    code: '',
    label: '',
    locationType: 'SITE',
    parentId: null,
    geoCode: '',
    sortOrder: 0,
  };

  readonly flatTree = computed(() => flattenLocations(this.tree()));
  readonly allExpanded = computed(() => this.collapsedIds().size === 0);
  readonly treeRows = computed(() => {
    const query = this.treeSearch().trim().toLowerCase();
    if (query) {
      return this.flatTree().filter(node =>
        [node.label, node.code, node.path, node.geoCode, node.geoLabel]
          .map(value => String(value ?? '').toLowerCase())
          .some(value => value.includes(query))
      );
    }
    return visibleNodes(this.tree(), this.collapsedIds());
  });
  // Keep this as a method, not a computed signal: form.locationType is a
  // plain field, so a computed value would not be invalidated when the type changes.
  parentOptions(type: LocationType = this.form.locationType): LocationNode[] {
    const expectedParentType = this.parentTypeFor(type);
    if (!expectedParentType) return [];
    const blockedIds = new Set<number>();
    if (this.editingId()) {
      this.collectDescendantIds(this.editingId()!, blockedIds);
      blockedIds.add(this.editingId()!);
    }
    return this.flatTree()
      .filter(node => node.locationType === expectedParentType)
      .filter(node => !blockedIds.has(node.id))
      .sort((a, b) => a.path.localeCompare(b.path, 'fr', { sensitivity: 'base' }));
  }
  readonly filteredAssets = computed(() => {
    const query = this.assetSearch().trim().toLowerCase();
    return this.assets().filter(asset => {
      const haystack = [asset.codeFull, asset.libelle, asset.locationPath, asset.locationCode, asset.locationLabel, asset.etat]
        .map((value: unknown) => String(value ?? '').toLowerCase())
        .join(' ');
      const matchesSearch = !query || haystack.includes(query);
      const etat = String(asset.etat ?? '');
      const matchesState =
        this.assetEtat() === 'all' ||
        (this.assetEtat() === 'service' && isServiceState(etat)) ||
        (this.assetEtat() === 'degrade' && isDegradedState(etat)) ||
        (this.assetEtat() === 'sortie' && isExitedState(etat));
      return matchesSearch && matchesState;
    });
  });

  assetColumns = [
    {
      key: 'codeFull',
      label: 'Code',
      sortable: true,
      renderHtml: (value: unknown) => `<span style="font-family:var(--mono);font-size:12px;color:var(--accent-hover);font-weight:700">${String(value || '—')}</span>`
    },
    {
      key: 'libelle',
      label: 'Immobilisation',
      sortable: true,
      renderHtml: (value: unknown) => `<span style="font-weight:700;color:var(--text-1)">${String(value || '—')}</span>`
    },
    {
      key: 'locationPath',
      label: 'Chemin',
      sortable: true,
      renderHtml: (value: unknown) => `<span style="color:var(--text-2)">${String(value || '—')}</span>`
    },
    {
      key: 'etat',
      label: 'État',
      sortable: true,
      renderHtml: (value: unknown) => this.stateBadge(String(value || 'Non renseigné'))
    },
    {
      key: 'valeur',
      label: 'Valeur',
      sortable: true,
      render: (value: unknown) => `${num(value).toLocaleString('fr-FR')} XOF`
    },
  ];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.load();
  }

  async load(preferredSelectionId?: number | null) {
    this.loading.set(true);
    this.error.set('');
    try {
      const [treePayload, dashboardPayload] = await Promise.all([
        this.api.getLocalisationsTree().catch(() => ({ data: [] })),
        this.api.getLocalisationsDashboard().catch(() => ({ data: {} })),
      ]);

      const treeData = this.api.extractList((treePayload as any)?.data ?? treePayload).map((node: any) => normalizeLocation(node));
      this.tree.set(treeData);
      this.dashboard.set((dashboardPayload as any)?.data ?? dashboardPayload ?? {});
      this.collapsedIds.set(new Set<number>());

      const flat = flattenLocations(treeData);
      const nextId = preferredSelectionId && flat.some(node => node.id === preferredSelectionId)
        ? preferredSelectionId
        : this.selectedId() && flat.some(node => node.id === this.selectedId())
          ? this.selectedId()
          : flat[0]?.id ?? null;
      this.selectedId.set(nextId);

      if (nextId != null) {
        await this.loadSelection(nextId);
      } else {
        this.detail.set(null);
        this.assets.set([]);
      }
    } catch (e: any) {
      this.error.set(e?.message || 'Impossible de charger les localisations.');
    } finally {
      this.loading.set(false);
    }
  }

  async selectLocation(id: number) {
    this.selectedId.set(id);
    await this.loadSelection(id);
  }

  async loadSelection(id: number) {
    this.detailLoading.set(true);
    this.assetsLoading.set(true);
    try {
      const [detailPayload, assetsPayload] = await Promise.all([
        this.api.getLocalisation(id).catch(() => ({ data: this.flatTree().find(node => node.id === id) })),
        this.api.getLocalisationImmobilisations(id).catch(() => ({ data: [] })),
      ]);
      const detailRaw = (detailPayload as any)?.data ?? detailPayload;
      this.detail.set(detailRaw ? normalizeLocation(detailRaw) : null);
      const assetList = this.api.extractList((assetsPayload as any)?.data ?? assetsPayload).map((asset: any) => normalizeAsset(asset));
      this.assets.set(assetList);
    } catch (e: any) {
      this.error.set(e?.message || 'Impossible de charger le détail de la localisation.');
    } finally {
      this.detailLoading.set(false);
      this.assetsLoading.set(false);
    }
  }

  async reloadAssets() {
    if (this.selectedId() == null) return;
    await this.loadSelection(this.selectedId()!);
  }

  openCreate(type: LocationType, parent?: LocationNode | null) {
    const safeType = this.typeOptions.includes(type) ? type : 'SITE';
    this.editingId.set(null);
    this.formError.set('');
    this.form = {
      code: '',
      label: '',
      locationType: safeType,
      parentId: parent?.id ?? (safeType === 'SITE' ? null : this.defaultParentIdForType(safeType)),
      geoCode: parent?.geoCode ?? this.selectedSiteGeo(parent?.id ?? this.selectedId()),
      sortOrder: 0,
    };
    this.ensureValidParent();
    this.showForm.set(true);
  }

  openEdit() {
    const current = this.detail();
    if (!current) return;
    this.editingId.set(current.id);
    this.formError.set('');
    this.form = {
      code: current.code,
      label: current.label,
      locationType: current.locationType,
      parentId: current.parentId,
      geoCode: current.geoCode || '',
      sortOrder: current.sortOrder || 0,
    };
    this.ensureValidParent();
    this.showForm.set(true);
  }

  closeForm() {
    this.showForm.set(false);
    this.formError.set('');
  }

  onFormTypeChange(value: string) {
    this.form.locationType = normalizeLocationType(value);
    this.ensureValidParent();
  }

  ensureValidParent() {
    const allowedIds = new Set(this.parentOptions().map(item => item.id));
    if (this.form.locationType === 'SITE') {
      this.form.parentId = null;
      return;
    }
    if (this.form.parentId == null || allowedIds.has(this.form.parentId)) return;
    this.form.parentId = this.parentOptions()[0]?.id ?? null;
  }

  canSave(): boolean {
    const code = this.form.code.trim();
    const label = this.form.label.trim();
    const geoCode = this.form.geoCode?.trim() || '';
    const order = Number(this.form.sortOrder);
    if (!code || code.length > 50 || !label || label.length > 160) return false;
    if (!['SITE', 'BUILDING', 'FLOOR', 'ROOM'].includes(this.form.locationType)) return false;
    if (geoCode.length > 10 || !Number.isInteger(order) || order < 0) return false;

    if (this.form.locationType === 'SITE') return !!geoCode;
    const expectedParent = this.parentTypeFor(this.form.locationType);
    if (!expectedParent) return false;
    return this.form.parentId != null
      && this.parentOptions().some(item => item.id === this.form.parentId);
  }

  async save() {
    if (!this.canSave()) return;
    this.saving.set(true);
    this.formError.set('');
    try {
      const payload = {
        code: this.form.code.trim(),
        label: this.form.label.trim(),
        locationType: this.form.locationType,
        parentId: this.form.locationType === 'SITE' ? null : this.form.parentId,
        geoCode: this.form.geoCode?.trim() || null,
        sortOrder: this.form.sortOrder || 0,
      };
      const response = this.editingId() != null
        ? await this.api.updateLocalisation(this.editingId()!, payload)
        : await this.api.createLocalisation(payload);
      const savedId = num((response as any)?.data?.id ?? (response as any)?.data?.locationId ?? this.editingId());
      this.closeForm();
      this.success.set(this.editingId() != null ? 'Localisation mise à jour avec succès.' : 'Localisation créée avec succès.');
      await this.load(savedId || this.selectedId());
      window.setTimeout(() => this.success.set(''), 3500);
    } catch (e: any) {
      this.formError.set(e?.message || 'Impossible d’enregistrer la localisation.');
    } finally {
      this.saving.set(false);
    }
  }

  async deleteSelected() {
    const current = this.detail();
    if (!current) return;
    if (!confirm(`Supprimer la localisation "${current.label}" ?`)) return;
    try {
      await this.api.deleteLocalisation(current.id);
      this.success.set('Localisation supprimée avec succès.');
      const fallbackId = current.parentId ?? null;
      await this.load(fallbackId);
      window.setTimeout(() => this.success.set(''), 3500);
    } catch (e: any) {
      this.error.set(e?.message || 'Impossible de supprimer la localisation.');
    }
  }

  toggleCollapse(id: number) {
    const next = new Set(this.collapsedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.collapsedIds.set(next);
  }

  toggleExpandAll() {
    if (this.allExpanded()) {
      const allIds = new Set(this.flatTree().filter(node => node.children.length > 0).map(node => node.id));
      this.collapsedIds.set(allIds);
      return;
    }
    this.collapsedIds.set(new Set<number>());
  }

  isCollapsed(id: number): boolean {
    return this.collapsedIds().has(id);
  }

  statePct(count: unknown): number {
    const total = this.detail()?.assetsCount || 0;
    if (!total) return 0;
    return Math.max(4, Math.round((num(count) / total) * 100));
  }

  numDash(key: string): number {
    return num((this.dashboard() as Record<string, unknown>)[key]);
  }

  typeLabel(type: LocationType | string): string {
    switch (type) {
      case 'SITE': return 'Site';
      case 'BUILDING': return 'Bâtiment';
      case 'FLOOR': return 'Étage';
      case 'ROOM': return 'Local';
      default: return 'Emplacement';
    }
  }

  nodeIcon(type: LocationType | string): string {
    switch (type) {
      case 'SITE': return 'M3 7l9-4 9 4M4 10h16v10H4zM9 21V10m6 11V10';
      case 'BUILDING': return 'M6 22V4a1 1 0 011-1h10a1 1 0 011 1v18M9 7h.01M9 11h.01M9 15h.01M15 7h.01M15 11h.01M15 15h.01M3 22h18';
      case 'FLOOR': return 'M4 20h16M6 16h12M8 12h8M10 8h4';
      case 'ROOM': return 'M4 19h16V5H4zm10 0v-4a2 2 0 00-2-2H8';
      default: return 'M12 21s-6.716-4.314-9.193-7.273A8.962 8.962 0 013 8a9 9 0 1118 0';
    }
  }

  nodeColor(type: LocationType): string {
    return badgeColor(type);
  }

  nextType(type?: LocationType | null): LocationType {
    if (!type) return 'SITE';
    const index = TYPE_ORDER.indexOf(type);
    return TYPE_ORDER[Math.min(index + 1, TYPE_ORDER.length - 1)];
  }

  nextTypeForSelected(): LocationType {
    const current = this.detail();
    if (!current) return 'SITE';
    return this.nextType(current.locationType);
  }

  parentTypeFor(type: LocationType): LocationType | null {
    switch (type) {
      case 'BUILDING': return 'SITE';
      case 'FLOOR': return 'BUILDING';
      case 'ROOM': return 'FLOOR';
      default: return null;
    }
  }

  defaultParentIdForType(type: LocationType): number | null {
    const current = this.detail();
    if (!current) return null;
    if (this.parentTypeFor(type) === current.locationType) return current.id;
    return this.parentOptions(type).find(item => item.locationType === this.parentTypeFor(type))?.id ?? null;
  }

  selectedSiteGeo(locationId: number | null): string {
    if (locationId == null) return '';
    const map = new Map(this.flatTree().map(node => [node.id, node] as const));
    let current = map.get(locationId) ?? null;
    while (current) {
      if (current.locationType === 'SITE') return current.geoCode || current.code || '';
      current = current.parentId != null ? map.get(current.parentId) ?? null : null;
    }
    return '';
  }

  collectDescendantIds(rootId: number, bucket: Set<number>) {
    const map = new Map(this.flatTree().map(node => [node.parentId ?? -1, [] as LocationNode[]]));
    this.flatTree().forEach(node => {
      const parentKey = node.parentId ?? -1;
      const current = map.get(parentKey) ?? [];
      current.push(node);
      map.set(parentKey, current);
    });
    const walk = (id: number) => {
      const children = map.get(id) ?? [];
      children.forEach(child => {
        if (!bucket.has(child.id)) {
          bucket.add(child.id);
          walk(child.id);
        }
      });
    };
    walk(rootId);
  }

  toNullableNumber(value: unknown): number | null {
    if (value === '' || value == null) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  numInput(value: unknown): number {
    return num(value);
  }

  fmtShort(value: number): string {
    if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)} Md`;
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} M`;
    if (value >= 1_000) return `${Math.round(value / 1_000)} K`;
    return value.toLocaleString('fr-FR');
  }

  stateBadge(text: string): string {
    const label = text || 'Non renseigné';
    let color = 'var(--blue)';
    let bg = 'var(--blue-soft)';
    let border = 'var(--border)';
    if (isServiceState(label)) {
      color = 'var(--green)';
      bg = 'var(--green-soft)';
      border = 'var(--green-border)';
    } else if (isDegradedState(label)) {
      color = 'var(--red)';
      bg = 'var(--red-soft)';
      border = 'var(--red-border)';
    }
    return `<span style="display:inline-flex;align-items:center;gap:8px;padding:4px 12px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${color};background:${bg};border:1px solid ${border}">
      <span style="width:7px;height:7px;border-radius:999px;background:${color};display:inline-block"></span>${label}
    </span>`;
  }
}
