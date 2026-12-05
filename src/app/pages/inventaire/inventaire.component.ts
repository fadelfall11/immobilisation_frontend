import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { TableComponent, ModalComponent, BtnComponent, AlertComponent, StatCardComponent } from '../../shared/components/ui/ui.components';

function badge(text: string, color: string) {
  const colors: Record<string, string> = {
    green: 'color:var(--green);background:rgba(52,211,153,0.1);border:1px solid rgba(52,211,153,0.2)',
    amber: 'color:var(--amber);background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.2)',
    red:   'color:var(--red);background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.2)',
    blue:  'color:var(--blue-bright);background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2)',
    default: 'color:var(--text-3);background:rgba(255,255,255,0.05);border:1px solid var(--border-1)',
  };
  const s = colors[color] || colors['default'];
  return `<span style="display:inline-flex;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:800;${s}">${text}</span>`;
}

@Component({
  selector: 'app-inventaire',
  standalone: true,
  imports: [CommonModule, FormsModule, TableComponent, ModalComponent, BtnComponent, AlertComponent, StatCardComponent],
  template: `
    <div class="page-shell">
      <section class="page-hero page-in">
        <div class="page-hero-inner">
          <div class="page-hero-copy">
            <div class="page-kicker">Inventaire terrain</div>
            <h1 class="page-title">Inventaire physique</h1>
            <p class="page-subtitle">Organisez les sessions de comptage, suivez l’avancement et accédez rapidement aux écarts constatés depuis une interface plus décisionnelle.</p>
          </div>
          <div style="display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;justify-content:flex-end">
            <div class="hero-metrics">
              <div class="hero-metric">
                <div class="hero-metric-label">Sessions</div>
                <div class="hero-metric-value">{{sessions().length}}</div>
                <div class="hero-metric-sub">Campagnes enregistrées</div>
              </div>
              <div class="hero-metric">
                <div class="hero-metric-label">En cours</div>
                <div class="hero-metric-value">                {{sessions().filter(s => s.statut==='EN_COURS').length}}</div>
                <div class="hero-metric-sub">A suivre aujourd'hui</div>
              </div>
            </div>
            <ui-btn size="lg" (click)="openCreate()" [extraStyle]="{borderRadius:'16px'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="16" height="16"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
              Nouvelle session
            </ui-btn>
          </div>
        </div>
      </section>

      <ui-alert *ngIf="success()" type="success" style="margin-bottom:24px">{{success()}}</ui-alert>

      <!-- Sessions list -->
      <div style="display:flex;flex-direction:column;gap:20px">
        <div *ngIf="loading()" style="display:flex;justify-content:center;padding:60px">
          <div class="skeleton" style="height:120px;width:100%;border-radius:16px"></div>
        </div>
        <div *ngIf="!loading() && sessions().length === 0" style="text-align:center;padding:80px;color:var(--text-3)">
          <div style="font-size:48px;margin-bottom:16px">📋</div>
          <div style="font-size:18px;font-weight:700;color:var(--text-2);margin-bottom:8px">Aucune session d'inventaire</div>
          <div style="font-size:14px">Démarrez votre premier inventaire physique</div>
        </div>

        <div *ngFor="let s of sessions()" class="section-card"
          style="padding:28px;display:flex;align-items:center;gap:28px;cursor:pointer;transition:all 0.3s var(--ease)"
          (click)="openSession(s)"
          (mouseenter)="$any($event.currentTarget).style.transform='translateY(-2px)'; $any($event.currentTarget).style.boxShadow='0 16px 40px rgba(37,99,235,0.12)'"
          (mouseleave)="$any($event.currentTarget).style.transform=''; $any($event.currentTarget).style.boxShadow=''">

          <!-- Icon -->
          <div [style.background]="s.statut==='CLOTURE'?'rgba(52,211,153,0.1)':s.statut==='EN_COURS'?'linear-gradient(135deg,var(--blue),var(--indigo))':'rgba(255,255,255,0.05)'"
            style="width:56px;height:56px;border-radius:16px;display:grid;place-items:center;flex-shrink:0">
            <svg viewBox="0 0 24 24" fill="none" [attr.stroke]="s.statut==='CLOTURE'?'var(--green)':s.statut==='EN_COURS'?'white':'var(--text-3)'" stroke-width="2.5" width="26" height="26">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>

          <!-- Info -->
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
              <h3 style="font-size:17px;font-weight:800;color:var(--text-1)">{{s.libelle}}</h3>
              <span [innerHTML]="sessionBadge(s.statut)"></span>
            </div>
            <div style="font-size:13px;color:var(--text-3);display:flex;gap:20px">
              <span>📅 Démarrée le {{s.dateDebut ? (s.dateDebut | date:'dd/MM/yyyy') : '—'}}</span>
              <span *ngIf="s.actifsScannes != null">📦 {{s.actifsScannes}} / {{s.totalActifs}} actifs scannés</span>
            </div>
          </div>

          <!-- Progress -->
          <div *ngIf="s.tauxInventaire != null" style="text-align:right;min-width:100px">
            <div style="font-size:28px;font-weight:900;letter-spacing:-0.04em;color:var(--blue-bright)">{{s.tauxInventaire | number:'1.0-0'}}%</div>
            <div style="font-size:11px;color:var(--text-3);font-weight:700;letter-spacing:0.05em">COMPLÉTÉ</div>
          </div>

          <!-- Actions -->
          <div style="display:flex;gap:8px" (click)="$event.stopPropagation()">
            <ui-btn *ngIf="s.statut==='EN_COURS'" variant="danger" size="sm" (click)="cloturer(s)" [extraStyle]="{borderRadius:'10px'}">Clôturer</ui-btn>
            <ui-btn variant="ghost" size="sm" (click)="exportPdf(s)" [extraStyle]="{borderRadius:'10px'}">PDF</ui-btn>
          </div>
        </div>
      </div>

      <!-- Session detail modal -->
      <ui-modal [open]="!!activeSession()" (close)="activeSession.set(null)" [title]="activeSession()?.libelle || 'Session'" [width]="900">
        <div *ngIf="activeSession()">
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:28px">
            <ui-stat-card [accent]="true" label="Actifs scannés" [value]="activeSession().actifsScannes ?? '—'"></ui-stat-card>
            <ui-stat-card label="Total actifs" [value]="activeSession().totalActifs ?? '—'"></ui-stat-card>
            <ui-stat-card label="Taux inventaire" [value]="(activeSession().tauxInventaire ?? 0) + '%'"></ui-stat-card>
          </div>
          <div *ngIf="activeSession().statut==='EN_COURS'" class="section-card" style="padding:20px;margin-bottom:24px">
            <div class="section-title" style="margin-bottom:14px">Scanner un actif</div>
            <ui-alert *ngIf="scanError()" type="error" style="margin-bottom:12px">{{scanError()}}</ui-alert>
            <ui-alert *ngIf="scanSuccess()" type="success" style="margin-bottom:12px">{{scanSuccess()}}</ui-alert>
            <div class="toolbar-row" style="align-items:flex-end;gap:12px">
              <div class="pro-field" style="flex:1">
                <label class="pro-label">Code-barres / QR code</label>
                <input [(ngModel)]="scanForm.qrCodeScanne" (keyup.enter)="scanActiveAsset()"
                  class="pro-input" maxlength="100" placeholder="Scanner ou saisir le code de l'actif"/>
              </div>
              <div class="pro-field" style="flex:1">
                <label class="pro-label">Remarque (facultatif)</label>
                <input [(ngModel)]="scanForm.remarques" class="pro-input" maxlength="500"/>
              </div>
              <ui-btn (click)="scanActiveAsset()" [loading]="scanning()"
                [disabled]="scanning() || !scanForm.qrCodeScanne.trim()">Valider le scan</ui-btn>
            </div>
          </div>
          <ui-table [columns]="ligneColumns" [data]="lignes()" [loading]="lignesLoading()"
            emptyIcon="📋" emptyTitle="Aucune ligne de scan" emptyDesc="Scannez des actifs pour les voir ici"></ui-table>
        </div>
      </ui-modal>

      <!-- CREATE MODAL -->
      <ui-modal [open]="showCreate()" (close)="closeCreate()" title="Nouvelle session d'inventaire"
        eyebrow="Campagne de contrôle"
        subtitle="Définissez la session qui servira à vérifier la présence des immobilisations."
        tone="indigo" [showFooter]="true" [fitViewport]="true"
        [bodyPadding]="'20px 22px'" [width]="560">
        <div class="form-modal-stack">
          <ui-alert *ngIf="createError()" type="error">{{createError()}}</ui-alert>
          <div style="display:flex;flex-direction:column;gap:8px">
            <label style="font-size:12px;font-weight:700;color:var(--text-3)">Libellé de la session *</label>
            <input maxlength="200" required placeholder="Ex: Inventaire physique Q1 2025…" [(ngModel)]="form.libelle" class="pro-input"/>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <label style="font-size:12px;font-weight:700;color:var(--text-3)">Date de début *</label>
            <input type="date" [max]="today" [(ngModel)]="form.dateDebut" class="pro-input"/>
          </div>
        </div>
        <div modal-footer class="form-modal-actions">
          <ui-btn variant="ghost" (click)="closeCreate()">Annuler</ui-btn>
          <ui-btn (click)="createSession()" [loading]="creating()" [disabled]="creating() || isSessionFormInvalid()">Créer la session</ui-btn>
        </div>
      </ui-modal>
    </div>
  `
})
export class InventaireComponent implements OnInit {
  sessions = signal<any[]>([]);
  lignes = signal<any[]>([]);
  loading = signal(true);
  lignesLoading = signal(false);
  activeSession = signal<any>(null);
  showCreate = signal(false);
  creating = signal(false);
  createError = signal('');
  success = signal('');
  scanError = signal('');
  scanSuccess = signal('');
  scanning = signal(false);
  today = new Date().toISOString().slice(0, 10);
  form = { libelle: '', dateDebut: this.today };
  scanForm = { qrCodeScanne: '', remarques: '' };

