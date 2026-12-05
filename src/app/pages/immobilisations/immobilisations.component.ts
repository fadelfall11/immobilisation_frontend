import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { BtnComponent, DataTableComponent, ModalComponent, AlertComponent, SpinnerComponent, EmptyStateComponent } from '../../shared/components/ui/ui.components';
import QRCode from 'qrcode';

function etatColor(e: string) {
  if (!e) return 'default';
  const s = e.toLowerCase();
  if (s.includes('bon') || s.includes('service') || s.includes('neuf')) return 'green';
  if (s.includes('reparer')) return 'amber';
  if (s.includes('hors')) return 'red';
  return 'default';
}

const BADGE_COLORS: Record<string, string> = {
  green: 'color:var(--green);background:var(--green-soft);border:1px solid var(--green-border)',
  amber: 'color:var(--amber);background:var(--amber-soft);border:1px solid var(--amber-border)',
  red:   'color:var(--red);background:var(--red-soft);border:1px solid var(--red-border)',
  blue:  'color:var(--blue);background:var(--blue-soft);border:1px solid var(--border)',
  default: 'color:var(--text-3);background:var(--surface-2);border:1px solid var(--border)',
};
function badge(text: string, color: string) {
  const s = BADGE_COLORS[color] || BADGE_COLORS['default'];
  return `<span style="display:inline-flex;align-items:center;padding:2px 10px;border-radius:99px;font-size:11px;font-weight:600;${s}">${text}</span>`;
}

function stateBadge(text: string) {
  const color = etatColor(text);
  const s = BADGE_COLORS[color] || BADGE_COLORS['default'];
  const dotColor =
    color === 'green' ? 'var(--green)' :
    color === 'red' ? 'var(--red)' :
    color === 'amber' ? 'var(--amber)' :
    'var(--blue)';
  return `<span style="display:inline-flex;align-items:center;gap:8px;padding:4px 12px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;${s}"><span style="width:7px;height:7px;border-radius:50%;background:${dotColor};display:inline-block"></span>${text}</span>`;
}

const METHODS = ['LINEAIRE', 'DEGRESSIF', 'UNITE_OEUVRE'];

