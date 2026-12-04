import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { DataTableComponent, ModalComponent, BtnComponent } from '../../shared/components/ui/ui.components';

const ACTIONS = ['CREATE', 'READ', 'UPDATE', 'DELETE', 'LOGIN', 'TRANSFER', 'SCAN', 'CLÔTURER'];
const TABLES = ['immobilisations', 'mouvements', 'cessions', 'maintenances', 'amortissements', 'sessions_inventaire', 'lignes_inventaire', 'reevaluations', 'fournisseurs', 'utilisateurs', 'geo_refs', 'analytic_refs', 'nature_refs', 'plan_amortissement', 'auth'];

function badge(text: string, color: string) {
  const colors: Record<string, string> = {
    green: 'color:var(--green);background:rgba(52,211,153,0.1);border:1px solid rgba(52,211,153,0.2)',
    amber: 'color:var(--amber);background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.2)',
    blue:  'color:var(--blue-bright);background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2)',
    red:   'color:var(--red);background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.2)',
    purple:'color:var(--purple);background:rgba(168,85,247,0.1);border:1px solid rgba(168,85,247,0.2)',
    default:'color:var(--text-3);background:rgba(255,255,255,0.05);border:1px solid var(--border-1)',
  };
  const s = colors[color] || colors['default'];
  return `<span style="display:inline-flex;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:800;${s}">${text}</span>`;
}

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent, BtnComponent],
  template: `
    <div class="page-shell page-in">
      <div class="page-header">
        <div class="page-title-group">
          <div class="page-eyebrow"><span class="page-eyebrow-dot"></span>Sécurité & Traçabilité</div>
          <h1 class="page-title">Journal d'audit</h1>
          <p class="page-subtitle">Historique complet des actions effectuées par les utilisateurs.</p>
        </div>

        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <ui-btn variant="ghost" (click)="exportCsv()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Exporter CSV
          </ui-btn>
        </div>
      </div>

      <!-- Filters -->
      <div class="section-card" style="margin-bottom:24px">
        <div style="padding:16px;display:grid;grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));gap:16px;align-items:flex-end">
          <div class="pro-field">
            <label class="pro-label">Utilisateur</label>
            <select [(ngModel)]="filters.userId" class="pro-select">
              <option [ngValue]="undefined">Tous</option>
              <option *ngFor="let u of uniqueUsers()" [value]="u.id">{{u.username}} - {{u.prenom}} {{u.nom}}</option>
            </select>
          </div>
          <div class="pro-field">
            <label class="pro-label">Action</label>
            <select [(ngModel)]="filters.action" class="pro-select">
              <option [ngValue]="undefined">Toutes</option>
              <option *ngFor="let a of actions" [value]="a">{{a}}</option>
            </select>
          </div>
          <div class="pro-field">
            <label class="pro-label">Table</label>
            <select [(ngModel)]="filters.tableName" class="pro-select">
              <option [ngValue]="undefined">Toutes</option>
              <option *ngFor="let t of tables" [value]="t">{{t}}</option>
            </select>
          </div>
          <div class="pro-field">
            <label class="pro-label">Date début</label>
            <input type="datetime-local" [(ngModel)]="filters.startDate" class="pro-input"/>
          </div>
          <div style="display:flex;gap:8px">
            <ui-btn (click)="applyFilters()" [loading]="loading()" [extraStyle]="{flex:1}">Filtrer</ui-btn>
            <ui-btn variant="ghost" (click)="resetFilters()" [extraStyle]="{padding:'0 12px'}">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            </ui-btn>
          </div>
        </div>
      </div>

      <div class="section-card">
        <div style="padding:16px">
          <ui-data-table 
            [toolbar]="false"
            [columns]="columns" 
            [data]="logs()" 
            [loading]="loading()"
            [pageSizeOptions]="[20, 50, 100]"
            emptyIcon="📋" 
            emptyTitle="Aucun log d'audit"
            (rowClick)="openDetails($event)"
          ></ui-data-table>
        </div>
      </div>

      <!-- DETAILS MODAL -->
      <ui-modal [open]="!!selectedLog()" (close)="selectedLog.set(null)" title="Détails de l'action" [width]="700">
        <div *ngIf="selectedLog()" style="display:flex;flex-direction:column;gap:20px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
            <div style="display:flex;flex-direction:column;gap:6px">
              <label style="font-size:11px;font-weight:800;color:var(--text-3);letter-spacing:0.05em">DATE</label>
              <div style="font-size:14px;color:var(--text-1)">{{formatDate(selectedLog().changedAt)}}</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px">
              <label style="font-size:11px;font-weight:800;color:var(--text-3);letter-spacing:0.05em">ACTION</label>
              <div [innerHTML]="badge(selectedLog().action, getActionColor(selectedLog().action))"></div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px">
              <label style="font-size:11px;font-weight:800;color:var(--text-3);letter-spacing:0.05em">TABLE</label>
              <div style="font-size:14px;color:var(--text-1);font-family:var(--mono)">{{selectedLog().tableName}}</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px">
              <label style="font-size:11px;font-weight:800;color:var(--text-3);letter-spacing:0.05em">RECORD ID</label>
              <div style="font-size:14px;color:var(--text-1);font-family:var(--mono)">{{selectedLog().recordId || '—'}}</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <label style="font-size:11px;font-weight:800;color:var(--text-3);letter-spacing:0.05em">UTILISATEUR</label>
            <div style="font-size:14px;color:var(--text-1)">{{selectedLog().changedByFullName || selectedLog().changedByUsername || '—'}}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <label style="font-size:11px;font-weight:800;color:var(--text-3);letter-spacing:0.05em">DÉTAILS (JSON)</label>
            <pre style="padding:16px;background:var(--surface-2);border-radius:12px;border:1px solid var(--border);font-size:12px;color:var(--text-1);overflow-x:auto;max-height:300px;overflow-y:auto;box-shadow:var(--shadow-sm)">{{formatJson(selectedLog().details)}}</pre>
          </div>
        </div>
      </ui-modal>
    </div>
  `
})
export class AuditLogsComponent implements OnInit {
  logs = signal<any[]>([]);
  allLogs = signal<any[]>([]);
  loading = signal(true);
  selectedLog = signal<any>(null);
  actions = ACTIONS;
  tables = TABLES;
  filters = {
    userId: undefined as number | undefined,
    action: undefined as string | undefined,
    tableName: undefined as string | undefined,
    startDate: undefined as string | undefined,
    endDate: undefined as string | undefined
  };
  uniqueUsers = signal<any[]>([]);