  ligneColumns = [
    { key: 'immobilisationCode', label: 'Code actif', renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12.5px;color:var(--blue-bright)">${v || '—'}</span>` },
    { key: 'immobilisationLibelle', label: 'Libellé', render: (v: any) => v || '—' },
    { key: 'currentGeoCode', label: 'Localisation', render: (v: any) => v || '—' },
    { key: 'present', label: 'Présent', renderHtml: (v: any) => badge(v ? 'OUI' : 'NON', v ? 'green' : 'red') },
    { key: 'ecartConstate', label: 'Écart', renderHtml: (v: any) => badge(v ? 'Oui' : 'Non', v ? 'amber' : 'default') },
    { key: 'remarques', label: 'Remarques', render: (v: any) => v || '—' },
  ];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getSessions()
      .then(r => this.sessions.set(this.api.extractList(r)))
      .catch(() => this.sessions.set([]))
      .finally(() => this.loading.set(false));
  }

  openSession(s: any) {
    this.activeSession.set(s);
    this.scanForm = { qrCodeScanne: '', remarques: '' };
    this.scanError.set('');
    this.scanSuccess.set('');
    this.lignesLoading.set(true);
    this.api.getLignesSession(s.id)
      .then(r => this.lignes.set(this.api.extractList(r)))
      .catch(() => this.lignes.set([]))
      .finally(() => this.lignesLoading.set(false));
  }

