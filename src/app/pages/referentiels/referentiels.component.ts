import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { CardComponent, BtnComponent, AlertComponent } from '../../shared/components/ui/ui.components';

@Component({
  selector: 'app-referentiels',
  standalone: true,
  imports: [CommonModule, FormsModule, CardComponent, BtnComponent, AlertComponent],
  template: `
    <div class="page-shell">
      <section class="page-hero page-in">
        <div class="page-hero-inner">
          <div class="page-hero-copy">
            <div class="page-kicker">Structure de données</div>
            <h1 class="page-title">Référentiels</h1>
            <p class="page-subtitle">Administrez les codes géographiques, analytiques et comptables depuis une vue plus structurée et plus qualitative.</p>
          </div>
          <div class="hero-metrics">
            <div class="hero-metric">
              <div class="hero-metric-label">Codes géographiques</div>
              <div class="hero-metric-value">{{geoRefs().length}}</div>
              <div class="hero-metric-sub">Sites actifs</div>
            </div>
            <div class="hero-metric">
              <div class="hero-metric-label">Natures</div>
              <div class="hero-metric-value">{{natureRefs().length}}</div>
              <div class="hero-metric-sub">Codes comptables</div>
            </div>
          </div>
        </div>
      </section>

      <ui-alert *ngIf="success()" type="success" style="margin-bottom:12px">{{success()}}</ui-alert>
      <ui-alert *ngIf="error()" type="error" style="margin-bottom:24px">{{error()}}</ui-alert>

      <div class="pro-grid-3" style="gap:16px">

        <!-- GEO -->
        <ui-card [accent]="true" [extraStyle]="{padding:'20px'}">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
            <div>
              <h3 style="font-size:16px;font-weight:800;color:var(--text-1)">Codes Géographiques</h3>
              <p style="font-size:12px;color:var(--text-3);margin-top:4px">Sites & localisations</p>
            </div>
            <div style="font-size:26px;font-weight:900;color:var(--blue-bright)">{{geoRefs().length}}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:20px;max-height:260px;overflow-y:auto">
            <div *ngFor="let g of geoRefs()" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid var(--border-1)">
              <div>
                <span style="font-family:var(--mono);font-size:13px;font-weight:800;color:var(--blue-bright)">{{g.geoCode}}</span>
                <span style="font-size:12px;color:var(--text-3);margin-left:10px">{{g.libelle}}</span>
              </div>
              <button (click)="deleteGeo(g.geoCode)"
                style="background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.2);color:var(--red);width:28px;height:28px;border-radius:8px;display:grid;place-items:center;cursor:pointer">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" stroke-linecap="round"/></svg>
              </button>
            </div>
            <div *ngIf="geoRefs().length===0" style="padding:20px;text-align:center;color:var(--text-3);font-size:13px;border:1px dashed var(--border-1);border-radius:12px">Aucun code géo</div>
          </div>
          <form (ngSubmit)="createGeo()" style="display:flex;gap:8px">
            <input placeholder="Code" [(ngModel)]="newGeo.code" name="gcode" required maxlength="10"
              class="pro-input" style="width:90px;font-family:var(--mono)"/>
            <input placeholder="Libellé…" [(ngModel)]="newGeo.libelle" name="glibelle" required maxlength="200"
              class="pro-input" style="flex:1"/>
            <ui-btn size="sm" [loading]="geoLoading()" [disabled]="geoLoading() || isGeoInvalid()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
            </ui-btn>
          </form>
        </ui-card>

        <!-- ANALYTIC -->
        <ui-card [extraStyle]="{padding:'20px',border:'1px solid var(--border-1)'}">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
            <div>
              <h3 style="font-size:16px;font-weight:800;color:var(--text-1)">Codes Analytiques</h3>
              <p style="font-size:12px;color:var(--text-3);margin-top:4px">Centres de coûts & projets</p>
            </div>
            <div style="font-size:26px;font-weight:900;color:var(--blue-bright)">{{analyticRefs().length}}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:20px;max-height:260px;overflow-y:auto">
            <div *ngFor="let a of analyticRefs()" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid var(--border-1)">
              <div>
                <span style="font-family:var(--mono);font-size:13px;font-weight:800;color:var(--indigo)">{{a.analyticCode}}</span>
                <span style="font-size:12px;color:var(--text-3);margin-left:10px">{{a.libelle}}</span>
              </div>
              <button (click)="deleteAnalytic(a.analyticCode)"
                style="background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.2);color:var(--red);width:28px;height:28px;border-radius:8px;display:grid;place-items:center;cursor:pointer">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" stroke-linecap="round"/></svg>
              </button>
            </div>
            <div *ngIf="analyticRefs().length===0" style="padding:20px;text-align:center;color:var(--text-3);font-size:13px;border:1px dashed var(--border-1);border-radius:12px">Aucun code analytique</div>
          </div>
          <form (ngSubmit)="createAnalytic()" style="display:flex;gap:8px">
            <input placeholder="Code" [(ngModel)]="newAnalytic.code" name="acode" required maxlength="2"
              class="pro-input" style="width:90px;font-family:var(--mono)"/>
            <input placeholder="Libellé…" [(ngModel)]="newAnalytic.libelle" name="alibelle" required maxlength="200"
              class="pro-input" style="flex:1"/>
            <ui-btn size="sm" [loading]="analyticLoading()" [disabled]="analyticLoading() || isAnalyticInvalid()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
            </ui-btn>
          </form>
        </ui-card>

        <!-- NATURE -->
        <ui-card [extraStyle]="{padding:'28px',border:'1px solid var(--border-1)'}">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
            <div>
              <h3 style="font-size:16px;font-weight:800;color:var(--text-1)">Natures Comptables</h3>
              <p style="font-size:12px;color:var(--text-3);margin-top:4px">Catégories SYSCOHADA</p>
            </div>
            <div style="font-size:26px;font-weight:900;color:var(--blue-bright)">{{natureRefs().length}}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:20px;max-height:260px;overflow-y:auto">
            <div *ngFor="let n of natureRefs()" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid var(--border-1)">
              <div>
                <span style="font-family:var(--mono);font-size:13px;font-weight:800;color:var(--amber)">{{n.natureCode}}</span>
                <span style="font-size:12px;color:var(--text-3);margin-left:10px">{{n.libelle}}</span>
              </div>
              <button (click)="deleteNature(n.natureCode)"
                style="background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.2);color:var(--red);width:28px;height:28px;border-radius:8px;display:grid;place-items:center;cursor:pointer">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" stroke-linecap="round"/></svg>
              </button>
            </div>
            <div *ngIf="natureRefs().length===0" style="padding:20px;text-align:center;color:var(--text-3);font-size:13px;border:1px dashed var(--border-1);border-radius:12px">Aucune nature</div>
          </div>
          <form (ngSubmit)="createNature()" style="display:flex;gap:8px">
            <input placeholder="Code" [(ngModel)]="newNature.code" name="ncode" required maxlength="2"
              class="pro-input" style="width:90px;font-family:var(--mono)"/>
            <input placeholder="Libellé…" [(ngModel)]="newNature.libelle" name="nlibelle" required maxlength="200"
              class="pro-input" style="flex:1"/>
            <ui-btn size="sm" [loading]="natureLoading()" [disabled]="natureLoading() || isNatureInvalid()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
            </ui-btn>
          </form>
        </ui-card>
      </div>
    </div>
  `
})
export class ReferentielsComponent implements OnInit {
  geoRefs = signal<any[]>([]);
  analyticRefs = signal<any[]>([]);
  natureRefs = signal<any[]>([]);
  geoLoading = signal(false);
  analyticLoading = signal(false);
  natureLoading = signal(false);
  success = signal('');
  error = signal('');
  newGeo = { code: '', libelle: '' };
  newAnalytic = { code: '', libelle: '' };
  newNature = { code: '', libelle: '' };

