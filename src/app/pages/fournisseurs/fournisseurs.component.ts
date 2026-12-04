import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { DataTableComponent, ModalComponent, BtnComponent, AlertComponent } from '../../shared/components/ui/ui.components';

@Component({
  selector: 'app-fournisseurs',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent, BtnComponent, AlertComponent],
  template: `
    <div class="page-shell page-in">
      <div class="page-header">
        <div class="page-title-group">
          <div class="page-eyebrow"><span class="page-eyebrow-dot"></span>Écosystème partenaires</div>
          <h1 class="page-title">Fournisseurs</h1>
          <p class="page-subtitle">Gestion des prestataires et contacts de référence.</p>
        </div>

        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <div class="relative min-w-[240px]">
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 text-text-4" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>
            <input placeholder="Rechercher..." [(ngModel)]="search" class="pro-input pl-9 h-9 text-text-1" />
          </div>
          <ui-btn (click)="showCreate.set(true)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="14" height="14"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
            Ajouter
          </ui-btn>
        </div>
      </div>

      <ui-alert *ngIf="success()" type="success">{{success()}}</ui-alert>
      <div *ngIf="success()" style="margin-bottom:24px"></div>

      <div class="section-card">
        <div style="padding:16px">
          <ui-data-table
            [toolbar]="false"
            [columns]="columns"
            [data]="filtered()"
            [loading]="loading()"
            [pageSizeOptions]="[10, 25, 50]"
            emptyIcon="🏢"
            emptyTitle="Aucun fournisseur"
            emptyDesc="La liste de vos partenaires s'affichera ici."
          ></ui-data-table>
        </div>
      </div>

      <ui-modal [open]="showCreate()" (close)="showCreate.set(false);createError.set('')" title="Nouveau fournisseur" [width]="500">
        <div style="display:flex;flex-direction:column;gap:24px">
          <ui-alert *ngIf="createError()" type="error">{{createError()}}</ui-alert>

          <div class="pro-field">
            <label class="pro-label">Nom du fournisseur *</label>
            <input placeholder="Raison sociale…" [(ngModel)]="form.nom" class="pro-input"/>
          </div>

          <div class="pro-grid-2">
            <div class="pro-field">
              <label class="pro-label">Email</label>
              <input type="email" placeholder="contact@fournisseur.com" [(ngModel)]="form.email" class="pro-input"/>
            </div>
            <div class="pro-field">
              <label class="pro-label">Téléphone</label>
              <input placeholder="+221 77 000 00 00" [(ngModel)]="form.telephone" class="pro-input"/>
            </div>
          </div>

          <div class="pro-field">
            <label class="pro-label">Adresse</label>
            <input placeholder="Adresse complète…" [(ngModel)]="form.adresse" class="pro-input"/>
          </div>

          <div class="pro-field">
            <label class="pro-label">Personne de contact</label>
            <input placeholder="Nom du contact principal…" [(ngModel)]="form.contactName" class="pro-input"/>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px">
            <ui-btn variant="ghost" (click)="showCreate.set(false);createError.set('')">Annuler</ui-btn>
            <ui-btn (click)="create()" [loading]="creating()" [disabled]="creating()||!form.nom">Créer</ui-btn>
          </div>
        </div>
      </ui-modal>
    </div>
  `
})
export class FournisseursComponent implements OnInit {
  data = signal<any[]>([]);
  loading = signal(true);
  showCreate = signal(false);
  creating = signal(false);
  createError = signal('');
  success = signal('');
  search = '';
  form = { nom: '', email: '', telephone: '', adresse: '', contactName: '' };

  filtered = () => this.data().filter(f =>
    !this.search || [f.nom, f.email, f.telephone, f.contactName]
      .some((v: any) => v?.toLowerCase().includes(this.search.toLowerCase()))
  );

  columns = [
    { key: 'nom', label: 'Nom', sortable: true, renderHtml: (v: any) => `<span style="font-weight:600;color:var(--text-1)">${v || '—'}</span>` },
    { key: 'contactName', label: 'Contact', sortable: true, render: (v: any) => v || '—' },
    { key: 'email', label: 'Email', sortable: true, renderHtml: (v: any) => v ? `<span style="color:var(--blue);font-family:var(--mono);font-size:12px">${v}</span>` : '—' },
    { key: 'telephone', label: 'Téléphone', sortable: true, render: (v: any) => v || '—' },
    { key: 'adresse', label: 'Adresse', render: (v: any) => v ? (v.length > 40 ? v.substring(0, 40) + '…' : v) : '—' },
    { key: 'createdAt', label: 'Créé le', sortable: true, render: (v: any) => v ? new Date(v).toLocaleDateString('fr-FR') : '—' },
  ];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getFournisseurs().then(r => this.data.set(this.api.extractList(r))).catch(() => this.data.set([])).finally(() => this.loading.set(false));
  }

  async create() {
    this.creating.set(true); this.createError.set('');
    try {
      await this.api.createFournisseur(this.form);
      this.showCreate.set(false);
      this.form = { nom: '', email: '', telephone: '', adresse: '', contactName: '' };
      this.success.set('Fournisseur créé avec succès');
      const r = await this.api.getFournisseurs();
      this.data.set(this.api.extractList(r));
      setTimeout(() => this.success.set(''), 4000);
    } catch (e: any) { this.createError.set(e.message || 'Erreur'); }
    finally { this.creating.set(false); }
  }
}
