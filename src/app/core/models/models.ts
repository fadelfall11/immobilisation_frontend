export interface User {
  id: number;
  username: string;
  email: string;
  nom: string;
  prenom: string;
  role: 'ADMIN' | 'FINANCE' | 'INVENTAIRE';
  actif: boolean;
  dernierLogin?: string;
  token: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  nom: string;
  prenom: string;
  role: 'ADMIN' | 'FINANCE' | 'INVENTAIRE';
  actif: boolean;
  dernierLogin?: string;
  createdAt?: string;
}

export interface ProfileUpdateRequest {
  nom: string;
  prenom: string;
  motPasseActuel?: string;
  nouveauMotPasse?: string;
}

export interface Immobilisation {
  id: number;
  codeFull: string;
  barcodeValue?: string;
  libelle: string;
  description?: string;
  geoCode: string;
  analyticCode: string;
  natureCode: string;
  natureLibelle?: string;
  analyticLibelle?: string;
  currentGeoCode?: string;
  locationId?: number;
  valeur?: number;
  tauxAmortissement?: number;
  methodeAmortissement?: string;
  totalUnitesOeuvre?: number;
  dateAcquisition?: string;
  etat?: string;
  fournisseurId?: number;
  fournisseurNom?: string;
  createdAt?: string;
}

export interface Mouvement {
  id: number;
  typeMouvement: string;
  origineGeo: string;
  destinationGeo: string;
  dateMouvement?: string;
  immobilisationCodeFull?: string;
  commentaire?: string;
}

export interface Amortissement {
  id?: number;
  periode?: string;
  dateCalcul?: string;
  montantAmorti?: number;
  valeurNette?: number;
}

export interface PlanAmortissement {
  annee: number;
  dotation: number;
  amortCumule: number;
  vnc: number;
  methode?: string;
  unitesOeuvre?: number;
}

export interface Cession {
  id: number;
  immobilisationId?: number;
  immobilisationCode?: string;
  immobilisationLibelle?: string;
  typeSortie: string;
  dateCession?: string;
  prixCession?: number;
  vncCession?: number;
  gainPerte?: number;
  motif?: string;
  documentRef?: string;
}

export interface Reevaluation {
  id: number;
  immobilisationId?: number;
  immobilisationCode?: string;
  immobilisationLibelle?: string;
  normeAppliquee?: string;
  dateReevaluation?: string;
  ancienneValeur?: number;
  nouvelleValeur?: number;
  ecartReevaluation?: number;
  commentaire?: string;
}

export interface Maintenance {
  id?: number;
  immobilisationId?: number;
  typeMaintenance?: string;
  dateIntervention?: string;
  prestataire?: string;
  cout?: number;
  commentaire?: string;
}

export interface InventaireSession {
  id: number;
  libelle: string;
  dateDebut?: string;
  statut: string;
  tauxInventaire?: number;
  actifsScannes?: number;
  totalActifs?: number;
}

export interface InventaireLigne {
  id: number;
  immobilisationLibelle?: string;
  immobilisationCode?: string;
  currentGeoCode?: string;
  present: boolean;
  ecartConstate: boolean;
  remarques?: string;
}

export interface Fournisseur {
  id: number;
  nom: string;
  adresse?: string;
  email?: string;
  telephone?: string;
  contactName?: string;
  createdAt?: string;
}

export interface GeoRef { geoCode: string; libelle: string; createdAt?: string; }
export interface AnalyticRef { analyticCode: string; libelle: string; createdAt?: string; }
export interface NatureRef { natureCode: string; libelle: string; createdAt?: string; }