@Component({
  selector: 'app-immobilisations',
  standalone: true,
  imports: [CommonModule, FormsModule, BtnComponent, DataTableComponent, ModalComponent, AlertComponent, SpinnerComponent, EmptyStateComponent],
  template: `
    <div class="page-shell page-in">

      <!-- Header -->
      <div class="page-header animate-stagger">
        <div class="page-title-group">
          <div class="page-eyebrow">Patrimoine actif</div>
          <h1 class="page-title">Gestion du parc</h1>
          <p class="page-subtitle">
            <span *ngIf="loading()">Chargement des données du parc...</span>
            <span *ngIf="!loading()">Registre centralisé des actifs, localisation et cycle de vie.</span>
          </p>
        </div>

        <div class="page-hero-actions">
          <div class="stat-chips-row">
            <div class="stat-chip stat-chip-indigo animate-stagger stagger-1">
              <span class="stat-chip-label">Total actifs</span>
              <span class="stat-chip-value">{{data().length}}</span>
            </div>
            <div class="stat-chip stat-chip-violet animate-stagger stagger-2">
              <span class="stat-chip-label">Valeur totale</span>
              <span class="stat-chip-value">{{fmtShort(totalValue())}}</span>
            </div>
            <div class="stat-chip stat-chip-emerald animate-stagger stagger-3">
              <span class="stat-chip-label">En service</span>
              <span class="stat-chip-value">{{countEnService()}}</span>
            </div>
          </div>
        </div>
      </div>

      <ui-alert *ngIf="success()" type="success">{{success()}}</ui-alert>
      <div *ngIf="success()" style="margin-bottom:24px"></div>

      <!-- Table card -->
      <div class="glow-card animate-stagger stagger-3">
        <div class="glow-card-inner">
          <div class="section-toolbar">
            <div class="status-filter-row">
              <button type="button" class="status-pill" [class.active]="activeStatus() === 'all'" (click)="activeStatus.set('all')">Tous</button>
              <button type="button" class="status-pill" [class.active]="activeStatus() === 'service'" (click)="activeStatus.set('service')">
                <span class="status-pill-dot green"></span>
                En service
              </button>
              <button type="button" class="status-pill" [class.active]="activeStatus() === 'cede'" (click)="activeStatus.set('cede')">
                <span class="status-pill-dot red"></span>
                Cédé
              </button>
            </div>

            <div class="section-toolbar-actions">
              <div class="search-premium table-search">
                <svg class="search-premium-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>
                <input placeholder="Rechercher un actif..." [(ngModel)]="search" class="text-text-1" />
              </div>
              <ui-btn variant="surface" (click)="showFilters.set(!showFilters())" [extraStyle]="{height:'42px',borderRadius:'12px'}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" style="margin-right:6px"><path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/></svg>
                {{ showFilters() ? 'Masquer filtres' : 'Filtres avancés' }}
              </ui-btn>
              <ui-btn (click)="openCreate()" [extraStyle]="{height:'42px',padding:'0 20px',borderRadius:'12px'}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="14" height="14"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
                Nouvelle fiche
              </ui-btn>
            </div>
          </div>

          <!-- Advanced search filters -->
          <div *ngIf="showFilters()" class="scale-in" style="padding:18px 24px;border-bottom:1px solid var(--border);display:grid;grid-template-columns:repeat(4,1fr);gap:16px;background:var(--surface-1)">
            <div class="pro-field">
              <label class="pro-label">Site</label>
              <select [ngModel]="searchSiteId()" (ngModelChange)="onSearchSiteChange($event)" class="pro-select">
                <option [value]="null">Tous</option>
                <option *ngFor="let s of siteOptions()" [value]="s.id">{{s.label}}</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">Bâtiment</label>
              <select [ngModel]="searchBuildingId()" (ngModelChange)="onSearchBuildingChange($event)" [disabled]="!searchSiteId()" class="pro-select">
                <option [value]="null">Tous</option>
                <option *ngFor="let b of searchBuildingOptions()" [value]="b.id">{{b.label}}</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">Étage</label>
              <select [ngModel]="searchFloorId()" (ngModelChange)="onSearchFloorChange($event)" [disabled]="!searchBuildingId()" class="pro-select">
                <option [value]="null">Tous</option>
                <option *ngFor="let f of searchFloorOptions()" [value]="f.id">{{f.label}}</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">Local</label>
              <select [ngModel]="searchLocalId()" (ngModelChange)="searchLocalId.set($event)" [disabled]="!searchFloorId()" class="pro-select">
                <option [value]="null">Tous</option>
                <option *ngFor="let r of searchLocalOptions()" [value]="r.id">{{r.label}}</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">État</label>
              <select [ngModel]="searchEtat()" (ngModelChange)="searchEtat.set($event)" class="pro-select">
                <option value="all">Tous</option>
                <option value="EN_SERVICE">En service</option>
                <option value="DEGRADE">Dégradé</option>
                <option value="HORS_SERVICE">Hors service</option>
                <option value="CEDE">Cédé</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">Nature</label>
              <select [ngModel]="searchNatureCode()" (ngModelChange)="searchNatureCode.set($event)" class="pro-select">
                <option value="all">Tous</option>
                <option *ngFor="let n of natureRefs()" [value]="n.natureCode">{{n.libelle}}</option>
              </select>
            </div>
            <div class="pro-field">
              <label class="pro-label">Analytique</label>
              <select [ngModel]="searchAnalyticCode()" (ngModelChange)="searchAnalyticCode.set($event)" class="pro-select">
                <option value="all">Tous</option>
                <option *ngFor="let a of analyticRefs()" [value]="a.analyticCode">{{a.libelle}}</option>
              </select>
            </div>
            <div style="display:flex;align-items:flex-end">
              <ui-btn variant="ghost" (click)="resetSearchFilters()" style="width:100%">Réinitialiser filtres</ui-btn>
            </div>
          </div>

          <div class="section-head section-head-table">
            <div style="flex:1">
              <div class="section-title-row">
                <div>
                  <div class="section-title">Registre des immobilisations</div>
                  <div class="section-subtitle">Suivi détaillé des biens, états et affectations.</div>
                </div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <ui-btn variant="ghost" size="sm" (click)="load()" title="Rafraîchir">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
              </ui-btn>
            </div>
          </div>

          <div style="padding:4px 8px 8px">
                <ui-data-table
              [toolbar]="false"
              [columns]="columns"
              [data]="filtered()"
              [loading]="loading()"
              [pageSizeOptions]="[10, 25, 50]"
              (rowClick)="openDetail($event)"
              emptyIcon="📦"
              emptyTitle="Aucune immobilisation"
              emptyDesc="Ajoutez votre premier actif pour commencer le suivi."
            ></ui-data-table>
          </div>
        </div>
      </div>

      <!-- CREATE MODAL -->
      <ui-modal [open]="showCreate()" (close)="closeCreate()" [title]="getModalTitle()"
        [eyebrow]="editingId() ? 'Modification dossier' : 'Nouveau dossier actif'"
        subtitle="Configurez la codification, la localisation hiérarchique et les paramètres financiers du bien."
        tone="indigo"
        visualLabel="Actif"
        visualTitle="Gestion guidee"
        visualSubtitle="Structure claire pour un enregistrement rapide et fiable"
        [fitViewport]="true"
        [bodyPadding]="'18px 20px'"
        [width]="850">
        <div class="asset-create-form">
          <div class="asset-create-progress" aria-label="Progression du formulaire">
            <span [class.is-active]="createStep() >= 1"></span>
            <span [class.is-active]="createStep() >= 2"></span>
            <span [class.is-active]="createStep() >= 3"></span>
          </div>
          <div class="asset-create-step-meta">
            <span class="asset-create-step-title">
              {{ createStep() === 1 ? 'Identité du bien' : createStep() === 2 ? 'Localisation & codification' : 'Valorisation financière' }}
            </span>
            <span class="asset-create-step-count">Étape {{createStep()}} sur 3</span>
          </div>

          <ui-alert *ngIf="createError()" type="error">{{createError()}}</ui-alert>

          <!-- Identity -->
          <div class="pro-section" *ngIf="createStep() === 1">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
              <div style="background:var(--blue-soft);color:var(--blue);width:32px;height:32px;border-radius:8px;display:grid;place-items:center">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>
              </div>
              <h4 class="m-0 text-[15px] font-bold text-text-1">Identité du Bien</h4>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px">
              <div class="pro-field">
                <label class="pro-label">Libellé de l'immobilisation *</label>
                <input placeholder="Ex: PC portable Dell Latitude..." [(ngModel)]="form.libelle" (ngModelChange)="onLibelleChange($event)"
                  minlength="1" maxlength="200" required class="pro-input"/>
              </div>
              <div class="pro-field">
                <label class="pro-label">Description détaillée</label>
                <textarea placeholder="Numéro de série, spécifications techniques..." [(ngModel)]="form.description"
                  maxlength="500" rows="3" class="pro-textarea"></textarea>
                <span class="form-field-help">{{form.description.length}} / 500 caractères</span>
              </div>
            </div>
          </div>

          <!-- Codification & Localisation -->
          <div class="pro-section" *ngIf="createStep() === 2">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
              <div style="background:var(--blue-soft);color:var(--blue);width:32px;height:32px;border-radius:8px;display:grid;place-items:center">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
              </div>
              <h4 class="m-0 text-[15px] font-bold text-text-1">Localisation Hiérarchique & Codes</h4>
            </div>

            <!-- Site / Building / Floor / Local hierarchical selects -->
            <div class="asset-create-location-grid">
              <div class="pro-field">
                <label class="pro-label">Site *</label>
                <select [ngModel]="selectedSiteId()" (ngModelChange)="onSiteChange($event)" class="pro-select" required>
                  <option [value]="null">Sélectionner un site…</option>
                  <option *ngFor="let s of siteOptions()" [value]="s.id">{{s.label}} ({{s.code}})</option>
                </select>
              </div>
              <div class="pro-field">
                <label class="pro-label">Bâtiment *</label>
                <select [ngModel]="selectedBuildingId()" (ngModelChange)="onBuildingChange($event)" [disabled]="!selectedSiteId()" class="pro-select" required>
                  <option [value]="null">Sélectionner un bâtiment…</option>
                  <option *ngFor="let b of buildingOptions()" [value]="b.id">{{b.label}} ({{b.code}})</option>
                </select>
              </div>
              <div class="pro-field">
                <label class="pro-label">Étage *</label>
                <select [ngModel]="selectedFloorId()" (ngModelChange)="onFloorChange($event)" [disabled]="!selectedBuildingId()" class="pro-select" required>
                  <option [value]="null">Sélectionner un étage…</option>
                  <option *ngFor="let f of floorOptions()" [value]="f.id">{{f.label}} ({{f.code}})</option>
                </select>
              </div>
              <div class="pro-field">
                <label class="pro-label">Local *</label>
                <select [ngModel]="selectedLocalId()" (ngModelChange)="onLocalChange($event)" [disabled]="!selectedFloorId()" class="pro-select" required>
                  <option [value]="null">Sélectionner un local…</option>
                  <option *ngFor="let r of localOptions()" [value]="r.id">{{r.label}} ({{r.code}})</option>
                </select>
              </div>
            </div>
            <label *ngIf="editingId()" class="flex items-center gap-2 text-xs text-text-3">
              <input type="checkbox" [(ngModel)]="form.clearLocation"
                (ngModelChange)="onClearLocationChange($event)" />
              Retirer explicitement la localisation actuelle
            </label>

            <div class="pro-grid-3 asset-create-grid" style="gap:14px">
              <div class="pro-field" *ngIf="!editingId()">
                <label class="pro-label">Code Géo *</label>
                <input class="pro-input" [ngModel]="form.geoCode" disabled readonly placeholder="Auto-calculé" />
              </div>
              <div class="pro-field" *ngIf="!editingId()">
                <label class="pro-label">Code Analytique *</label>
                <select [(ngModel)]="form.analyticCode" class="pro-select" required>
                  <option value="">Sélectionner…</option>
                  <option *ngFor="let a of analyticRefs()" [value]="a.analyticCode">{{a.analyticCode}} – {{a.libelle}}</option>
                </select>
              </div>
              <div class="pro-field" *ngIf="!editingId()">
                <label class="pro-label">Nature Comptable *</label>
                <select [(ngModel)]="form.natureCode" class="pro-select" required>
                  <option value="">Sélectionner…</option>
                  <option *ngFor="let n of natureRefs()" [value]="n.natureCode">{{n.natureCode}} – {{n.libelle}}</option>
                </select>
              </div>
            </div>
            <div *ngIf="editingId()" class="text-xs text-text-3 italic mt-1">
              Les codes de codification (Géo, Analytique, Nature) et le code d'immatriculation complet ne sont pas modifiables pour garantir l'historique et la conformité comptable. Pour transférer l'actif géographiquement, utilisez le bouton "Transférer".
            </div>
          </div>

          <!-- Valorisation -->
          <div class="pro-section" *ngIf="createStep() === 3">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
              <div style="background:var(--blue-soft);color:var(--blue);width:32px;height:32px;border-radius:8px;display:grid;place-items:center">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
              </div>
              <h4 class="m-0 text-[15px] font-bold text-text-1">Valorisation Financière</h4>
            </div>
            <div class="pro-grid-3" style="gap:20px">
              <div class="pro-field">
                <label class="pro-label">Date Acquisition *</label>
                <input type="date" [max]="today" [(ngModel)]="form.dateAcquisition" required class="pro-input"/>
              </div>
              <div class="pro-field">
                <label class="pro-label">Valeur d'origine (XOF) *</label>
                <input type="number" min="0.01" step="0.01" placeholder="0" [(ngModel)]="form.valeur" required class="pro-input"/>
              </div>
              <div class="pro-field" *ngIf="form.methodeAmortissement !== 'UNITE_OEUVRE'">
                <label class="pro-label">Taux Amort. (%) *</label>
                <input type="number" min="0.01" max="100" step="0.01" placeholder="20" [(ngModel)]="form.tauxAmortissement" required class="pro-input"/>
              </div>
              <div class="pro-field">
                <label class="pro-label">Méthode *</label>
                <select [(ngModel)]="form.methodeAmortissement" (ngModelChange)="onAmortizationMethodChange($event)" class="pro-select" required>
                  <option *ngFor="let m of methods" [value]="m">{{m.replace('_',' ')}}</option>
                </select>
              </div>
              <div class="pro-field" *ngIf="form.methodeAmortissement === 'UNITE_OEUVRE'">
                <label class="pro-label">Volume total d'unités d'œuvre *</label>
                <input type="number" min="1" step="1" placeholder="Ex. 100000" [(ngModel)]="form.totalUnitesOeuvre" required class="pro-input"/>
              </div>
              <div class="pro-field">
                <label class="pro-label">Fournisseur</label>
                <select [(ngModel)]="form.fournisseurId" class="pro-select">
                  <option value="">Aucun</option>
                  <option *ngFor="let f of providers" [value]="f.id">{{f.nom}}</option>
                </select>
              </div>
            </div>
          </div>

          <div *ngIf="isCreateStepInvalid()" class="form-warning-note">
            Complétez les champs obligatoires de cette étape pour continuer.
          </div>
          <div class="asset-create-navigation">
            <ui-btn variant="ghost" (click)="closeCreate()">Annuler</ui-btn>
            <ui-btn *ngIf="createStep() > 1" variant="surface" (click)="previousCreateStep()">Précédent</ui-btn>
            <ui-btn *ngIf="createStep() < 3" (click)="nextCreateStep()" [disabled]="isCreateStepInvalid()">Suivant</ui-btn>
            <ui-btn *ngIf="createStep() === 3" (click)="create()" [disabled]="creating() || isEntireFormInvalid()" [loading]="creating()">
              {{ editingId() ? 'Enregistrer les modifications' : 'Enregistrer l\'actif' }}
            </ui-btn>
          </div>
        </div>
      </ui-modal>

      <!-- DETAIL MODAL -->
      <ui-modal [open]="!!selected()" (close)="selected.set(null)"
        [title]="selected()?.libelle || 'Détails'"
        eyebrow="Fiche actif"
        subtitle="Vue complète du cycle de vie, de la valeur et de l'historique de l'immobilisation."
        tone="slate"
        [bodyPadding]="'24px 24px 32px'"
        [width]="800">
        <div *ngIf="detailLoading()" style="display:flex;justify-content:center;padding:60px">
          <ui-spinner [size]="32"></ui-spinner>
        </div>
        <div *ngIf="!detailLoading() && detail()" class="scale-in">
          <div style="display:flex;gap:16px;margin-bottom:24px">
            <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <div class="pro-kpi-card" style="padding:16px">
                <div style="font-size:10px;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px">Code complet</div>
                <div style="font-size:13px;font-family:var(--mono);color:var(--blue);font-weight:600">{{detail()?.codeFull || '—'}}</div>
              </div>
              <div class="pro-kpi-card" style="padding:16px">
                <div style="font-size:10px;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px">Valeur d'origine</div>
                <div class="text-[16px] font-bold text-text-1">{{detail()?.valeur ? fmtNum(detail()?.valeur)+' XOF' : '—'}}</div>
              </div>
              <div class="pro-kpi-card" style="padding:16px;grid-column: span 2">
                <div style="font-size:10px;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px">Localisation actuelle</div>
                <div class="text-[13px] font-semibold text-text-1">
                  {{detail()?.locationPath || detail()?.currentGeoCode || 'Non affectée'}}
                </div>
              </div>
            </div>
            
            <div *ngIf="qrCodeUrl()" style="width:140px;flex-shrink:0;display:flex;flex-direction:column;gap:10px">
              <div style="aspect-ratio:1;background:#fff;border-radius:12px;padding:8px;border:1px solid var(--border);display:grid;place-items:center">
                <img [src]="qrCodeUrl()" alt="QR Code" style="width:100%;height:100%;object-fit:contain;mix-blend-mode:multiply">
              </div>
              <div style="display:flex;gap:6px">
                <button (click)="downloadQR()" class="ui-modal-close" style="flex:1;width:auto;height:32px" title="Télécharger">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                </button>
                <button (click)="printQR()" class="ui-modal-close" style="flex:1;width:auto;height:32px" title="Imprimer">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                </button>
              </div>
            </div>
          </div>

          <!-- Tabs -->
          <div style="display:flex;gap:8px;margin-bottom:20px;border-bottom:1px solid var(--border);padding-bottom:1px">
            <button *ngFor="let t of detailTabs" (click)="activeTab.set(t.id)"
              [style.color]="activeTab()===t.id ? 'var(--text-1)' : 'var(--text-3)'"
              [style.borderBottomColor]="activeTab()===t.id ? 'var(--accent)' : 'transparent'"
              style="padding:10px 16px;font-size:13px;font-weight:600;background:none;border:none;border-bottom:2px solid transparent;cursor:pointer;transition:all 0.2s">
              {{t.label}}
            </button>
          </div>

          <!-- Tab Content -->
          <div class="pro-section" style="padding:0;background:transparent;border:none">
            
            <!-- Info tab -->
            <div *ngIf="activeTab()==='info'" class="fade-in">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                <div *ngFor="let field of detailFields()" class="pro-kpi-card" style="padding:14px">
                  <div style="font-size:10px;color:var(--text-3);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.05em;font-weight:700">{{field.label}}</div>
                  <div class="text-[13.5px] font-medium text-text-1" [innerHTML]="field.valueHtml"></div>
                </div>
              </div>
              <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px;padding-top:16px;border-top:1px solid var(--border)">
                <ui-btn variant="danger" size="sm" (click)="deleteItem()">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-right:6px"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                  Supprimer l'immobilisation
                </ui-btn>
              </div>
            </div>

            <!-- Plan tab -->
            <div *ngIf="activeTab()==='plan'" class="fade-in">
              <ui-empty-state *ngIf="planAmort().length===0" title="Plan d'amortissement non disponible"></ui-empty-state>
              <ui-data-table *ngIf="planAmort().length>0" [toolbar]="false" [columns]="planColumns" [data]="planAmort()" [pageSizeOptions]="[10, 20]"></ui-data-table>
            </div>

            <!-- Amort tab -->
            <div *ngIf="activeTab()==='amort'" class="fade-in">
              <ui-empty-state *ngIf="amortissements().length===0" title="Aucun historique d'amortissement"></ui-empty-state>
              <div *ngIf="amortissements().length>0" class="flex flex-col gap-3">
                <div *ngFor="let a of amortissements()" class="pro-kpi-card flex justify-between items-center p-4">
                  <div>
                    <div class="font-bold text-text-1">{{a.periode}}</div>
                    <div class="text-xs text-text-3 mt-1">Calculé le {{a.dateCalcul | date:'shortDate'}}</div>
                  </div>
                  <div class="text-right">
                    <div class="text-lg font-bold" style="color:var(--blue-bright)">{{fmtNum(a.montantAmorti)}} XOF</div>
                    <div class="text-xs text-text-3 mt-0.5">VNC : {{fmtNum(a.valeurNette)}}</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Maintenances tab -->
            <div *ngIf="activeTab()==='maint'" class="fade-in">
              <ui-empty-state *ngIf="maintenances().length===0" title="Aucune intervention enregistrée" icon="🛠️"></ui-empty-state>
              <div *ngIf="maintenances().length>0" class="flex flex-col gap-3">
                <div *ngFor="let m of maintenances()" class="pro-kpi-card p-4">
                  <div class="flex justify-between items-start mb-2">
                    <div class="font-bold text-text-1">{{m.typeMaintenance}}</div>
                    <div class="text-sm font-bold" style="color:var(--amber)">{{m.cout ? fmtNum(m.cout)+' XOF' : ''}}</div>
                  </div>
                  <div class="text-xs text-text-3 mb-3">📅 {{m.dateIntervention | date:'longDate'}} • 🏢 {{m.prestataire || 'Interne'}}</div>
                  <div *ngIf="m.commentaire" class="text-sm p-3 rounded-lg" style="color:var(--text-2);background:var(--surface-2);border:1px solid var(--border)">{{m.commentaire}}</div>
                </div>
              </div>
            </div>

            <!-- Mouvements tab -->
            <div *ngIf="activeTab()==='mvt'" class="fade-in">
              <ui-empty-state *ngIf="mouvements().length===0" title="Aucun mouvement de site" icon="🔄"></ui-empty-state>
              <div *ngIf="mouvements().length>0" class="flex flex-col gap-3">
                <div *ngFor="let m of mouvements()" class="pro-kpi-card p-4 flex items-center gap-4">
                  <div class="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-400 grid place-items-center shrink-0">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>
                  </div>
                  <div class="flex-1">
                    <div class="font-bold text-text-1">{{m.typeMouvement || 'Transfert'}}</div>
                    <div class="text-xs text-text-3 mt-1">{{m.origineGeo}} → {{m.destinationGeo}}</div>
                  </div>
                  <div class="text-xs text-text-3 font-bold">{{m.dateMouvement | date:'shortDate'}}</div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </ui-modal>
    </div>
  `
})
export class ImmobilisationsComponent implements OnInit {
  data = signal<any[]>([]);
  loading = signal(true);
  search = '';
  activeStatus = signal<'all' | 'service' | 'cede'>('all');
  showCreate = signal(false);
  creating = signal(false);
  createError = signal('');
  success = signal('');
  selected = signal<any>(null);
  detail = signal<any>(null);
  detailLoading = signal(false);
  amortissements = signal<any[]>([]);
  maintenances = signal<any[]>([]);
  mouvements = signal<any[]>([]);
  planAmort = signal<any[]>([]);
  activeTab = signal('info');
  geoRefs = signal<any[]>([]);
  analyticRefs = signal<any[]>([]);
  natureRefs = signal<any[]>([]);
  methods = METHODS;
  qrCodeUrl = signal<string>('');

