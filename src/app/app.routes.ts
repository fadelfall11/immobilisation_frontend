import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) },
  {
    path: '',
    loadComponent: () => import('./shared/components/layout/layout.component').then(m => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'immobilisations', loadComponent: () => import('./pages/immobilisations/immobilisations.component').then(m => m.ImmobilisationsComponent) },
      { path: 'localisations', loadComponent: () => import('./pages/localisations/localisations.component').then(m => m.LocalisationsComponent) },
      { path: 'mouvements', loadComponent: () => import('./pages/mouvements/mouvements.component').then(m => m.MouvementsComponent) },
      { path: 'amortissements', loadComponent: () => import('./pages/amortissements/amortissements.component').then(m => m.AmortissementsComponent) },
      { path: 'plan', loadComponent: () => import('./pages/plan-amortissement/plan-amortissement.component').then(m => m.PlanAmortissementComponent) },
      { path: 'cessions', loadComponent: () => import('./pages/cessions/cessions.component').then(m => m.CessionsComponent) },
      { path: 'reevaluations', loadComponent: () => import('./pages/reevaluations/reevaluations.component').then(m => m.ReevaluationsComponent) },
      { path: 'maintenances', loadComponent: () => import('./pages/maintenances/maintenances.component').then(m => m.MaintenancesComponent) },
      { path: 'inventaire', loadComponent: () => import('./pages/inventaire/inventaire.component').then(m => m.InventaireComponent) },
      { path: 'fournisseurs', loadComponent: () => import('./pages/fournisseurs/fournisseurs.component').then(m => m.FournisseursComponent) },
      { path: 'referentiels', loadComponent: () => import('./pages/referentiels/referentiels.component').then(m => m.ReferentielsComponent) },
      { path: 'rapports', loadComponent: () => import('./pages/rapports/rapports.component').then(m => m.RapportsComponent) },
      { path: 'administration', canActivate: [adminGuard], loadComponent: () => import('./pages/administration/administration.component').then(m => m.AdministrationComponent) },
      { path: 'profil', loadComponent: () => import('./pages/profile/profile.component').then(m => m.ProfileComponent) },
    ]
  },
  { path: '**', redirectTo: '' }
];
