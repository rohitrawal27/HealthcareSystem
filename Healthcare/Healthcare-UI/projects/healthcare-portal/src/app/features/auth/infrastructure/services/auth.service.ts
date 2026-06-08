import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { AuthResponse } from '../../domain/models/auth.model';
import { AuthStore } from '../store/auth.store';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private store = inject(AuthStore);
  private readonly apiUrl = 'https://localhost:5001/api/auth';

  register(model: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, model);
  }

  login(model: any): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, model).pipe(
      tap(res => {
        if (!res.requiresMfa && res.token && res.refreshToken && res.user) {
          this.store.saveTokens(res.token, res.refreshToken, res.user);
        }
      })
    );
  }

  mfaLogin(tempToken: string, code: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/mfa/login`, { tempToken, code }).pipe(
      tap(res => {
        if (res.token && res.refreshToken && res.user) {
          this.store.saveTokens(res.token, res.refreshToken, res.user);
        }
      })
    );
  }

  enableMfa(): Observable<any> {
    return this.http.post(`${this.apiUrl}/mfa/enable`, {});
  }

  verifyMfa(code: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/mfa/verify`, { code });
  }

  refreshTokens(): Observable<any> {
    const token = this.store.accessToken();
    const refresh = this.store.refreshToken();
    if (!token || !refresh) {
      this.store.logout();
      return throwError(() => new Error('No tokens available'));
    }

    return this.http.post<any>(`${this.apiUrl}/refresh`, { accessToken: token, refreshToken: refresh }).pipe(
      tap(res => {
        if (res.token && res.refreshToken) {
          this.store.updateAccessToken(res.token, res.refreshToken);
        }
      }),
      catchError(err => {
        this.store.logout();
        return throwError(() => err);
      })
    );
  }

  logout(): void {
    this.store.logout();
  }
}
