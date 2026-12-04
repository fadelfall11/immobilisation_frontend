import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ProfileUpdateRequest, UserProfile } from '../../core/models/models';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css'],
})
export class ProfileComponent implements OnInit {
  profile = signal<UserProfile | null>(null);
  loading = signal(true);
  savingDetails = signal(false);
  changingPassword = signal(false);
  detailsError = signal('');
  detailsSuccess = signal('');
  passwordError = signal('');
  passwordSuccess = signal('');

  detailsForm = { prenom: '', nom: '' };
  passwordForm = { current: '', next: '', confirmation: '' };

  readonly initials = computed(() => {
    const user = this.profile();
    const value = `${user?.prenom?.trim().charAt(0) ?? ''}${user?.nom?.trim().charAt(0) ?? ''}`;
    return value.toLocaleUpperCase('fr-FR') || 'U';
  });

  constructor(
    private api: ApiService,
    private auth: AuthService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadProfile();
  }

  async loadProfile(): Promise<void> {
    this.loading.set(true);
    this.detailsError.set('');

    try {
      const response = await this.api.getMyProfile();
      const profile = this.api.extractData<UserProfile>(response);
      if (!profile || typeof profile !== 'object') {
        throw new Error('Le serveur n’a pas renvoyé les informations du profil.');
      }

      this.profile.set(profile);
      this.detailsForm = { prenom: profile.prenom ?? '', nom: profile.nom ?? '' };
      this.auth.updateUserProfile({
        prenom: profile.prenom,
        nom: profile.nom,
        email: profile.email,
      });
    } catch (error: unknown) {
      this.detailsError.set(this.errorMessage(error, 'Impossible de charger votre profil.'));
    } finally {
      this.loading.set(false);
    }
  }

  async saveDetails(): Promise<void> {
    const nom = this.detailsForm.nom.trim();
    const prenom = this.detailsForm.prenom.trim();
    if (!nom || !prenom) {
      this.detailsError.set('Le nom et le prénom sont obligatoires.');
      this.detailsSuccess.set('');
      return;
    }

    this.savingDetails.set(true);
    this.detailsError.set('');
    this.detailsSuccess.set('');

    try {
      const updated = await this.persistProfile({ nom, prenom });
      this.detailsForm = { nom: updated.nom, prenom: updated.prenom };
      this.detailsSuccess.set('Vos informations ont été mises à jour.');
    } catch (error: unknown) {
      this.detailsError.set(this.errorMessage(error, 'La mise à jour a échoué.'));
    } finally {
      this.savingDetails.set(false);
    }
  }

  async changePassword(): Promise<void> {
    const { current, next, confirmation } = this.passwordForm;
    if (!current || !next || !confirmation) {
      this.passwordError.set('Renseignez les trois champs du mot de passe.');
      this.passwordSuccess.set('');
      return;
    }
    if (next.length < 8) {
      this.passwordError.set('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      this.passwordSuccess.set('');
      return;
    }
    if (next !== confirmation) {
      this.passwordError.set('La confirmation ne correspond pas au nouveau mot de passe.');
      this.passwordSuccess.set('');
      return;
    }
    if (next === current) {
      this.passwordError.set('Choisissez un nouveau mot de passe différent de l’actuel.');
      this.passwordSuccess.set('');
      return;
    }

    const profile = this.profile();
    if (!profile) {
      this.passwordError.set('Les informations du profil ne sont pas disponibles.');
      this.passwordSuccess.set('');
      return;
    }

    this.changingPassword.set(true);
    this.passwordError.set('');
    this.passwordSuccess.set('');

    const request: ProfileUpdateRequest = {
      nom: profile.nom,
      prenom: profile.prenom,
      motPasseActuel: current,
      nouveauMotPasse: next,
    };

    try {
      await this.persistProfile(request);
      this.passwordForm = { current: '', next: '', confirmation: '' };
      this.passwordSuccess.set('Votre mot de passe a été modifié.');
    } catch (error: unknown) {
      this.passwordError.set(this.errorMessage(error, 'Le changement de mot de passe a échoué.'));
    } finally {
      this.changingPassword.set(false);
    }
  }

  roleLabel(role: UserProfile['role']): string {
    switch (role) {
      case 'ADMIN': return 'Administrateur';
      case 'FINANCE': return 'Finance';
      case 'INVENTAIRE': return 'Inventaire';
    }
  }

  formatDate(value?: string): string {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  private async persistProfile(request: ProfileUpdateRequest): Promise<UserProfile> {
    const response = await this.api.updateMyProfile(request);
    const updated = this.api.extractData<UserProfile>(response);
    if (!updated || typeof updated !== 'object') {
      throw new Error('Le serveur n’a pas confirmé la mise à jour du profil.');
    }

    this.profile.set(updated);
    this.auth.updateUserProfile({
      nom: updated.nom,
      prenom: updated.prenom,
      email: updated.email,
    });
    return updated;
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
  }
}
