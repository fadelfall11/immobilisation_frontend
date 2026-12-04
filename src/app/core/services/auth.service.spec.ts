import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { User } from '../models/models';

function createToken(expirationSeconds: number): string {
  const payload = btoa(JSON.stringify({ exp: expirationSeconds }))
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

describe('AuthService session expiration', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigateByUrl: vi.fn().mockResolvedValue(true) } },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('clears a persisted session whose JWT has expired', () => {
    const token = createToken(Math.floor(Date.now() / 1000) - 1);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(createUser(token)));

    const auth = TestBed.inject(AuthService);

    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('logs out when the JWT expires while the application is open', () => {
    vi.useFakeTimers();
    const token = createToken(Math.floor(Date.now() / 1000) + 5);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(createUser(token)));

    const auth = TestBed.inject(AuthService);
    expect(auth.isLoggedIn()).toBe(true);

    vi.advanceTimersByTime(6_000);

    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
  });
});
