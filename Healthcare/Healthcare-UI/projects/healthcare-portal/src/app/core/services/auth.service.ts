import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService as CleanAuthService } from '../../features/auth/infrastructure/services/auth.service';
import { AuthStore } from '../../features/auth/infrastructure/store/auth.store';
import { User, AuthResponse } from '../../features/auth/domain/models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private cleanAuthService = inject(CleanAuthService);
  private store = inject(AuthStore);

  // Expose store signals to retain compatibility with guards, components, and interceptors
  currentUser = this.store.currentUser;
  accessToken = this.store.accessToken;
  refreshToken = this.store.refreshToken;
  
  isAuthenticated = this.store.isAuthenticated;
  userRole = this.store.userRole;

  register(model: any): Observable<any> {
    return this.cleanAuthService.register(model);
  }

  login(model: any): Observable<AuthResponse> {
    return this.cleanAuthService.login(model);
  }

  mfaLogin(tempToken: string, code: string): Observable<AuthResponse> {
    return this.cleanAuthService.mfaLogin(tempToken, code);
  }

  enableMfa(): Observable<any> {
    return this.cleanAuthService.enableMfa();
  }

  verifyMfa(code: string): Observable<any> {
    return this.cleanAuthService.verifyMfa(code);
  }

  refreshTokens(): Observable<any> {
    return this.cleanAuthService.refreshTokens();
  }

  logout(): void {
    this.cleanAuthService.logout();
  }
}
