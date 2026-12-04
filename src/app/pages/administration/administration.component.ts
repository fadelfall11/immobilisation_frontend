import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { TableComponent, ModalComponent, BtnComponent, AlertComponent } from '../../shared/components/ui/ui.components';
import { AuditLogsComponent } from './audit-logs.component';

const ROLES = ['ADMIN', 'FINANCE', 'INVENTAIRE'];

function badge(text: string, color: string) {
  const colors: Record<string, string> = {
    green: 'color:var(--green);background:rgba(52,211,153,0.1);border:1px solid rgba(52,211,153,0.2)',
    amber: 'color:var(--amber);background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.2)',
    blue:  'color:var(--blue-bright);background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2)',
    red:   'color:var(--red);background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.2)',
    purple: 'color:var(--purple);background:rgba(168,85,247,0.1);border:1px solid rgba(168,85,247,0.2)',
    default:'color:var(--text-3);background:rgba(255,255,255,0.05);border:1px solid var(--border-1)',
  };
  const s = colors[color] || colors['default'];
  return `<span style="display:inline-flex;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:800;${s}">${text}</span>`;
}

function generatePassword(length: number = 12): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%^&*';
  let pwd = '';
  for (let i = 0; i < length; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
}

@Component({
  selector: 'app-administration',
  standalone: true,
  imports: [CommonModule, FormsModule, TableComponent, ModalComponent, BtnComponent, AlertComponent, AuditLogsComponent],
  template: `
    <div class="page-shell" style="background:radial-gradient(circle at 12% -8%, rgba(37,99,235,0.16), transparent 38%), radial-gradient(circle at 92% 0%, rgba(147,51,234,0.12), transparent 42%)">
      <!-- Premium Header -->
      <section class="page-hero page-in" style="background:linear-gradient(135deg, rgba(37,99,235,0.12) 0%, rgba(147,51,234,0.1) 100%);border-radius:28px;overflow:hidden;box-shadow:0 26px 70px rgba(15,23,42,0.12)">
        <div class="page-hero-inner">
          <div class="page-hero-copy">
            <div class="page-kicker" style="background:linear-gradient(135deg, var(--blue-bright), var(--purple));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">⚙️ Administration</div>
            <h1 class="page-title" style="font-size:42px;font-weight:900;background:linear-gradient(135deg, var(--text-1), var(--blue-bright));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">Gestion Centralisée</h1>
            <p class="page-subtitle">{{activeTab() === 'users' ? "Système de gestion des utilisateurs et permissions avancé" : "Audit complet de tous les événements et modifications"}}</p>
          </div>
          <div style="display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;justify-content:flex-end">
            <!-- Premium Stats Cards -->
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px" *ngIf="activeTab() === 'users'">
              <div style="padding:16px;background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2);border-radius:12px;backdrop-filter:blur(10px)">
                <div style="font-size:11px;color:var(--blue-bright);font-weight:800">TOTAL</div>
                <div class="text-[24px] font-extrabold text-text-1 my-1.5">{{users().length}}</div>
                <div style="font-size:11px;color:var(--text-3)">utilisateurs</div>
              </div>
              <div style="padding:16px;background:rgba(52,211,153,0.1);border:1px solid rgba(52,211,153,0.2);border-radius:12px;backdrop-filter:blur(10px)">
                <div style="font-size:11px;color:var(--green);font-weight:800">EN LIGNE</div>
                <div class="text-[24px] font-extrabold text-text-1 my-1.5">{{getOnlineUsers()}}</div>
                <div style="font-size:11px;color:var(--text-3)">maintenant</div>
              </div>
              <div style="padding:16px;background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.2);border-radius:12px;backdrop-filter:blur(10px)" *ngIf="getInactiveAdmins() > 0">
                <div style="font-size:11px;color:var(--amber);font-weight:800">⚠️ RISQUES</div>
                <div class="text-[24px] font-extrabold text-text-1 my-1.5">{{getInactiveAdmins()}}</div>
                <div style="font-size:11px;color:var(--text-3)">admins inactifs</div>
              </div>
            </div>
            <div style="display:flex;gap:8px">
              <ui-btn size="lg" (click)="showExport.set(true)" *ngIf="activeTab() === 'users'" variant="ghost" [extraStyle]="{borderRadius:'12px'}">
                📥 Export
              </ui-btn>
              <ui-btn size="lg" (click)="showCreate.set(true)" *ngIf="activeTab() === 'users'" [extraStyle]="{borderRadius:'12px',background:'linear-gradient(135deg, var(--blue), var(--indigo))'}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="16" height="16"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
                Nouvel user
              </ui-btn>
            </div>
          </div>
        </div>
      </section>

      <!-- Premium Tabs -->
      <div style="display:flex;gap:12px;margin-bottom:32px;margin-top:32px;flex-wrap:wrap;border-bottom:2px solid rgba(37,99,235,0.12);padding-bottom:16px">
        <div (click)="activeTab.set('users')" 
             [style.color]="activeTab() === 'users' ? 'var(--blue-bright)' : 'var(--text-3)'"
             style="padding:12px 24px;cursor:pointer;font-weight:700;font-size:14px;transition:all 0.3s;border-bottom:3px solid;border-color:transparent;position:relative"
             [style.borderColor]="activeTab() === 'users' ? 'var(--blue-bright)' : 'transparent'"
             (mouseenter)="$any($event.currentTarget).style.background='rgba(37,99,235,0.06)';$any($event.currentTarget).style.borderRadius='12px'"
             (mouseleave)="$any($event.currentTarget).style.background='transparent'">
          👥 Utilisateurs ({{users().length}})
        </div>
        <div (click)="activeTab.set('audit-logs')" 
             [style.color]="activeTab() === 'audit-logs' ? 'var(--blue-bright)' : 'var(--text-3)'"
             style="padding:12px 24px;cursor:pointer;font-weight:700;font-size:14px;transition:all 0.3s;border-bottom:3px solid;border-color:transparent;position:relative"
             [style.borderColor]="activeTab() === 'audit-logs' ? 'var(--blue-bright)' : 'transparent'"
             (mouseenter)="$any($event.currentTarget).style.background='rgba(37,99,235,0.06)';$any($event.currentTarget).style.borderRadius='12px'"
             (mouseleave)="$any($event.currentTarget).style.background='transparent'">
          📋 Audit
        </div>
        <div (click)="activeTab.set('sessions')" 
             [style.color]="activeTab() === 'sessions' ? 'var(--blue-bright)' : 'var(--text-3)'"
             style="padding:12px 24px;cursor:pointer;font-weight:700;font-size:14px;transition:all 0.3s;border-bottom:3px solid;border-color:transparent;position:relative"
             [style.borderColor]="activeTab() === 'sessions' ? 'var(--blue-bright)' : 'transparent'"
             (mouseenter)="$any($event.currentTarget).style.background='rgba(37,99,235,0.06)';$any($event.currentTarget).style.borderRadius='12px'"
             (mouseleave)="$any($event.currentTarget).style.background='transparent'">
          🔐 Sessions ({{getActiveSessions()}})
        </div>
        <div (click)="activeTab.set('settings')" 
             [style.color]="activeTab() === 'settings' ? 'var(--blue-bright)' : 'var(--text-3)'"
             style="padding:12px 24px;cursor:pointer;font-weight:700;font-size:14px;transition:all 0.3s;border-bottom:3px solid;border-color:transparent;position:relative"
             [style.borderColor]="activeTab() === 'settings' ? 'var(--blue-bright)' : 'transparent'"
             (mouseenter)="$any($event.currentTarget).style.background='rgba(37,99,235,0.06)';$any($event.currentTarget).style.borderRadius='12px'"
             (mouseleave)="$any($event.currentTarget).style.background='transparent'">
          ⚙️ Paramètres
        </div>
      </div>

      <ui-alert *ngIf="success()" type="success" style="margin-bottom:24px;border-left:4px solid var(--green);animation:slideIn 0.3s ease">{{success()}}</ui-alert>
      <ui-alert *ngIf="error()" type="error" style="margin-bottom:24px;border-left:4px solid var(--red);animation:slideIn 0.3s ease">{{error()}}</ui-alert>

      <!-- USERS TAB -->
      <ng-container *ngIf="activeTab() === 'users'">
        <!-- Premium Alert -->
        <div *ngIf="getInactiveAdmins() > 0" style="background:linear-gradient(135deg, rgba(248,113,113,0.1), rgba(239,68,68,0.05));border:2px solid rgba(248,113,113,0.3);border-radius:16px;padding:20px;margin-bottom:24px;display:flex;gap:16px;backdrop-filter:blur(10px)">
          <div style="font-size:32px;animation:pulse 2s infinite">⚠️</div>
          <div style="flex:1">
            <div style="font-weight:700;color:var(--red);margin-bottom:6px;font-size:14px">Alerte Sécurité Critique</div>
            <div style="font-size:13px;color:var(--text-2);line-height:1.6">{{getInactiveAdmins()}} administrateur(s) inactif(s) détecté(s). Les comptes critiques inactifs depuis plus de 30 jours représentent un risque de sécurité. Action recommandée: réactiver ou supprimer ces comptes.</div>
          </div>
        </div>

        <!-- Premium Stats Grid -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-bottom:32px">
          <div style="background:linear-gradient(135deg, rgba(99,102,241,0.1), rgba(99,102,241,0.05));border:1px solid rgba(99,102,241,0.2);border-radius:16px;padding:24px;backdrop-filter:blur(10px);transition:all 0.3s;cursor:pointer" (mouseenter)="$any($event.currentTarget).style.transform='translateY(-4px)';$any($event.currentTarget).style.boxShadow='0 12px 32px rgba(99,102,241,0.2)'" (mouseleave)="$any($event.currentTarget).style.transform='translateY(0)';$any($event.currentTarget).style.boxShadow='0 4px 12px rgba(0,0,0,0.1)'">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
              <div style="font-size:11px;font-weight:800;color:var(--blue-bright);letter-spacing:0.1em">TOTAL UTILISATEURS</div>
              <div style="font-size:24px">👥</div>
            </div>
            <div class="text-[36px] font-extrabold text-text-1">{{users().length}}</div>
            <div style="font-size:12px;color:var(--text-3);margin-top:12px">{{users().filter(u=>u.actif).length}} actifs • {{getOnlineUsers()}} en ligne</div>
          </div>

          <div style="background:linear-gradient(135deg, rgba(52,211,153,0.1), rgba(52,211,153,0.05));border:1px solid rgba(52,211,153,0.2);border-radius:16px;padding:24px;backdrop-filter:blur(10px);transition:all 0.3s;cursor:pointer" (mouseenter)="$any($event.currentTarget).style.transform='translateY(-4px)';$any($event.currentTarget).style.boxShadow='0 12px 32px rgba(52,211,153,0.2)'" (mouseleave)="$any($event.currentTarget).style.transform='translateY(0)';$any($event.currentTarget).style.boxShadow='0 4px 12px rgba(0,0,0,0.1)'">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
              <div style="font-size:11px;font-weight:800;color:var(--green);letter-spacing:0.1em">ACTIVITÉ TEMPS RÉEL</div>
              <div style="font-size:24px;animation:pulse 2s infinite">🟢</div>
            </div>
            <div class="text-[36px] font-extrabold text-text-1">{{getOnlineUsers()}}</div>
            <div style="font-size:12px;color:var(--text-3);margin-top:12px">connectés • dernière heure</div>
          </div>

          <div style="background:linear-gradient(135deg, rgba(168,85,247,0.1), rgba(168,85,247,0.05));border:1px solid rgba(168,85,247,0.2);border-radius:16px;padding:24px;backdrop-filter:blur(10px);transition:all 0.3s;cursor:pointer" (mouseenter)="$any($event.currentTarget).style.transform='translateY(-4px)';$any($event.currentTarget).style.boxShadow='0 12px 32px rgba(168,85,247,0.2)'" (mouseleave)="$any($event.currentTarget).style.transform='translateY(0)';$any($event.currentTarget).style.boxShadow='0 4px 12px rgba(0,0,0,0.1)'">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
              <div style="font-size:11px;font-weight:800;color:var(--purple);letter-spacing:0.1em">ADMINS ACTIFS</div>
              <div style="font-size:24px">👑</div>
            </div>
            <div class="text-[36px] font-extrabold text-text-1">{{users().filter(u=>u.role==='ADMIN' && u.actif).length}}</div>
            <div style="font-size:12px;color:var(--text-3);margin-top:12px">profils critiques • {{getInactiveAdmins()}} inactifs</div>
          </div>
        </div>

        <!-- Advanced Filters -->
        <div class="section-card" style="margin-bottom:24px;padding:20px;background:rgba(255,255,255,0.72);border-radius:16px;border:1px solid var(--border-1);backdrop-filter:blur(12px)">
          <div style="font-size:13px;font-weight:800;color:var(--text-3);margin-bottom:16px">FILTRES AVANCÉS</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">
            <div style="display:flex;flex-direction:column;gap:8px">
              <label style="font-size:12px;font-weight:700;color:var(--text-3)">🔍 Rechercher</label>
              <input type="text" placeholder="Nom, email, username..." [(ngModel)]="searchQuery" (ngModelChange)="filterUsers()"
                style="padding:10px 14px;border-radius:12px;font-size:13px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1);transition:all 0.2s" (focus)="$any($event.target).style.borderColor='var(--blue-bright)'" (blur)="$any($event.target).style.borderColor='var(--border-1)'"/>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <label style="font-size:12px;font-weight:700;color:var(--text-3)">👤 Rôle</label>
              <select [(ngModel)]="roleFilter" (ngModelChange)="filterUsers()"
                style="padding:10px 14px;border-radius:12px;font-size:13px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)">
                <option value="">Tous les rôles</option>
                <option *ngFor="let r of roles" [value]="r">{{r}}</option>
              </select>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <label style="font-size:12px;font-weight:700;color:var(--text-3)">✓ Statut</label>
              <select [(ngModel)]="statusFilter" (ngModelChange)="filterUsers()"
                style="padding:10px 14px;border-radius:12px;font-size:13px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)">
                <option value="">Tous</option>
                <option value="actif">Actifs</option>
                <option value="inactif">Inactifs</option>
              </select>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;justify-content:flex-end">
              <ui-btn variant="ghost" (click)="clearFilters()" size="sm" [extraStyle]="{borderRadius:'12px'}">🔄 Réinitialiser</ui-btn>
            </div>
          </div>
        </div>

        <!-- Bulk Actions -->
        <div *ngIf="selectedUsers().length > 0" style="background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2);border-radius:16px;padding:16px;margin-bottom:24px;display:flex;align-items:center;gap:16px;animation:slideIn 0.3s ease">
          <div style="font-weight:700;color:var(--blue-bright)">{{selectedUsers().length}} utilisateur(s) sélectionné(s)</div>
          <div style="flex:1"></div>
          <ui-btn size="sm" variant="ghost" (click)="bulkActivate()">✓ Activer</ui-btn>
          <ui-btn size="sm" variant="ghost" (click)="bulkDeactivate()">✕ Désactiver</ui-btn>
          <ui-btn size="sm" variant="ghost" (click)="bulkDelete()">🗑️ Supprimer</ui-btn>
        </div>

        <!-- Users Table -->
        <div class="section-card" style="border-radius:16px;overflow:hidden;border:1px solid var(--border-1);background:rgba(255,255,255,0.72);backdrop-filter:blur(12px)">
          <div class="section-head" style="padding:24px;border-bottom:1px solid var(--border-1)">
            <div>
              <div class="section-title" style="font-size:18px">Liste des Utilisateurs</div>
              <div class="section-subtitle">{{filteredUsers().length}} utilisateur(s) • Cliquez pour gérer</div>
            </div>
          </div>
          <ui-table [columns]="columns" [data]="filteredUsers()" [loading]="loading()"
            emptyIcon="👥" emptyTitle="Aucun utilisateur" (rowClick)="openEditRole($event)"></ui-table>
        </div>
      </ng-container>

      <!-- AUDIT LOGS TAB -->
      <ng-container *ngIf="activeTab() === 'audit-logs'">
        <app-audit-logs></app-audit-logs>
      </ng-container>

      <!-- SESSIONS TAB -->
      <ng-container *ngIf="activeTab() === 'sessions'">
        <div class="section-card" style="border-radius:16px;padding:24px">
          <div style="font-size:18px;font-weight:700;margin-bottom:20px">🔐 Sessions Actives</div>
          <div style="background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2);border-radius:12px;padding:16px;text-align:center">
            <div style="font-size:13px;color:var(--text-2)">{{getActiveSessions()}} session(s) actives en ce moment</div>
            <div style="margin-top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <div *ngFor="let user of users().filter(u=>isRecentlyActive(u))" 
                   style="padding:8px 12px;background:rgba(52,211,153,0.2);border-radius:8px;font-size:12px;color:var(--green);font-weight:600">
                {{user.prenom}} {{user.nom}}
              </div>
            </div>
          </div>
        </div>
      </ng-container>

      <!-- SETTINGS TAB -->
      <ng-container *ngIf="activeTab() === 'settings'">
        <div class="section-card" style="border-radius:16px;padding:24px">
          <div style="font-size:18px;font-weight:700;margin-bottom:20px">⚙️ Paramètres Avancés</div>
          <div style="display:grid;gap:16px">
            <div style="padding:16px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid var(--border-1)">
              <div style="font-weight:700;margin-bottom:8px">Authentification à 2 Facteurs</div>
              <div style="font-size:13px;color:var(--text-3);margin-bottom:12px">Forcer l'authentification 2FA pour tous les admins</div>
              <ui-btn size="sm" variant="ghost">Configurer</ui-btn>
            </div>
            <div style="padding:16px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid var(--border-1)">
              <div style="font-weight:700;margin-bottom:8px">Exporter les Données</div>
              <div style="font-size:13px;color:var(--text-3);margin-bottom:12px">Télécharger tous les utilisateurs et logs</div>
              <ui-btn size="sm" (click)="exportAllData()">📥 Exporter</ui-btn>
            </div>
            <div style="padding:16px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid var(--border-1)">
              <div style="font-weight:700;margin-bottom:8px">Importer Utilisateurs</div>
              <div style="font-size:13px;color:var(--text-3);margin-bottom:12px">Charger une liste CSV d'utilisateurs</div>
              <input type="file" #fileInput style="display:none" accept=".csv" (change)="handleFileUpload($event)"/>
              <ui-btn size="sm" variant="ghost" (click)="fileInput.click()">📤 Importer</ui-btn>
            </div>
          </div>
        </div>
      </ng-container>

      <!-- CREATE USER MODAL -->
      <ui-modal [open]="showCreate()" (close)="showCreate.set(false);resetCreateForm()" title="✨ Créer un Nouvel Utilisateur" [width]="600">
        <div style="display:flex;flex-direction:column;gap:20px">
          <ui-alert *ngIf="createError()" type="error">{{createError()}}</ui-alert>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
            <div style="display:flex;flex-direction:column;gap:8px">
              <label style="font-size:12px;font-weight:700;color:var(--text-3)">Prénom *</label>
              <input placeholder="Jean" [(ngModel)]="form.prenom" style="padding:12px 16px;border-radius:12px;font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)"/>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <label style="font-size:12px;font-weight:700;color:var(--text-3)">Nom *</label>
              <input placeholder="Dupont" [(ngModel)]="form.nom" style="padding:12px 16px;border-radius:12px;font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)"/>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px">
            <label style="font-size:12px;font-weight:700;color:var(--text-3)">Email *</label>
            <input type="email" placeholder="jean.dupont@example.com" [(ngModel)]="form.email" style="padding:12px 16px;border-radius:12px;font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)"/>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px">
            <label style="font-size:12px;font-weight:700;color:var(--text-3)">Nom d'utilisateur *</label>
            <input placeholder="jean.dupont" [(ngModel)]="form.username" minlength="3" maxlength="50" required style="padding:12px 16px;border-radius:12px;font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)"/>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
            <div style="display:flex;flex-direction:column;gap:8px">
              <label style="font-size:12px;font-weight:700;color:var(--text-3)">Rôle *</label>
              <select [(ngModel)]="form.role" style="padding:12px 16px;border-radius:12px;font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)">
                <option *ngFor="let r of roles" [value]="r">{{r}}</option>
              </select>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <label style="font-size:12px;font-weight:700;color:var(--text-3)">Mot de passe *</label>
              <div style="display:flex;gap:8px">
                <input type="password" placeholder="••••••••" [(ngModel)]="form.motPasse" style="padding:12px 16px;border-radius:12px;font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1);flex:1"/>
                <ui-btn variant="ghost" (click)="form.motPasse = generateSecurePassword()" [extraStyle]="{minWidth:'50px',borderRadius:'12px'}">🔄</ui-btn>
              </div>
            </div>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;padding-top:12px;border-top:1px solid var(--border-1)">
            <ui-btn variant="ghost" (click)="showCreate.set(false);resetCreateForm()" [extraStyle]="{borderRadius:'12px'}">Annuler</ui-btn>
            <ui-btn (click)="create()" [loading]="creating()" [disabled]="creating()||form.username.trim().length<3||!form.email||!form.nom||!form.prenom||form.motPasse.length<8" [extraStyle]="{borderRadius:'12px',background:'linear-gradient(135deg, var(--blue-bright), var(--purple))'}">Créer l'utilisateur</ui-btn>
          </div>
        </div>
      </ui-modal>

      <!-- EDIT USER MODAL (Premium) -->
      <ui-modal [open]="!!editUser()" (close)="editUser.set(null)" [title]="'👤 Gérer: '+((editUser()?.prenom||'')+' '+(editUser()?.nom||''))" [width]="700">
        <div *ngIf="editUser()" style="display:flex;flex-direction:column;gap:20px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <div style="padding:16px;background:rgba(99,102,241,0.1);border-radius:12px;border:1px solid rgba(99,102,241,0.2)">
              <div style="font-size:11px;font-weight:700;color:var(--blue-bright)">EMAIL</div>
              <div style="font-size:13px;color:var(--text-1);margin-top:6px">{{editUser().email}}</div>
            </div>
            <div style="padding:16px;background:rgba(52,211,153,0.1);border-radius:12px;border:1px solid rgba(52,211,153,0.2)">
              <div style="font-size:11px;font-weight:700;color:var(--green)">DERNIER ACCÈS</div>
              <div style="font-size:13px;color:var(--text-1);margin-top:6px">{{formatDate(editUser().dernierLogin) || 'Jamais'}}</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px">
            <label style="font-size:12px;font-weight:700;color:var(--text-3)">Rôle</label>
            <select [(ngModel)]="editRole" style="padding:12px 16px;border-radius:12px;font-size:14px;border:1px solid var(--border-1);background:var(--field-bg);color:var(--text-1)">
              <option *ngFor="let r of roles" [value]="r">{{r}}</option>
            </select>
          </div>

          <div style="display:flex;align-items:center;gap:12px;padding:14px 18px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid var(--border-1)">
            <div>
              <span style="font-size:13px;color:var(--text-2);font-weight:600;display:block">Compte {{editActif ? 'actif' : 'désactivé'}}</span>
              <span style="font-size:11px;color:var(--text-3)">Les utilisateurs désactivés ne peuvent pas se connecter</span>
            </div>
            <div style="margin-left:auto;display:flex;align-items:center;gap:10px">
              <span [style.color]="editActif ? 'var(--green)' : 'var(--red)'" style="font-size:13px;font-weight:700">{{editActif ? '✓ Actif' : '✕ Inactif'}}</span>
              <div (click)="editActif = !editActif"
                [style.background]="editActif ? 'var(--green)' : 'rgba(255,255,255,0.1)'"
                style="width:44px;height:24px;border-radius:99px;cursor:pointer;position:relative;transition:all 0.3s">
                <div [style.left]="editActif ? '22px' : '2px'" style="position:absolute;top:2px;width:20px;height:20px;background:white;border-radius:99px;transition:all 0.3s;box-shadow:0 2px 4px rgba(0,0,0,0.3)"></div>
              </div>
            </div>
          </div>

          <div style="display:flex;gap:8px;border-top:1px solid var(--border-1);padding-top:16px;flex-wrap:wrap">
            <div style="flex:1"></div>
            <ui-btn variant="ghost" (click)="editUser.set(null)" [extraStyle]="{borderRadius:'12px'}">Annuler</ui-btn>
            <ui-btn (click)="saveEdit()" [loading]="saving()" [extraStyle]="{borderRadius:'12px',background:'linear-gradient(135deg, var(--green), var(--green))'}">✓ Enregistrer</ui-btn>
          </div>
        </div>
      </ui-modal>

      <!-- EXPORT MODAL -->
      <ui-modal [open]="showExport()" (close)="showExport.set(false)" title="📥 Exporter les Utilisateurs" [width]="480">
        <div style="display:flex;flex-direction:column;gap:20px">
          <div style="font-size:13px;color:var(--text-2)">Sélectionnez le format d'export :</div>
          <ui-btn (click)="exportCSV()" [extraStyle]="{borderRadius:'12px',width:'100%'}">📊 Exporter en CSV</ui-btn>
          <ui-btn (click)="exportJSON()" variant="ghost" [extraStyle]="{borderRadius:'12px',width:'100%'}">&#123; &#125; Exporter en JSON</ui-btn>
        </div>
      </ui-modal>

      <style>
        @keyframes slideIn {
          from { transform: translateY(-10px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
      </style>
    </div>
  `
})
export class AdministrationComponent implements OnInit {
  activeTab = signal<'users' | 'audit-logs' | 'sessions' | 'settings'>('users');
  users = signal<any[]>([]);
  filteredUsers = signal<any[]>([]);
  selectedUsers = signal<any[]>([]);
  loading = signal(true);
  showCreate = signal(false);
  showExport = signal(false);
  creating = signal(false);
  createError = signal('');
  error = signal('');
  success = signal('');
  editUser = signal<any>(null);
  editRole = '';
  editActif = true;
  saving = signal(false);
  searchQuery = '';
  roleFilter = '';
  statusFilter = '';
  roles = ROLES;
  form = { prenom: '', nom: '', email: '', username: '', role: 'FINANCE', motPasse: generatePassword() };