  constructor(private api: ApiService) {}

  ngOnInit() { this.loadAll(); }

  loadAll() {
    this.api.getGeoRefs().then(r => this.geoRefs.set(this.api.extractList((r as any).data || r))).catch(() => {});
    this.api.getAnalyticRefs().then(r => this.analyticRefs.set(this.api.extractList((r as any).data || r))).catch(() => {});
    this.api.getNatureRefs().then(r => this.natureRefs.set(this.api.extractList((r as any).data || r))).catch(() => {});
  }

  isGeoInvalid(): boolean {
    const code = this.newGeo.code.trim().toUpperCase();
    const label = this.newGeo.libelle.trim();
    return !code || code.length > 10 || !label || label.length > 200
      || this.geoRefs().some(item => String(item.geoCode).toUpperCase() === code);
  }

  isAnalyticInvalid(): boolean {
    const code = this.newAnalytic.code.trim().toUpperCase();
    const label = this.newAnalytic.libelle.trim();
    return !code || code.length > 2 || !label || label.length > 200
      || this.analyticRefs().some(item => String(item.analyticCode).toUpperCase() === code);
  }

  isNatureInvalid(): boolean {
    const code = this.newNature.code.trim().toUpperCase();
    const label = this.newNature.libelle.trim();
    return !code || code.length > 2 || !label || label.length > 200
      || this.natureRefs().some(item => String(item.natureCode).toUpperCase() === code);
  }

