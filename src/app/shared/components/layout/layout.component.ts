import { Component, signal, computed, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';

interface NavItem { id: string; label: string; icon: string; adminOnly?: boolean; }
interface NavSection { label: string; items: NavItem[]; }

const NAV: NavSection[] = [
  { label: 'Principal', items: [
    { id: 'dashboard',       label: "Vue d'ensemble",    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { id: 'immobilisations', label: 'Parc Immobilisé',   icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
    { id: 'localisations',   label: 'Localisations',     icon: 'M12 21s-6.716-4.314-9.193-7.273A8.962 8.962 0 013 8a9 9 0 1118 0 8.962 8.962 0 01.193 5.727C18.716 16.686 12 21 12 21zm0-8a5 5 0 100-10 5 5 0 000 10z' },
    { id: 'mouvements',      label: 'Mouvements',        icon: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4' },
  ]},
  { label: 'Finance & Valeur', items: [
    { id: 'amortissements',  label: 'Amortissements',    icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
    { id: 'plan',            label: 'Plan Amort.',       icon: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { id: 'cessions',        label: 'Cessions & Sorties', icon: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1' },
    { id: 'reevaluations',   label: 'Réévaluations',     icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  ]},
  { label: 'Gestion Terrain', items: [
    { id: 'maintenances',    label: 'Maintenances',      icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
    { id: 'inventaire',      label: 'Inventaire Physique', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
  ]},
  { label: 'Paramètres', items: [
    { id: 'fournisseurs',    label: 'Fournisseurs',      icon: 'M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z' },
    { id: 'referentiels',    label: 'Référentiels',      icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
    { id: 'rapports',        label: 'Rapports & Exports', icon: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { id: 'administration',  label: 'Administration',    icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z', adminOnly: true },
  ]},
];

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.css'],
})
export class LayoutComponent implements OnDestroy {
  slim = signal(false);
  sidebarOpen = signal(false);
  profileOpen = signal(false);
  profileMenuAnchor = signal<'topbar' | 'sidebar'>('topbar');
  isMobile = signal(false);
  currentRoute = signal('dashboard');
  private clockId?: number;
  private now = signal(new Date());

  readonly nav = NAV;

  today = computed(() => this.now().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase());
  time = computed(() => this.now().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));

  constructor(
    public auth: AuthService,
    private router: Router,
    public theme: ThemeService,
  ) {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      const seg = e.urlAfterRedirects.split('/').pop() || 'dashboard';
      this.currentRoute.set(seg);
      this.profileOpen.set(false);
      if (this.isMobile()) this.sidebarOpen.set(false);
    });

    const seg = this.router.url.split('/').pop() || 'dashboard';
    this.currentRoute.set(seg);

    this.updateViewport();
    this.clockId = window.setInterval(() => this.now.set(new Date()), 30_000);
  }

  userInitial = computed(() => (this.auth.user()?.prenom?.[0] || '?').toUpperCase());

  visibleSections = computed(() => {
    const isAdmin = this.auth.isAdmin();
    return NAV.map(sec => ({
      ...sec,
      items: sec.items.filter(i => !i.adminOnly || isAdmin)
    })).filter(sec => sec.items.length > 0);
  });

  isActive(id: string) { return this.currentRoute() === id; }

  currentLabel = computed(() => {
    if (this.currentRoute() === 'profil') return 'Mon profil';
    const all = NAV.flatMap(s => s.items);
    return all.find(i => i.id === this.currentRoute())?.label || "Vue d'ensemble";
  });

  navigate(id: string) {
    this.router.navigate([id === 'dashboard' ? '/' : `/${id}`]);
  }

  toggleProfileMenu(anchor: 'topbar' | 'sidebar') {
    if (this.profileOpen() && this.profileMenuAnchor() === anchor) {
      this.profileOpen.set(false);
      return;
    }

    this.profileMenuAnchor.set(anchor);
    this.profileOpen.set(true);
  }

  openProfile() {
    this.profileOpen.set(false);
    void this.router.navigate(['/profil']);
  }

  @HostListener('document:keydown.escape')
  closeProfileMenu() {
    this.profileOpen.set(false);
  }

  @HostListener('window:resize')
  onResize() {
    this.updateViewport();
  }

  private updateViewport() {
    const mobile = window.innerWidth < 1024;
    this.isMobile.set(mobile);
    if (!mobile) this.sidebarOpen.set(false);
    if (mobile) this.slim.set(false);
  }

  ngOnDestroy() {
    if (this.clockId) window.clearInterval(this.clockId);
  }
}