  badge(text: string, color: string) {
    const colors: Record<string, string> = {
      green: 'color:var(--green);background:rgba(52,211,153,0.1);border:1px solid rgba(52,211,153,0.2)',
      amber: 'color:var(--amber);background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.2)',
      blue:  'color:var(--blue-bright);background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2)',
      red:   'color:var(--red);background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.2)',
      purple:'color:var(--purple);background:rgba(168,85,247,0.1);border:1px solid rgba(168,85,247,0.2)',
      default:'color:var(--text-3);background:rgba(255,255,255,0.05);border:1px solid var(--border-1)',
    };
    const s = colors[color] || colors['default'];
    return `<span style="display:inline-flex;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:800;${s}">${text}</span>`;
  }

  columns = [
    { key: 'changedAt', label: 'Date', render: (v: any) => this.formatDate(v) },
    { key: 'changedByFullName', label: 'Utilisateur', renderHtml: (v: any, r: any) => `<div style="font-weight:700;color:var(--text-1)">${v || r.changedByUsername || '—'}</div>` },
    { key: 'action', label: 'Action', renderHtml: (v: any) => badge(v || '—', this.getActionColor(v)) },
    { key: 'tableName', label: 'Table', renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12.5px">${v || '—'}</span>` },
    { key: 'recordId', label: 'Record ID', renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12.5px">${v || '—'}</span>` },
  ];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadLogs();
  }

  async loadLogs() {
    this.loading.set(true);
    try {
      const r = await this.api.getAuditLogs();
      const data = this.api.extractList(r);
      this.allLogs.set(data);
      this.logs.set(data);
      this.extractUniqueUsers(data);
    } catch (e) {
      console.error(e);
      this.logs.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  extractUniqueUsers(data: any[]) {
    const usersMap = new Map<number, any>();
    data.forEach(log => {
      if (log.changedBy && !usersMap.has(log.changedBy)) {
        usersMap.set(log.changedBy, {
          id: log.changedBy,
          username: log.changedByUsername,
          prenom: log.changedByFullName?.split(' ')[0] || '',
          nom: log.changedByFullName?.split(' ').slice(1).join(' ') || ''
        });
      }
    });
    this.uniqueUsers.set(Array.from(usersMap.values()));
  }

  async applyFilters() {
    this.loading.set(true);
    try {
      const f = this.filters;
      const r = await this.api.getAuditLogs(f);
      const data = this.api.extractList(r);
      this.logs.set(data);
    } catch (e) {
      console.error(e);
    } finally {
      this.loading.set(false);
    }
  }

  resetFilters() {
    this.filters = {
      userId: undefined,
      action: undefined,
      tableName: undefined,
      startDate: undefined,
      endDate: undefined
    };
    this.logs.set(this.allLogs());
  }

  openDetails(log: any) {
    this.selectedLog.set(log);
  }

  formatDate(date: string): string {
    if (!date) return '—';
    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  formatJson(json: string): string {
    if (!json) return '—';
    try {
      const parsed = JSON.parse(json);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return json;
    }
  }

  getActionColor(action: string): string {
    const colorMap: Record<string, string> = {
      CREATE: 'green',
      READ: 'blue',
      UPDATE: 'amber',
      DELETE: 'red',
      LOGIN: 'purple',
      TRANSFER: 'amber',
      SCAN: 'blue',
      CLÔTURER: 'green'
    };
    return colorMap[action] || 'default';
  }

  exportCsv() {
    const data = this.logs();
    if (!data.length) return;
    
    const headers = ['Date', 'Utilisateur', 'Action', 'Table', 'Record ID', 'Détails'];
    const rows = data.map(log => [
      this.formatDate(log.changedAt),
      log.changedByFullName || log.changedByUsername || '',
      log.action,
      log.tableName,
      log.recordId || '',
      log.details || ''
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  }
}