  async createGeo() {
    if (this.isGeoInvalid()) {
      this.error.set("Le code géographique doit être unique (10 caractères maximum) et le libellé est requis.");
      return;
    }
    this.error.set('');
    this.geoLoading.set(true);
    try {
      await this.api.createGeoRef({ geoCode: this.newGeo.code.trim().toUpperCase(), libelle: this.newGeo.libelle.trim() });
      this.newGeo = { code: '', libelle: '' };
      const r = await this.api.getGeoRefs();
      this.geoRefs.set(this.api.extractList((r as any).data || r));
      this.showSuccess('Code géographique ajouté');
    } catch (e: any) { this.error.set(e.message || "Impossible d'ajouter le code géographique."); }
    finally { this.geoLoading.set(false); }
  }

  async deleteGeo(code: string) {
    if (!confirm(`Supprimer le code ${code} ?`)) return;
    try { await this.api.deleteGeoRef(code); const r = await this.api.getGeoRefs(); this.geoRefs.set(this.api.extractList((r as any).data || r)); } catch (e: any) { alert(e.message); }
  }

  async createAnalytic() {
    if (this.isAnalyticInvalid()) {
      this.error.set("Le code analytique doit être unique (2 caractères maximum) et le libellé est requis.");
      return;
    }
    this.error.set('');
    this.analyticLoading.set(true);
    try {
      await this.api.createAnalyticRef({ analyticCode: this.newAnalytic.code.trim().toUpperCase(), libelle: this.newAnalytic.libelle.trim() });
      this.newAnalytic = { code: '', libelle: '' };
      const r = await this.api.getAnalyticRefs();
      this.analyticRefs.set(this.api.extractList((r as any).data || r));
      this.showSuccess('Code analytique ajouté');
    } catch (e: any) { this.error.set(e.message || "Impossible d'ajouter le code analytique."); }
    finally { this.analyticLoading.set(false); }
  }

  async deleteAnalytic(code: string) {
    if (!confirm(`Supprimer ${code} ?`)) return;
    try { await this.api.deleteAnalyticRef(code); const r = await this.api.getAnalyticRefs(); this.analyticRefs.set(this.api.extractList((r as any).data || r)); } catch (e: any) { alert(e.message); }
  }

  async createNature() {
    if (this.isNatureInvalid()) {
      this.error.set("Le code nature doit être unique (2 caractères maximum) et le libellé est requis.");
      return;
    }
    this.error.set('');
    this.natureLoading.set(true);
    try {
      await this.api.createNatureRef({ natureCode: this.newNature.code.trim().toUpperCase(), libelle: this.newNature.libelle.trim() });
      this.newNature = { code: '', libelle: '' };
      const r = await this.api.getNatureRefs();
      this.natureRefs.set(this.api.extractList((r as any).data || r));
      this.showSuccess('Nature comptable ajoutée');
    } catch (e: any) { this.error.set(e.message || "Impossible d'ajouter la nature comptable."); }
    finally { this.natureLoading.set(false); }
  }

  async deleteNature(code: string) {
    if (!confirm(`Supprimer ${code} ?`)) return;
    try { await this.api.deleteNatureRef(code); const r = await this.api.getNatureRefs(); this.natureRefs.set(this.api.extractList((r as any).data || r)); } catch (e: any) { alert(e.message); }
  }

  showSuccess(msg: string) { this.success.set(msg); setTimeout(() => this.success.set(''), 3000); }
}