  // Localisation and Edit Signals
  showFilters = signal(false);
  locations = signal<any[]>([]);
  providers = [] as any[];
  editingId = signal<number | null>(null);
  createStep = signal(1);

  selectedSiteId = signal<number | null>(null);
  selectedBuildingId = signal<number | null>(null);
  selectedFloorId = signal<number | null>(null);
  selectedLocalId = signal<number | null>(null);

  searchSiteId = signal<number | null>(null);
  searchBuildingId = signal<number | null>(null);
  searchFloorId = signal<number | null>(null);
  searchLocalId = signal<number | null>(null);
  searchEtat = signal<string>('all');
  searchNatureCode = signal<string>('all');
  searchAnalyticCode = signal<string>('all');

  // Reactive selects options
  siteOptions = computed(() => this.locations());
  buildingOptions = computed(() => {
    const site = this.locations().find(n => n.id === this.selectedSiteId());
    return site ? site.children : [];
  });
  floorOptions = computed(() => {
    const bld = this.buildingOptions().find((n: any) => n.id === this.selectedBuildingId());
    return bld ? bld.children : [];
  });
  localOptions = computed(() => {
    const flr = this.floorOptions().find((n: any) => n.id === this.selectedFloorId());
    return flr ? flr.children : [];
  });

  searchBuildingOptions = computed(() => {
    const site = this.locations().find(n => n.id === this.searchSiteId());
    return site ? site.children : [];
  });
  searchFloorOptions = computed(() => {
    const bld = this.searchBuildingOptions().find((n: any) => n.id === this.searchBuildingId());
    return bld ? bld.children : [];
  });
  searchLocalOptions = computed(() => {
    const flr = this.searchFloorOptions().find((n: any) => n.id === this.searchFloorId());
    return flr ? flr.children : [];
  });