  async scanActiveAsset() {
    const session = this.activeSession();
    const qrCodeScanne = this.scanForm.qrCodeScanne.trim();
    if (!session || session.statut !== 'EN_COURS' || !qrCodeScanne) return;

    this.scanning.set(true);
    this.scanError.set('');
    this.scanSuccess.set('');
    try {
      await this.api.scannerInventaire({
        sessionId: session.id,
        qrCodeScanne,
        remarques: this.scanForm.remarques.trim() || null,
      });
      const [linesResponse, sessionsResponse] = await Promise.all([
        this.api.getLignesSession(session.id),
        this.api.getSessions(),
      ]);
      this.lignes.set(this.api.extractList(linesResponse));
      const updatedSessions = this.api.extractList(sessionsResponse);
      this.sessions.set(updatedSessions);
      this.activeSession.set(updatedSessions.find((item: any) => item.id === session.id) ?? session);
      this.scanForm = { qrCodeScanne: '', remarques: '' };
      this.scanSuccess.set('Actif enregistré dans la session.');
    } catch (e: any) {
      this.scanError.set(e.message || 'Impossible d’enregistrer le scan.');
    } finally {
      this.scanning.set(false);
    }
  }

  openCreate(): void {
    this.form = { libelle: '', dateDebut: this.today };
    this.createError.set('');
    this.showCreate.set(true);
  }

  closeCreate(): void {
    this.showCreate.set(false);
    this.createError.set('');
  }

  isValidDate(value: string): boolean {
    if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) return false;
    const parsed = new Date(value + 'T00:00:00Z');
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }

  isSessionFormInvalid(): boolean {
    return !this.form.libelle.trim()
      || this.form.libelle.trim().length > 200
      || !this.isValidDate(this.form.dateDebut)
      || this.form.dateDebut > this.today;
  }

  async createSession() {
    if (this.isSessionFormInvalid()) {
      this.createError.set("Renseignez un libellé de 200 caractères maximum et une date de début.");
      return;
    }
    this.creating.set(true); this.createError.set('');
    try {
      await this.api.createSession({ libelle: this.form.libelle.trim(), dateDebut: this.form.dateDebut });
      this.showCreate.set(false);
      this.form = { libelle: '', dateDebut: '' };
      this.success.set('Session créée avec succès');
      const r = await this.api.getSessions();
      this.sessions.set(this.api.extractList(r));
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) { this.createError.set(e.message || 'Erreur'); }
    finally { this.creating.set(false); }
  }

  async cloturer(s: any) {
    if (!confirm(`Clôturer la session "${s.libelle}" ?`)) return;
    try {
      await this.api.cloturerSession(s.id);
      this.success.set('Session clôturée');
      const r = await this.api.getSessions();
      this.sessions.set(this.api.extractList(r));
      setTimeout(() => this.success.set(''), 3000);
    } catch (e: any) { alert(e.message); }
  }

  async exportPdf(s: any) {
    try {
      const blob = await this.api.exportInventoryReportPdf(s.id);
      const url = URL.createObjectURL(blob as Blob);
      const a = document.createElement('a'); a.href = url; a.download = `inventaire-${s.id}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { alert('Export non disponible'); }
  }

  sessionBadge(statut: string) {
    const c = statut === 'CLOTURE' ? 'green' : statut === 'EN_COURS' ? 'blue' : 'amber';
    return badge(statut?.replace('_', ' ') || '—', c);
  }
}