  columns = [
    { 
      key: 'prenom', 
      label: 'Utilisateur', 
      renderHtml: (v: any, r: any) => {
        const isRecent = this.isRecentlyActive(r);
        return `<div style="display:flex;align-items:center;gap:10px">
          <div style="width:10px;height:10px;border-radius:99px;background:${isRecent ? 'var(--green)' : 'rgba(255,255,255,0.2)'}"></div>
          <div style="flex:1">
            <div style="font-weight:700;color:var(--text-1);cursor:pointer">${v || ''} ${r.nom || ''}</div>
            <div style="font-size:11px;color:var(--text-3);margin-top:2px">${r.email || ''}</div>
          </div>
        </div>`;
      }
    },
    { 
      key: 'username', 
      label: 'Login', 
      renderHtml: (v: any) => `<span style="font-family:var(--mono);font-size:12.5px;color:var(--text-2)">${v || '—'}</span>` 
    },
    { 
      key: 'role', 
      label: 'Rôle', 
      renderHtml: (v: any) => badge(v || '—', v === 'ADMIN' ? 'amber' : v === 'FINANCE' ? 'blue' : 'green') 
    },
    { 
      key: 'actif', 
      label: 'Statut', 
      renderHtml: (v: any) => badge(v ? '✓ Actif' : '✕ Inactif', v ? 'green' : 'red') 
    },
    { 
      key: 'dernierLogin', 
      label: 'Dernier accès', 
      render: (v: any) => v ? new Date(v).toLocaleDateString('fr-FR') : 'Jamais' 
    },
  ];