  form = {
    geoCode: '',
    locationId: null as number | null,
    siteId: null as number | null,
    buildingId: null as number | null,
    floorId: null as number | null,
    analyticCode: '',
    natureCode: '',
    libelle: '',
    description: '',
    dateAcquisition: '',
    valeur: '',
    tauxAmortissement: '',
    methodeAmortissement: 'LINEAIRE',
    totalUnitesOeuvre: '',
    clearLocation: false,
    fournisseurId: ''
  };
  today = new Date().toISOString().slice(0, 10);

  columns = [
    { key: '_select', label: '', renderHtml: () => `<span style="display:inline-flex;width:18px;height:18px;border-radius:6px;border:1px solid #cbd5e1;background:#f8fafc"></span>` },
    { key: 'codeFull', label: 'Code', sortable: true, renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12px;color:var(--text-3)">${v || '—'}</span>` },
    { key: 'libelle', label: 'Libellé', sortable: true, renderHtml: (v: any) => `<span style="font-weight:600;color:var(--text-1)">${v || '—'}</span>` },
    { key: 'natureLibelle', label: 'Nature', sortable: true, renderHtml: (v: any, r: any) => badge(v || r.natureCode || '—', 'amber') },
    { key: 'locationPath', label: 'Localisation', sortable: true, renderHtml: (v: any, r: any) => `<span style="color:var(--text-2);font-size:12px">${v || r.currentGeoCode || '—'}</span>` },
    { key: 'valeur', label: 'Valeur', sortable: true, render: (v: any) => v ? this.fmtNum(v) + ' XOF' : '—' },
    { key: 'etat', label: 'État', sortable: true, renderHtml: (v: any) => v ? stateBadge(v) : '—' },
    { key: 'dateAcquisition', label: 'Acquisition', sortable: true, render: (v: any) => v ? new Date(v).toLocaleDateString('fr-FR') : '—' },
  ];

  planColumns = [
    { key: 'annee', label: 'Année', sortable: true, renderHtml: (v: any) => `<span style="font-weight:900;color:var(--blue-bright);font-family:var(--mono)">${v}</span>` },
    { key: 'dotation', label: 'Dotation', sortable: true, render: (v: any) => this.fmtNum(v) + ' XOF' },
    { key: 'amortCumule', label: 'Cumul', sortable: true, render: (v: any) => this.fmtNum(v) + ' XOF' },
    { key: 'vnc', label: 'VNC', sortable: true, renderHtml: (v: any) => `<span style="font-weight:800;color:${Number(v)>0?'var(--green)':'var(--text-3)'}">${this.fmtNum(v)} XOF</span>` },
  ];

  detailTabs = [
    { id: 'info', label: 'Informations' },
    { id: 'plan', label: 'Plan Amort.' },
    { id: 'amort', label: 'Historique' },
    { id: 'maint', label: 'Maintenances' },
    { id: 'mvt', label: 'Mouvements' },
  ];

  filtered = () => this.data().filter(i => {
    // 1. Text search
    const matchesSearch =
      !this.search || [i.libelle, i.codeFull, i.barcodeValue, i.geoCode, i.currentGeoCode, i.locationPath]
        .some((v: any) => v?.toLowerCase().includes(this.search.toLowerCase()));

    // 2. Active status pill (quick filter)
    const etat = String(i.etat || '').toLowerCase();
    const matchesStatus =
      this.activeStatus() === 'all' ||
      (this.activeStatus() === 'service' && (etat.includes('service') || etat.includes('bon') || etat.includes('neuf'))) ||
      (this.activeStatus() === 'cede' && (etat.includes('cédé') || etat.includes('cede') || etat.includes('sortie')));

    if (!matchesSearch || !matchesStatus) return false;

    // 3. Advanced filters
    if (this.showFilters()) {
      // Site filter
      if (this.searchSiteId() !== null) {
        const desc = this.getDescendantLocationIds(this.searchSiteId()!);
        if (i.locationId === null || !desc.has(Number(i.locationId))) return false;
      }
      // Building filter
      if (this.searchBuildingId() !== null) {
        const desc = this.getDescendantLocationIds(this.searchBuildingId()!);
        if (i.locationId === null || !desc.has(Number(i.locationId))) return false;
      }
      // Floor filter
      if (this.searchFloorId() !== null) {
        const desc = this.getDescendantLocationIds(this.searchFloorId()!);
        if (i.locationId === null || !desc.has(Number(i.locationId))) return false;
      }
      // Local/Room filter
      if (this.searchLocalId() !== null) {
        if (Number(i.locationId) !== this.searchLocalId()) return false;
      }
      // Etat filter
      if (this.searchEtat() !== 'all') {
        if (i.etat !== this.searchEtat()) return false;
      }
      // Nature filter
      if (this.searchNatureCode() !== 'all') {
        if (i.natureCode !== this.searchNatureCode()) return false;
      }
      // Analytic filter
      if (this.searchAnalyticCode() !== 'all') {
        if (i.analyticCode !== this.searchAnalyticCode()) return false;
      }
    }

    return true;
  });

  detailFields = () => {
    const d = this.detail();
    if (!d) return [];
    const fmtDate = (v: any) => v ? new Date(v).toLocaleDateString('fr-FR') : 'Non renseigné';
    return [
      { label: 'Code complet', valueHtml: `<span style="font-family:var(--mono)">${d.codeFull || '—'}</span>` },
      { label: 'Code-barre', valueHtml: `<span style="font-family:var(--mono)">${d.barcodeValue || '—'}</span>` },
      { label: 'Localisation', valueHtml: d.locationPath ? `<span class="text-xs font-semibold text-text-1">${d.locationPath}</span>` : (d.currentGeoCode ? badge(d.currentGeoCode, 'blue') : '—') },
      { label: 'État actuel', valueHtml: d.etat ? badge(d.etat, etatColor(d.etat)) : '—' },
      { label: 'Nature', valueHtml: d.natureLibelle || d.natureCode || '—' },
      { label: 'Code Analytique', valueHtml: d.analyticLibelle || d.analyticCode || '—' },
      { label: "Valeur d'origine", valueHtml: `<span style="font-weight:800">${d.valeur ? this.fmtNum(d.valeur)+' XOF' : '—'}</span>` },
      { label: 'Taux amort.', valueHtml: d.tauxAmortissement ? `${d.tauxAmortissement}%` : '—' },
      { label: 'Méthode', valueHtml: d.methodeAmortissement || '—' },
      { label: 'Fournisseur', valueHtml: d.fournisseurNom || '—' },
      { label: 'Date acquisition', valueHtml: fmtDate(d.dateAcquisition) },
      { label: 'Date création', valueHtml: fmtDate(d.createdAt) },
    ];
  };

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.load();
    Promise.all([
      this.api.getGeoRefs().catch(() => ({ data: [] })),
      this.api.getAnalyticRefs().catch(() => ({ data: [] })),
      this.api.getNatureRefs().catch(() => ({ data: [] })),
      this.api.getLocalisationsTree().catch(() => ({ data: [] })),
      this.api.getFournisseurs().catch(() => ({ data: [] })),
    ]).then(([g, a, n, l, f]) => {
      this.geoRefs.set(this.api.extractList((g as any).data || g));
      this.analyticRefs.set(this.api.extractList((a as any).data || a));
      this.natureRefs.set(this.api.extractList((n as any).data || n));
      this.locations.set(this.api.extractList((l as any).data || l));
      this.providers = this.api.extractList((f as any).data || f);
    });
  }

