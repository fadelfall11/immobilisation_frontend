import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BtnComponent, AlertComponent } from '../../shared/components/ui/ui.components';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, BtnComponent, AlertComponent],
  styleUrls: ['./login.component.css'],
  template: `
    <div class="login-wrap">
      <div class="login-ambient"></div>

      <!-- Right form panel (centered in simple mode) -->
      <div class="login-form-panel">
        <div class="login-inner">
          <div class="login-logo-wrap">
            <div class="login-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="28" height="28">
                <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4M4 7v10l8 4"/>
              </svg>
            </div>
          </div>

          <div class="login-card">
            <div class="login-card-header">
              <h1 class="login-title">Connexion</h1>
              <p class="login-sub">Accédez à votre espace sécurisé ImmobManager.</p>
            </div>

            <div class="login-fields">
              <ui-alert *ngIf="error()" type="error">{{ error() }}</ui-alert>

              <div class="pro-field">
                <label class="pro-label">Adresse email</label>
                <div class="input-with-icon">
                  <div class="input-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                  </div>
                  <input class="pro-input has-icon" type="email" name="email" autocomplete="username" maxlength="100"
                    required placeholder="nom@exemple.com" [(ngModel)]="form.email" />
                </div>
              </div>

              <div class="pro-field">
                <label class="pro-label">Mot de passe</label>
                <div class="input-with-icon">
                  <div class="input-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                  </div>
                  <input class="pro-input has-icon" type="password" name="motPasse" autocomplete="current-password"
                    required placeholder="••••••••" [(ngModel)]="form.motPasse" (keydown.enter)="submit()" />
                </div>
              </div>

              <ui-btn (click)="submit()" [loading]="loading()" [disabled]="loading() || isFormInvalid()" [extraStyle]="{ width: '100%', height: '48px', marginTop: '8px', fontSize: '15px' }">
                Se connecter
              </ui-btn>
            </div>
          </div>

          <p class="login-footer">ImmobManager © {{ year }} — Sécurité maximale activée</p>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  form = { email: '', motPasse: '' };
  loading = signal(false);
  error = signal('');
  year = new Date().getFullYear();

  isFormInvalid(): boolean {
    const email = this.form.email.trim();
    return !email
      || email.length > 100
      || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)
      || !this.form.motPasse;
  }

  constructor(
    private auth: AuthService,
    private router: Router,
  ) {}

  async submit() {
    if (this.isFormInvalid()) {
      this.error.set("Saisissez une adresse e-mail valide et votre mot de passe.");
      return;
    }
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.login(this.form.email.trim(), this.form.motPasse);
      this.loading.set(false);
      await this.router.navigate(['/']);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Identifiants invalides ou serveur injoignable.';
      this.error.set(msg);
      this.loading.set(false);
    }
  }
}
