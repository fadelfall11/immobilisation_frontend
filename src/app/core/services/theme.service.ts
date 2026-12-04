import { Injectable, signal } from '@angular/core';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'immob.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>('light');

  init() {
    const stored = localStorage.getItem(STORAGE_KEY) as Theme | null;
    // Clair par défaut pour respecter la charte jade et blanc.
    const next = stored ?? 'light';
    this.setTheme(next, false);
  }

  toggle() {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  setTheme(theme: Theme, persist = true) {
    this.theme.set(theme);
    // Le thème clair est appliqué par la classe `light`
    document.documentElement.classList.toggle('light', theme === 'light');
    if (persist) localStorage.setItem(STORAGE_KEY, theme);
  }
}