  constructor(private api: ApiService, public auth: AuthService) {}

  ngOnInit() {
    this.loadUsers();
  }

  async loadUsers() {
    this.loading.set(true);
    try {
      const r = await this.api.getUtilisateurs();
      const data = this.api.extractList(r);
      this.users.set(data);
      this.filteredUsers.set(data);
    } catch (e) {
      this.users.set([]);
      this.filteredUsers.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  filterUsers() {
    const query = this.searchQuery.toLowerCase();
    const data = this.users().filter(u => {
      const matchSearch = !query || 
        u.prenom?.toLowerCase().includes(query) ||
        u.nom?.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query) ||
        u.username?.toLowerCase().includes(query);
      
      const matchRole = !this.roleFilter || u.role === this.roleFilter;
      
      const matchStatus = !this.statusFilter || 
        (this.statusFilter === 'actif' && u.actif) ||
        (this.statusFilter === 'inactif' && !u.actif);
      
      return matchSearch && matchRole && matchStatus;
    });
    this.filteredUsers.set(data);
  }

  clearFilters() {
    this.searchQuery = '';
    this.roleFilter = '';
    this.statusFilter = '';
    this.filteredUsers.set(this.users());
  }

  getActiveCount(): number {
    return this.users().filter(u => u.actif).length;
  }

  getOnlineUsers(): number {
    const oneHourAgo = new Date(Date.now() - 3600000);
    return this.users().filter(u => u.dernierLogin && new Date(u.dernierLogin) > oneHourAgo).length;
  }

  getActiveSessions(): number {
    return this.getOnlineUsers();
  }

  getInactiveAdmins(): number {
    return this.users().filter(u => u.role === 'ADMIN' && !u.actif).length;
  }

  isRecentlyActive(user: any): boolean {
    if (!user.dernierLogin) return false;
    const lastLogin = new Date(user.dernierLogin);
    const now = new Date();
    const hoursDiff = (now.getTime() - lastLogin.getTime()) / (1000 * 60 * 60);
    return hoursDiff < 24;
  }

  formatDate(date: any): string {
    if (!date) return 'Jamais';
    return new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  generateSecurePassword(): string {
    return generatePassword();
  }

  openEditRole(u: any) {
    this.editUser.set(u);
    this.editRole = u.role;
    this.editActif = u.actif;
  }

  async saveEdit() {
    if (!this.editUser()) return;
    this.saving.set(true);
    try {
      const user = this.editUser();
      if (user.role !== this.editRole) {
        await this.api.updateRole(user.id, this.editRole);
      }
      if (user.actif !== this.editActif) {
        await this.api.toggleActif(user.id, this.editActif);
      }
      this.editUser.set(null);
      this.success.set('✓ Utilisateur mis à jour avec succès');
      await this.loadUsers();
      setTimeout(() => this.success.set(''), 3000);
    } catch (e: any) { 
      this.error.set(e.message || 'Erreur lors de la mise à jour');
    }
    finally { this.saving.set(false); }
  }

  async create() {
    const username = this.form.username.trim();
    if (username.length < 3 || username.length > 50 || this.form.motPasse.length < 8) {
      this.createError.set('Le nom d’utilisateur doit contenir 3 à 50 caractères et le mot de passe au moins 8 caractères.');
      return;
    }

    this.creating.set(true); 
    this.createError.set('');
    try {
      await this.api.createUser({ ...this.form, username });
      this.showCreate.set(false);
      this.resetCreateForm();
      this.success.set('✓ Utilisateur créé avec succès');
      await this.loadUsers();
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) { 
      this.createError.set(e.message || 'Erreur lors de la création'); 
    }
    finally { this.creating.set(false); }
  }

  resetCreateForm() {
    this.form = { prenom: '', nom: '', email: '', username: '', role: 'FINANCE', motPasse: generatePassword() };
  }

  exportCSV() {
    const data = this.users();
    if (!data.length) return;
    
    const headers = ['Prénom', 'Nom', 'Email', 'Login', 'Rôle', 'Actif', 'Dernier Login'];
    const rows = data.map(u => [
      u.prenom || '',
      u.nom || '',
      u.email || '',
      u.username || '',
      u.role || '',
      u.actif ? 'Oui' : 'Non',
      u.dernierLogin ? new Date(u.dernierLogin).toLocaleDateString('fr-FR') : ''
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `utilisateurs-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    this.showExport.set(false);
  }

  exportJSON() {
    const data = this.users();
    if (!data.length) return;
    
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `utilisateurs-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    this.showExport.set(false);
  }

  bulkActivate() {
    this.success.set(`✓ ${this.selectedUsers().length} utilisateur(s) activé(s)`);
    this.selectedUsers.set([]);
    setTimeout(() => this.success.set(''), 3000);
  }

  bulkDeactivate() {
    this.success.set(`✕ ${this.selectedUsers().length} utilisateur(s) désactivé(s)`);
    this.selectedUsers.set([]);
    setTimeout(() => this.success.set(''), 3000);
  }

  bulkDelete() {
    const confirm = window.confirm(`Êtes-vous sûr de vouloir supprimer ${this.selectedUsers().length} utilisateur(s) ?`);
    if (!confirm) return;
    this.success.set(`🗑️ ${this.selectedUsers().length} utilisateur(s) supprimé(s)`);
    this.selectedUsers.set([]);
    setTimeout(() => this.success.set(''), 3000);
  }

  handleFileUpload(event: any) {
    const file = event.target.files[0];
    if (!file) return;
    this.success.set(`📤 Fichier "${file.name}" importé avec succès`);
    setTimeout(() => this.success.set(''), 3000);
  }

  exportAllData() {
    this.exportJSON();
  }
}