  load() {
    this.loading.set(true);
    this.api.getImmobilisations().then(r => this.data.set(this.api.extractList(r))).catch(() => this.data.set([])).finally(() => this.loading.set(false));
  }

  async openDetail(row: any) {
    this.selected.set(row); this.activeTab.set('info'); this.detail.set(null); this.qrCodeUrl.set('');
    this.detailLoading.set(true);
    const [d, a, m, mv, p] = await Promise.all([
      this.api.getImmobilisation(row.id).catch(() => ({ data: row })),
      this.api.getAmortissements(row.id).catch(() => ({ data: [] })),
      this.api.getMaintenances(row.id).catch(() => ({ data: [] })),
      this.api.getMouvementsImmo(row.id).catch(() => ({ data: [] })),
      this.api.getPlanAmortissement(row.id).catch(() => ({ data: [] })),
    ]);
    const dObj = (d as any).data || row;
    this.detail.set(dObj);
    this.amortissements.set(this.api.extractList((a as any).data || a));
    this.maintenances.set(this.api.extractList((m as any).data || m));
    this.mouvements.set(this.api.extractList((mv as any).data || mv));
    this.planAmort.set(this.api.extractList((p as any).data || p));
    this.detailLoading.set(false);

    try {
      const info = `ImmobManager - Fiche Actif\nCode: ${dObj.codeFull}\nCode-barre: ${dObj.barcodeValue || 'N/A'}\nLibellé: ${dObj.libelle}\nLocalisation: ${dObj.locationPath || dObj.currentGeoCode || 'N/A'}\nValeur: ${this.fmtNum(dObj.valeur)} XOF`;
      const url = await QRCode.toDataURL(info, { width: 140, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } });
      this.qrCodeUrl.set(url);
    } catch (e) {
      console.error('Erreur génération QR Code', e);
    }
  }

  downloadQR() {
    const url = this.qrCodeUrl();
    const item = this.detail();
    if (!url || !item) return;
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR_${item.codeFull || 'Actif'}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  printQR() {
    const url = this.qrCodeUrl();
    const item = this.detail();
    if (!url || !item) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <html>
        <head>
          <title>Impression QR Code - ${item.codeFull || 'Actif'}</title>
          <style>
            body { font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; }
            .card { border: 2px solid #000; padding: 20px; text-align: center; border-radius: 8px; width: 250px; }
            h2 { margin: 0 0 10px 0; font-size: 16px; }
            p { margin: 5px 0; font-size: 12px; }
            img { width: 150px; height: 150px; margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>ImmobManager</h2>
            <p><strong>Code:</strong> ${item.codeFull}</p>
            <img src="${url}" alt="QR Code" />
            <p>${item.libelle}</p>
          </div>
          <script>
            window.onload = () => { window.print(); window.close(); };
          </script>
        </body>
      </html>
    `;
    
    printWindow.document.write(html);
    printWindow.document.close();
  }

  openEdit() {
    const item = this.detail();
    if (!item) return;
    this.selected.set(null); // Ferme la modale de détail
    this.editingId.set(item.id);
    this.createError.set('');
    this.createStep.set(1);

    this.form = {
      geoCode: item.geoCode || '',
      locationId: item.locationId || null,
      siteId: null,
      buildingId: null,
      floorId: null,
      analyticCode: item.analyticCode || '',
      natureCode: item.natureCode || '',
      libelle: item.libelle || '',
      description: item.description || '',
      dateAcquisition: item.dateAcquisition || '',
      valeur: item.valeur ? String(item.valeur) : '',
      tauxAmortissement: item.tauxAmortissement ? String(item.tauxAmortissement) : '',
      methodeAmortissement: item.methodeAmortissement || 'LINEAIRE',
      totalUnitesOeuvre: item.totalUnitesOeuvre != null ? String(item.totalUnitesOeuvre) : '',
      clearLocation: false,
      fournisseurId: item.fournisseurId ? String(item.fournisseurId) : ''
    };

    if (item.locationId) {
      this.resolveLocationHierarchy(item.locationId);
    } else {
      this.selectedSiteId.set(null);
      this.selectedBuildingId.set(null);
      this.selectedFloorId.set(null);
      this.selectedLocalId.set(null);
    }

    this.showCreate.set(true); // Ouvre le formulaire de création/modification
  }

  flatLocationsList(): any[] {
    const list: any[] = [];
    const walk = (nodes: any[]) => {
      for (const node of nodes) {
        list.push(node);
        if (node.children) walk(node.children);
      }
    };
    walk(this.locations());
    return list;
  }

  resolveLocationHierarchy(locationId: number) {
    const flat = this.flatLocationsList();
    const map = new Map(flat.map(n => [n.id, n]));
    
    let local = map.get(locationId);
    if (!local) return;

    let floor = local.parentId ? map.get(local.parentId) : null;
    let building = floor?.parentId ? map.get(floor.parentId) : null;
    let site = building?.parentId ? map.get(building.parentId) : null;

    this.selectedSiteId.set(site?.id || null);
    this.selectedBuildingId.set(building?.id || null);
    this.selectedFloorId.set(floor?.id || null);
    this.selectedLocalId.set(local.id);
  }

  getDescendantLocationIds(rootId: number): Set<number> {
    const flat = this.flatLocationsList();
    const map = new Map(flat.map(n => [n.parentId ?? -1, [] as any[]]));
    flat.forEach(n => {
      const pId = n.parentId ?? -1;
      const arr = map.get(pId) ?? [];
      arr.push(n);
      map.set(pId, arr);
    });

    const set = new Set<number>();
    const walk = (id: number) => {
      set.add(id);
      const children = map.get(id) ?? [];
      children.forEach(c => walk(c.id));
    };
    walk(rootId);
    return set;
  }

  openCreate() {
    this.editingId.set(null);
    this.createError.set('');
    this.createStep.set(1);
    this.form = {
      geoCode: '',
      locationId: null,
      siteId: null,
      buildingId: null,
      floorId: null,
      analyticCode: '',
      natureCode: '',
      libelle: '',
      description: '',
      dateAcquisition: '',
      valeur: '',
      tauxAmortissement: '',
      methodeAmortissement: 'LINEAIRE',
      totalUnitesOeuvre: '',
      clearLocation: false,
      fournisseurId: ''
    };
    this.selectedSiteId.set(null);
    this.selectedBuildingId.set(null);
    this.selectedFloorId.set(null);
    this.selectedLocalId.set(null);
    this.showCreate.set(true);
  }

  closeCreate() {
    this.showCreate.set(false);
    this.createError.set('');
    this.editingId.set(null);
    this.createStep.set(1);
  }

  isCreateStepInvalid(): boolean {
    const step = this.createStep();
    if (step === 1) {
      return !this.form.libelle.trim()
        || this.form.libelle.trim().length > 200
        || this.form.description.length > 500;
    }
    if (step === 2) {
      if (this.editingId()) return false;
      return !this.selectedSiteId()
        || !this.selectedBuildingId()
        || !this.selectedFloorId()
        || !this.selectedLocalId()
        || !this.form.geoCode
        || !this.form.analyticCode
        || this.form.analyticCode.length > 2
        || !this.form.natureCode
        || this.form.natureCode.length > 2;
    }
    return !this.form.dateAcquisition
      || this.form.dateAcquisition > this.today
      || !Number.isFinite(Number(this.form.valeur))
      || Number(this.form.valeur) <= 0
      || this.isFinancialFormInvalid();
  }

  isEntireFormInvalid(): boolean {
    const identityInvalid = !this.form.libelle.trim()
      || this.form.libelle.trim().length > 200
      || this.form.description.length > 500;
    const locationInvalid = !this.editingId() && (
      !this.selectedSiteId()
      || !this.selectedBuildingId()
      || !this.selectedFloorId()
      || !this.selectedLocalId()
      || !this.form.geoCode
      || !this.form.analyticCode
      || this.form.analyticCode.length > 2
      || !this.form.natureCode
      || this.form.natureCode.length > 2
    );
    return identityInvalid || locationInvalid || this.isFinancialFormInvalid();
  }

  nextCreateStep() {
    if (this.isCreateStepInvalid()) {
      this.createError.set("Complétez les champs obligatoires avant de passer à l'étape suivante.");
      return;
    }
    this.createError.set('');
    this.createStep.update(step => Math.min(3, step + 1));
    this.scrollCreateFormToTop();
  }

  previousCreateStep() {
    this.createError.set('');
    this.createStep.update(step => Math.max(1, step - 1));
    this.scrollCreateFormToTop();
  }

  private scrollCreateFormToTop(): void {
    if (typeof document === 'undefined') return;
    setTimeout(() => {
      const modalBody = document.querySelector('.ui-modal-shell .ui-modal-body') as HTMLElement | null;
      modalBody?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 0);
  }

  onAmortizationMethodChange(method: string): void {
    this.form.methodeAmortissement = method;
    if (method === 'UNITE_OEUVRE') {
      this.form.tauxAmortissement = '';
    } else {
      this.form.totalUnitesOeuvre = '';
    }
  }

  onSiteChange(siteId: any) {
    const id = siteId === 'null' || siteId === null || siteId === 'Option value...' ? null : Number(siteId);
    this.selectedSiteId.set(id);
    this.selectedBuildingId.set(null);
    this.selectedFloorId.set(null);
    this.selectedLocalId.set(null);
    const siteNode = this.locations().find(n => n.id === id);
    this.form.geoCode = siteNode?.geoCode || siteNode?.code || '';
  }

  onBuildingChange(bldId: any) {
    const id = bldId === 'null' || bldId === null ? null : Number(bldId);
    this.selectedBuildingId.set(id);
    this.selectedFloorId.set(null);
    this.selectedLocalId.set(null);
  }

  onFloorChange(flrId: any) {
    const id = flrId === 'null' || flrId === null ? null : Number(flrId);
    this.selectedFloorId.set(id);
    this.selectedLocalId.set(null);
  }

  onLocalChange(roomId: any) {
    const id = roomId === 'null' || roomId === null ? null : Number(roomId);
    this.selectedLocalId.set(id);
    if (id !== null) this.form.clearLocation = false;
  }

  onClearLocationChange(clear: boolean) {
    if (clear) this.selectedLocalId.set(null);
  }

  isFinancialFormInvalid(): boolean {
    if (this.selectedSiteId() && !this.selectedLocalId() && !this.form.clearLocation) return true;
    const value = Number(this.form.valeur);
    if (!this.form.dateAcquisition || this.form.dateAcquisition > this.today
        || !Number.isFinite(value) || value <= 0) return true;

    if (!['LINEAIRE', 'DEGRESSIF', 'UNITE_OEUVRE'].includes(this.form.methodeAmortissement)) return true;
    if (this.form.methodeAmortissement === 'UNITE_OEUVRE') {
      const totalUnits = Number(this.form.totalUnitesOeuvre);
      return !Number.isSafeInteger(totalUnits) || totalUnits <= 0 || !!this.form.tauxAmortissement;
    }
    const rate = Number(this.form.tauxAmortissement);
    return !Number.isFinite(rate) || rate <= 0 || rate > 100 || !!this.form.totalUnitesOeuvre;
  }

  onSearchSiteChange(siteId: any) {
    const id = siteId === 'null' || siteId === null ? null : Number(siteId);
    this.searchSiteId.set(id);
    this.searchBuildingId.set(null);
    this.searchFloorId.set(null);
    this.searchLocalId.set(null);
  }

  onSearchBuildingChange(bldId: any) {
    const id = bldId === 'null' || bldId === null ? null : Number(bldId);
    this.searchBuildingId.set(id);
    this.searchFloorId.set(null);
    this.searchLocalId.set(null);
  }

  onSearchFloorChange(flrId: any) {
    const id = flrId === 'null' || flrId === null ? null : Number(flrId);
    this.searchFloorId.set(id);
    this.searchLocalId.set(null);
  }

  resetSearchFilters() {
    this.searchSiteId.set(null);
    this.searchBuildingId.set(null);
    this.searchFloorId.set(null);
    this.searchLocalId.set(null);
    this.searchEtat.set('all');
    this.searchNatureCode.set('all');
    this.searchAnalyticCode.set('all');
  }

  async create() {
    if (this.isEntireFormInvalid()) {
      this.createError.set("Vérifiez les champs obligatoires et les paramètres d'amortissement avant l'enregistrement.");
      return;
    }
    this.creating.set(true); this.createError.set('');
    try {
      const payload = {
        geoCode: this.form.geoCode,
        locationId: this.form.clearLocation ? null : this.selectedLocalId(),
        clearLocation: this.form.clearLocation,
        analyticCode: this.form.analyticCode,
        natureCode: this.form.natureCode,
        libelle: this.form.libelle,
        description: this.form.description || null,
        dateAcquisition: this.form.dateAcquisition,
        valeur: Number(this.form.valeur),
        tauxAmortissement: this.form.tauxAmortissement
          ? Number(this.form.tauxAmortissement) : null,
        methodeAmortissement: this.form.methodeAmortissement,
        totalUnitesOeuvre: this.form.totalUnitesOeuvre
          ? Number(this.form.totalUnitesOeuvre) : null,
        fournisseurId: this.form.fournisseurId ? Number(this.form.fournisseurId) : null,
      };

      if (this.editingId() != null) {
        await this.api.updateImmobilisation(this.editingId()!, payload);
      } else {
        await this.api.createImmobilisation(payload);
      }

      this.showCreate.set(false);
      this.createStep.set(1);
      this.form = {
        geoCode: '',
        locationId: null,
        siteId: null,
        buildingId: null,
        floorId: null,
        analyticCode: '',
        natureCode: '',
        libelle: '',
        description: '',
        dateAcquisition: '',
        valeur: '',
        tauxAmortissement: '',
        methodeAmortissement: 'LINEAIRE',
        totalUnitesOeuvre: '',
        clearLocation: false,
        fournisseurId: ''
      };
      this.selectedSiteId.set(null);
      this.selectedBuildingId.set(null);
      this.selectedFloorId.set(null);
      this.selectedLocalId.set(null);
      this.success.set(this.editingId() ? 'Immobilisation modifiée avec succès' : 'Immobilisation créée avec succès');
      this.editingId.set(null);
      this.load();
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) { this.createError.set(e.message); }
    finally { this.creating.set(false); }
  }

  async deleteItem() {
    if (!confirm('Supprimer cette immobilisation ?')) return;
    try {
      await this.api.deleteImmobilisation(this.detail()?.id);
      this.selected.set(null);
      this.success.set('Supprimée avec succès');
      this.load();
      setTimeout(() => this.success.set(''), 3000);
    } catch (e: any) { alert(e.message); }
  }

  onLibelleChange(val: string) {
    const low = val.toLowerCase();
    const keywords: Record<string, any> = {
      informatique: { words: ['ordi','pc','laptop','informatique','imprimante','serveur','écran','moniteur'], nature: 'P' },
      bureau: { words: ['table','bureau','chaise','armoire','meuble','fauteuil','classeur'], nature: 'T' },
      transport: { words: ['camion','voiture','véhicule','auto','moto','bus','pick-up'], nature: 'S' },
    };
    if (!this.form.natureCode) {
      for (const k in keywords) {
        if (keywords[k].words.some((w: string) => low.includes(w))) {
          this.form.natureCode = keywords[k].nature; break;
        }
      }
    }
  }

  onGeoChange(val: string) {
    this.form.geoCode = val;
  }

  detailSubtitle() {
    const item = this.selected();
    if (!item?.codeFull) {
      return "Consultation 360 de l'historique, de la valeur et des operations liees.";
    }
    return `Code ${item.codeFull} • Consultation 360 de l'historique, de la valeur et des operations liees.`;
  }

  fmtCFA(v: any) { return v != null ? Number(v).toLocaleString('fr-FR') : '—'; }
  totalValue() {
    return this.data().reduce((a, i) => a + Number(i.valeur || 0), 0);
  }

  countEnService() {
    return this.data().filter(i => {
      const e = (i.etat || '').toLowerCase();
      return e.includes('bon') || e.includes('neuf') || e.includes('service') || !e;
    }).length;
  }

  fmtShort(val: number): string {
    if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(1) + ' Md';
    if (val >= 1_000_000) return (val / 1_000_000).toFixed(1) + ' M';
    if (val >= 1_000) return (val / 1_000).toFixed(0) + ' K';
    return val.toLocaleString('fr-FR');
  }

  fmtNum(v: any) { return v != null ? Number(v).toLocaleString('fr-FR') : '—'; }
  fmtDate(v: any) { return v ? new Date(v).toLocaleDateString('fr-FR') : '—'; }

  getModalTitle(): string {
    return this.editingId() ? "Modifier l'immobilisation" : "Enregistrer une immobilisation";
  }
}
