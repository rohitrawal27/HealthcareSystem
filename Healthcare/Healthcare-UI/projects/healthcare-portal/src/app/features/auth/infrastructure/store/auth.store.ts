import { Injectable, signal, computed } from '@angular/core';
import { User } from '../../domain/models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthStore {
  // State signals
  currentUser = signal<User | null>(this.getUserFromStorage());
  accessToken = signal<string | null>(localStorage.getItem('access_token'));
  refreshToken = signal<string | null>(localStorage.getItem('refresh_token'));

  isAuthenticated = computed(() => !!this.accessToken());
  userRole = computed(() => this.currentUser()?.userType || null);

  saveTokens(token: string, refresh: string, user: User): void {
    localStorage.setItem('access_token', token);
    localStorage.setItem('refresh_token', refresh);
    localStorage.setItem('user', JSON.stringify(user));
    this.accessToken.set(token);
    this.refreshToken.set(refresh);
    this.currentUser.set(user);
  }

  updateAccessToken(token: string, refresh: string): void {
    localStorage.setItem('access_token', token);
    localStorage.setItem('refresh_token', refresh);
    this.accessToken.set(token);
    this.refreshToken.set(refresh);
  }

  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    this.accessToken.set(null);
    this.refreshToken.set(null);
    this.currentUser.set(null);
  }

  private getUserFromStorage(): User | null {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;
    try {
      return JSON.parse(userStr) as User;
    } catch {
      return null;
    }
  }
}
