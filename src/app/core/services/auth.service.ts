import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { User, UserProfile } from '../models/models';
import { environment } from '../../../environments/environment';

const MAX_TIMEOUT_MS = 2_147_483_647;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _user = signal<User | null>(null);
  private expirationTimer: ReturnType<typeof setTimeout> | null = null;

  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._user());
  readonly isAdmin = computed(() => this._user()?.role === 'ADMIN');

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {
    this.restoreSession();
  }

  async login(email: string, motPasse: string): Promise<User> {
    const res = await firstValueFrom(
      this.http.post<{ data: User } | User>(`${environment.apiUrl}/auth/login`, { email, motPasse })
    );
    const u = 'data' in res ? res.data : res;
    const expiresAt = this.getTokenExpiration(u.token);
    if (expiresAt === null || expiresAt <= Date.now()) {
      this.clearSession();
      throw new Error('Le serveur a renvoyé un jeton de session invalide ou expiré.');
    }

    localStorage.setItem('token', u.token);
    localStorage.setItem('user', JSON.stringify(u));
    this._user.set(u);
    this.scheduleExpiration(expiresAt);
    return u;
  }

  logout(): void {
    this.clearSession();
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  updateUserProfile(profile: Pick<UserProfile, 'nom' | 'prenom' | 'email'>): void {
    const currentUser = this._user();
    if (!currentUser) {
      throw new Error('Impossible de mettre à jour un profil sans session active.');
    }

    const updatedUser = { ...currentUser, ...profile };
    this._user.set(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  }

  private restoreSession(): void {
    const token = this.getToken();
    const storedUser = localStorage.getItem('user');

    if (!token && !storedUser) return;
    if (!token || !storedUser) {
      this.clearSession();
      return;
    }

    const expiresAt = this.getTokenExpiration(token);
    if (expiresAt === null || expiresAt <= Date.now()) {
      this.clearSession();
      return;
    }

    try {
      const user: unknown = JSON.parse(storedUser);
      if (typeof user !== 'object' || user === null) {
        this.clearSession();
        return;
      }
      this._user.set(user as User);
      this.scheduleExpiration(expiresAt);
    } catch {
      this.clearSession();
    }
  }

  private clearSession(): void {
    if (this.expirationTimer !== null) clearTimeout(this.expirationTimer);
    this.expirationTimer = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this._user.set(null);
  }

  private scheduleExpiration(expiresAt: number): void {
    if (this.expirationTimer !== null) clearTimeout(this.expirationTimer);

    const remaining = expiresAt - Date.now();
    if (remaining <= 0) {
      this.logout();
      return;
    }

    this.expirationTimer = setTimeout(() => {
      if (Date.now() >= expiresAt) {
        this.logout();
      } else {
        this.scheduleExpiration(expiresAt);
      }
    }, Math.min(remaining, MAX_TIMEOUT_MS));
  }

  private getTokenExpiration(token: string): number | null {
    const segments = token.split('.');
    if (segments.length !== 3) return null;

    try {
      const encodedPayload = segments[1].replace(/-/g, '+').replace(/_/g, '/');
      const paddedPayload = encodedPayload.padEnd(Math.ceil(encodedPayload.length / 4) * 4, '=');
      const payloadBytes = Uint8Array.from(atob(paddedPayload), character => character.charCodeAt(0));
      const claims: unknown = JSON.parse(new TextDecoder().decode(payloadBytes));

      if (
        typeof claims !== 'object' ||
        claims === null ||
        !('exp' in claims) ||
        typeof claims.exp !== 'number' ||
        !Number.isFinite(claims.exp)
      ) {
        return null;
      }

      return claims.exp * 1000;
    } catch {
      return null;
    }
  }
}
