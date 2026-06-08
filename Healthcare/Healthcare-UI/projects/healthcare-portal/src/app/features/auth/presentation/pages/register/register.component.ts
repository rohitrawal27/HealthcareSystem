import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../infrastructure/services/auth.service';
import { MemberService } from '../../../../member/infrastructure/services/member.service';
import { ProviderService } from '../../../../provider/infrastructure/services/provider.service';
import { HlButtonComponent, HlInputComponent, HlSelectComponent, HlCardComponent } from 'healthcare-lib';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, HlButtonComponent, HlInputComponent, HlSelectComponent, HlCardComponent],
  template: `
    <div class="register-container">
      <hl-card title="Create Account" subtitle="Join our secure healthcare platform today.">
        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">
          
          <div class="name-row">
            <hl-input
              label="First Name"
              placeholder="First Name"
              [control]="getControl('firstName')"
              [required]="true"
            ></hl-input>
            <hl-input
              label="Last Name"
              placeholder="Last Name"
              [control]="getControl('lastName')"
              [required]="true"
            ></hl-input>
          </div>

          <hl-input
            label="Email Address"
            placeholder="Enter email"
            type="email"
            prefixIcon="email"
            [control]="getControl('email')"
            [required]="true"
          ></hl-input>

          <hl-input
            label="Password"
            placeholder="Min 6 characters"
            type="password"
            prefixIcon="lock"
            [control]="getControl('password')"
            [required]="true"
          ></hl-input>

          <hl-select
            label="Account Type"
            placeholder="Select role"
            [options]="roles"
            [control]="getControl('userType')"
            [required]="true"
            prefixIcon="person"
          ></hl-select>

          <!-- Specialty dropdown (Doctor only) -->
          <hl-select
            *ngIf="getControl('userType').value === 'Doctor'"
            label="Medical Specialty"
            placeholder="Select specialty"
            [options]="specialtyOptions()"
            [control]="getControl('specialtyId')"
            [required]="true"
            prefixIcon="medical_services"
          ></hl-select>

          <hl-input
            *ngIf="getControl('userType').value === 'Doctor'"
            label="License Number"
            placeholder="Enter license #"
            [control]="getControl('licenseNumber')"
            [required]="true"
          ></hl-input>

          <div class="form-actions">
            <hl-button type="submit" variant="flat" color="primary" [loading]="loading()" style="width: 100%;">
              Register
            </hl-button>
          </div>
        </form>

        <div class="login-link">
          Already have an account? <a routerLink="/login">Sign in</a>
        </div>

        <div class="error-message" *ngIf="errorMessage()">
          {{ errorMessage() }}
        </div>
      </hl-card>
    </div>
  `,
  styles: [`
    .register-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%);
      padding: 16px;
    }
    hl-card {
      width: 100%;
      max-width: 480px;
    }
    .name-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .form-actions {
      margin-top: 24px;
    }
    .login-link {
      margin-top: 16px;
      text-align: center;
      font-size: 0.875rem;
      color: #64748b;
    }
    .login-link a {
      color: #0f172a;
      text-decoration: none;
      font-weight: 600;
    }
    .login-link a:hover {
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
export class RegisterComponent implements OnInit {
  registerForm = new FormGroup({
    firstName: new FormControl('', Validators.required),
    lastName: new FormControl('', Validators.required),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
    userType: new FormControl('Patient', Validators.required),
    specialtyId: new FormControl(''),
    licenseNumber: new FormControl('')
  });

  roles = [
    { value: 'Patient', label: 'Patient' },
    { value: 'Doctor', label: 'Doctor' }
  ];

  specialtyOptions = signal<{ value: string; label: string }[]>([]);
  loading = signal(false);
  errorMessage = signal('');

  constructor(
    private authService: AuthService, 
    private memberService: MemberService, 
    private providerService: ProviderService, 
    private router: Router
  ) {}

  ngOnInit(): void {
    // Load specialties
    this.providerService.getSpecialties().subscribe({
      next: (specialties) => {
        const opts = specialties.map(s => ({ value: s.id, label: s.name }));
        this.specialtyOptions.set(opts);
      }
    });

    // Handle conditional validation for Doctor
    this.registerForm.get('userType')?.valueChanges.subscribe(val => {
      const specCtrl = this.registerForm.get('specialtyId');
      const licCtrl = this.registerForm.get('licenseNumber');
      if (val === 'Doctor') {
        specCtrl?.setValidators(Validators.required);
        licCtrl?.setValidators(Validators.required);
      } else {
        specCtrl?.clearValidators();
        licCtrl?.clearValidators();
      }
      specCtrl?.updateValueAndValidity();
      licCtrl?.updateValueAndValidity();
    });
  }

  getControl(name: string): FormControl {
    return this.registerForm.get(name) as FormControl;
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    const formVal = this.registerForm.value;
    const registerPayload = {
      email: formVal.email,
      password: formVal.password,
      firstName: formVal.firstName,
      lastName: formVal.lastName,
      userType: formVal.userType
    };

    this.authService.register(registerPayload).subscribe({
      next: (regRes) => {
        // Auto log in after registration to provision profile
        this.authService.login({ email: formVal.email, password: formVal.password }).subscribe({
          next: (loginRes) => {
            const userId = regRes.userId;
            
            // Provision doctor profile in ProviderService or patient profile in MemberService
            if (formVal.userType === 'Doctor') {
              const docPayload = {
                id: userId,
                firstName: formVal.firstName || '',
                lastName: formVal.lastName || '',
                email: formVal.email || '',
                phone: '',
                specialtyId: formVal.specialtyId || '',
                licenseNumber: formVal.licenseNumber || '',
                biography: 'Specialist practitioner.',
                consultationFee: 100.0,
                availabilityJson: '[]'
              };

              this.providerService.upsertDoctor(docPayload).subscribe({
                next: () => {
                  this.loading.set(false);
                  this.router.navigate(['/doctor']);
                },
                error: (err) => {
                  this.loading.set(false);
                  this.router.navigate(['/login']);
                }
              });
            } else {
              const patPayload = {
                id: userId,
                firstName: formVal.firstName || '',
                lastName: formVal.lastName || '',
                email: formVal.email || '',
                phone: '',
                dateOfBirth: new Date().toISOString().split('T')[0],
                gender: 'Other',
                address: 'Not Provided',
                medicalHistorySummary: 'No summary provided.'
              };

              this.memberService.upsert(patPayload).subscribe({
                next: () => {
                  this.loading.set(false);
                  this.router.navigate(['/patient']);
                },
                error: (err) => {
                  this.loading.set(false);
                  this.router.navigate(['/login']);
                }
              });
            }
          },
          error: () => {
            this.loading.set(false);
            this.router.navigate(['/login']);
          }
        });
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.message || 'Registration failed. Check details.');
      }
    });
  }
}
