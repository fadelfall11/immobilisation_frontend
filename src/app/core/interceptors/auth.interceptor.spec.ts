import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { User } from '../models/models';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

function createToken(): string {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 60 }))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `header.${payload}.signature`;
}

function createUser(token: string): User {
  return {
    id: 1,
    username: 'test',
    email: 'test@example.com',
    nom: 'Test',
    prenom: 'Utilisateur',
    role: 'ADMIN',
    actif: true,
    token,
  };
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    const token = createToken();
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(createUser(token)));

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigateByUrl: vi.fn().mockResolvedValue(true) } },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('clears the session after a protected API request returns 401', () => {
    const auth = TestBed.inject(AuthService);
    http.get('/api/protected').subscribe({ error: () => undefined });

    httpTesting.expectOne('/api/protected').flush({}, {
      status: 401,
      statusText: 'Unauthorized',
    });

    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('keeps the session during a temporary network failure', () => {
    const auth = TestBed.inject(AuthService);
    http.get('/api/protected').subscribe({ error: () => undefined });

    httpTesting.expectOne('/api/protected').error(new ProgressEvent('error'));

    expect(auth.isLoggedIn()).toBe(true);
    expect(localStorage.getItem('token')).not.toBeNull();
  });
});
