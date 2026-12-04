import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ProfileUpdateRequest, UserProfile } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private handleError = (error: HttpErrorResponse) => {
    let errorMessage = 'Une erreur inconnue est survenue.';
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Erreur réseau: ${error.error.message}`;
    } else {
      let parsedError = error.error;
      
      if (parsedError instanceof Blob) {
        errorMessage = 'Erreur lors du traitement du fichier.';
      } else if (typeof parsedError === 'string') {
        try {
          parsedError = JSON.parse(parsedError);
        } catch(e) {}
      }

      if (parsedError && typeof parsedError === 'object') {
        if (parsedError.errors && Array.isArray(parsedError.errors) && parsedError.errors.length > 0) {
          const messages = parsedError.errors.map((e: any) => e.message || e.field);
          errorMessage = `${messages.join(' | ')}`;
        } else if (parsedError.message) {
          errorMessage = parsedError.message;
        } else if (parsedError.error) {
          errorMessage = parsedError.error;
        } else {
          errorMessage = `Erreur serveur: ${error.status}`;
        }
      } else {
        errorMessage = error.message || `Le serveur a renvoyé le code ${error.status}: ${error.statusText}`;
      }
    }
    return throwError(() => new Error(errorMessage));
  };

  private get<T>(path: string) {
    return firstValueFrom(this.http.get<T>(`${this.base}${path}`).pipe(catchError(this.handleError)));
  }
  private post<T>(path: string, body: any) {
    return firstValueFrom(this.http.post<T>(`${this.base}${path}`, body).pipe(catchError(this.handleError)));
  }
  private put<T>(path: string, body?: any) {
    return firstValueFrom(this.http.put<T>(`${this.base}${path}`, body ?? {}).pipe(catchError(this.handleError)));
  }
  private delete<T>(path: string) {
    return firstValueFrom(this.http.delete<T>(`${this.base}${path}`).pipe(catchError(this.handleError)));
  }
  private getBlob(path: string) {
    const token = localStorage.getItem('token');
    const headers = token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : undefined;
    return firstValueFrom(this.http.get(`${this.base}${path}`, { responseType: 'blob', headers }).pipe(catchError(this.handleError)));
  }

  private withQuery(path: string, params?: Record<string, string | number | boolean | null | undefined>) {
    const qs = new URLSearchParams();
    Object.entries(params ?? {}).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '') return;
      qs.append(key, String(value));
    });
    const query = qs.toString();
    return query ? `${path}?${query}` : path;
  }

  // Auth
  login = (data: any) => this.post<any>('/auth/login', data);

  // Immobilisations
  getImmobilisations = () => this.get<any>('/immobilisations');
  getImmobilisation = (id: number) => this.get<any>(`/immobilisations/${id}`);
  createImmobilisation = (data: any) => this.post<any>('/immobilisations', data);
  updateImmobilisation = (id: number, data: any) => this.put<any>(`/immobilisations/${id}`, data);
  deleteImmobilisation = (id: number) => this.delete<any>(`/immobilisations/${id}`);
  transfererImmobilisation = (id: number, geo: string) =>
    this.post<any>(this.withQuery(`/immobilisations/${id}/transferer`, { geoDestination: geo }), {});
  scannerImmobilisation = (data: any) => this.post<any>('/immobilisations/scan', data);
  exportImmobilisationsPdf = () => this.getBlob('/immobilisations/export-pdf');

  // Localisations
  getLocalisationsTree = () => this.get<any>('/localisations/tree');
  searchLocalisations = (filters?: { query?: string; locationType?: string; parentId?: number | string }) =>
    this.get<any>(this.withQuery('/localisations/search', filters));
  getLocalisationsDashboard = () => this.get<any>('/localisations/dashboard');
  getLocalisation = (id: number | string) => this.get<any>(`/localisations/${id}`);
  getLocalisationImmobilisations = (
    id: number | string,
    filters?: { etat?: string; search?: string }
  ) => this.get<any>(this.withQuery(`/localisations/${id}/immobilisations`, filters));
  createLocalisation = (data: any) => this.post<any>('/localisations', data);
  updateLocalisation = (id: number | string, data: any) => this.put<any>(`/localisations/${id}`, data);
  deleteLocalisation = (id: number | string) => this.delete<any>(`/localisations/${id}`);

  // Plan Amortissement
  getPlanAmortissement = (immoId: number | string) =>
    this.get<any>(`/immobilisations/${immoId}/plan-amortissement`);
  recalculerPlan = (immoId: number | string) =>
    this.post<any>(`/immobilisations/${immoId}/plan-amortissement/recalculer`, {});
  enregistrerUnitesOeuvre = (immoId: number | string, annee: number, unitesRealisees: number) =>
    this.put<any>(`/immobilisations/${immoId}/plan-amortissement/unites-oeuvre`, {
      annee,
      unitesRealisees,
    });
  exportPlanAmortissementPdf = (immoId: number | string) =>
    this.getBlob(`/immobilisations/${immoId}/plan-amortissement/export-pdf`);

  // Amortissements
  getAmortissements = (immoId: number | string) =>
    this.get<any>(`/amortissements/immobilisations/${immoId}`);
  createAmortissement = (data: any) => this.post<any>('/amortissements', data);

  // Cessions
  getCessions = () => this.get<any>('/cessions');
  getCession = (id: number) => this.get<any>(`/cessions/${id}`);
  createCession = (data: any) => this.post<any>('/cessions', data);

  // Réévaluations
  getReevaluations = () => this.get<any>('/reevaluations');
  getReevaluationsByImmo = (immoId: number) =>
    this.get<any>(`/reevaluations/immobilisation/${immoId}`);
  createReevaluation = (data: any) => this.post<any>('/reevaluations', data);

  // Inventaires
  getSessions = () => this.get<any>('/inventaires/sessions');
  createSession = (data: any) => this.post<any>('/inventaires/sessions', data);
  getLignesSession = (sessionId: number) =>
    this.get<any>(`/inventaires/sessions/${sessionId}/lignes`);
  scannerInventaire = (data: any) => this.post<any>('/inventaires/scan', data);
  cloturerSession = (sessionId: number) =>
    this.post<any>(`/inventaires/sessions/${sessionId}/cloturer`, {});
  exportInventoryReportPdf = (sessionId: number) =>
    this.getBlob(`/inventaires/sessions/${sessionId}/export-pdf`);

  // Maintenances
  getMaintenances = (immoId: number | string) =>
    this.get<any>(`/maintenances/immobilisations/${immoId}`);
  createMaintenance = (data: any) => this.post<any>('/maintenances', data);

  // Mouvements
  getMouvements = () => this.get<any>('/mouvements');
  getMouvementsImmo = (id: number | string) =>
    this.get<any>(`/immobilisations/${id}/mouvements`);

  // Fournisseurs
  getFournisseurs = () => this.get<any>('/fournisseurs');
  getFournisseur = (id: number) => this.get<any>(`/fournisseurs/${id}`);
  createFournisseur = (data: any) => this.post<any>('/fournisseurs', data);
  deleteFournisseur = (id: number) => this.delete<any>(`/fournisseurs/${id}`);

  // Utilisateurs
  getUtilisateurs = () => this.get<any>('/utilisateurs');
  createUser = (data: any) => this.post<any>('/utilisateurs', data);
  updateRole = (id: number, role: string) =>
    this.put<any>(this.withQuery(`/utilisateurs/${id}/role`, { role }));
  toggleActif = (id: number, actif: boolean) =>
    this.put<any>(this.withQuery(`/utilisateurs/${id}/actif`, { actif }));
  getMyProfile = () => this.get<{ data: UserProfile }>('/utilisateurs/me');
  updateMyProfile = (data: ProfileUpdateRequest) =>
    this.put<{ data: UserProfile }>('/utilisateurs/me', data);

  // Référentiels
  getGeoRefs = () => this.get<any>('/referentiels/geo');
  createGeoRef = (data: any) => this.post<any>('/referentiels/geo', data);
  deleteGeoRef = (code: string) => this.delete<any>(`/referentiels/geo/${code}`);
  getAnalyticRefs = () => this.get<any>('/referentiels/analytic');
  createAnalyticRef = (data: any) => this.post<any>('/referentiels/analytic', data);
  deleteAnalyticRef = (code: string) => this.delete<any>(`/referentiels/analytic/${code}`);
  getNatureRefs = () => this.get<any>('/referentiels/nature');
  createNatureRef = (data: any) => this.post<any>('/referentiels/nature', data);
  deleteNatureRef = (code: string) => this.delete<any>(`/referentiels/nature/${code}`);

  // Audit Logs
  getAuditLogs = (filters?: { userId?: number; action?: string; tableName?: string; startDate?: string; endDate?: string }) => {
    return this.get<any>(this.withQuery('/audit-logs', filters));
  };
  getAuditLog = (id: number) => this.get<any>(`/audit-logs/${id}`);
  getAuditLogsByUser = (userId: number, filters?: { action?: string; tableName?: string; startDate?: string; endDate?: string }) => {
    return this.get<any>(this.withQuery(`/audit-logs/user/${userId}`, filters));
  };

  // Helper: extract array from response
  extractList(payload: any): any[] {
    const data = payload?.data ?? payload;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    return [];
  }

  extractData<T>(payload: any): T {
    return (payload?.data ?? payload) as T;
  }
}
