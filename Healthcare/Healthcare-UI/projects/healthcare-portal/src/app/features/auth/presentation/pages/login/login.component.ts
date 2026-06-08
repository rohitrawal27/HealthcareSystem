import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../infrastructure/services/auth.service';
import { HlButtonComponent, HlInputComponent, HlCardComponent } from 'healthcare-lib';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, HlButtonComponent, HlInputComponent, HlCardComponent],
  template: `
    <div class="login-container">
      <hl-card [title]="mfaRequired() ? 'Two-Factor Verification' : 'Welcome back!'" [subtitle]="mfaRequired() ? 'Please enter the 6-digit code from your authenticator app.' : 'Login to your secure healthcare portal.'">
        
        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" *ngIf="!mfaRequired()">
          <hl-input
            label="Email Address"
            placeholder="Enter your email"
            type="email"
            prefixIcon="email"
            [control]="getEmailControl()"
            [required]="true"
          ></hl-input>

          <hl-input
            label="Password"
            placeholder="Enter your password"
            type="password"
            prefixIcon="lock"
            [control]="getPasswordControl()"
            [required]="true"
          ></hl-input>

          <div class="form-actions">
            <hl-button type="submit" variant="flat" color="primary" [loading]="loading()" style="width: 100%;">
              Sign In
            </hl-button>
          </div>
        </form>

        <form [formGroup]="mfaForm" (ngSubmit)="onMfaSubmit()" *ngIf="mfaRequired()">
          <hl-input
            label="Verification Code"
            placeholder="6-digit code"
            type="text"
            prefixIcon="security"
            [control]="getMfaControl()"
            [required]="true"
          ></hl-input>

          <div class="form-actions">
            <hl-button type="submit" variant="flat" color="primary" [loading]="loading()" style="width: 100%;">
              Verify & Sign In
            </hl-button>
            <hl-button type="button" variant="basic" (click)="cancelMfa()" style="width: 100%; margin-top: 8px;">
              Cancel
            </hl-button>
          </div>
        </form>

        <div class="register-link" *ngIf="!mfaRequired()">
          Don't have an account? <a routerLink="/register">Register here</a>
        </div>

        <div class="error-message" *ngIf="errorMessage()">
          {{ errorMessage() }}
        </div>
      </hl-card>
    </div>
  `,
  styles: [`
    .login-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
      padding: 16px;
    }
    hl-card {
      width: 100%;
      max-width: 420px;
    }
    .form-actions {
      margin-top: 24px;
    }
    .register-link {
      margin-top: 16px;
      text-align: center;
      font-size: 0.875rem;
      color: #64748b;
    }
    .register-link a {
      color: #0f172a;
      text-decoration: none;
      font-weight: 600;
    }
    .register-link a:hover {
      text-decoration: underline;
    }
    .error-message {
      margin-top: 16px;
      color: #ef4444;
      font-size: 0.875rem;
      text-align: center;
      background: #fef2f2;
      padding: 8px;
      border-radius: 6px;
      border: 1px solid #fee2e2;
    }
  `]
})
export class LoginComponent {
  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required])
  });

  mfaForm = new FormGroup({
    code: new FormControl('', [Validators.required, Validators.pattern('^[0-9]{6}$')]),
  });

  loading = signal(false);
  mfaRequired = signal(false);
  tempToken = signal('');
  errorMessage = signal('');

  constructor(private authService: AuthService, private router: Router) {}

  getEmailControl(): FormControl {
    return this.loginForm.get('email') as FormControl;
  }

  getPasswordControl(): FormControl {
    return this.loginForm.get('password') as FormControl;
  }

  getMfaControl(): FormControl {
    return this.mfaForm.get('code') as FormControl;
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.authService.login(this.loginForm.value).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.requiresMfa) {
          this.tempToken.set(res.tempToken || '');
          this.mfaRequired.set(true);
        } else {
          this.navigateUser(res.user?.userType);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.message || 'Login failed. Please check credentials.');
      }
    });
  }

  onMfaSubmit(): void {
    if (this.mfaForm.invalid) {
      this.mfaForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.authService.mfaLogin(this.tempToken(), this.mfaForm.get('code')?.value || '').subscribe({
      next: (res) => {
        this.loading.set(false);
        this.navigateUser(res.user?.userType);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.message || 'Invalid verification code.');
      }
    });
  }

  cancelMfa(): void {
    this.mfaRequired.set(false);
    this.tempToken.set('');
    this.mfaForm.reset();
  }

  private navigateUser(role?: string): void {
    if (role === 'Admin') {
      this.router.navigate(['/admin']);
    } else if (role === 'Doctor') {
      this.router.navigate(['/doctor']);
    } else {
      this.router.navigate(['/patient']);
    }
  }
}
