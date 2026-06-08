import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PatientService, Specialty, Doctor } from '../../core/services/patient.service';
import { AuditService, AuditLog } from '../../core/services/audit.service';
import { HlButtonComponent, HlInputComponent, HlCardComponent, HlTableComponent, HlTableColumn } from 'healthcare-lib';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MatIconModule, HlButtonComponent, HlInputComponent, HlCardComponent, HlTableComponent],
  template: `
    <div class="dashboard-layout">
      <header class="header">
        <div class="logo">
          <mat-icon>admin_panel_settings</mat-icon>
          <span>Healthcare Admin Portal</span>
        </div>
        <div class="user-info">
          <span>Hello, Admin ({{ currentUserEmail() }})</span>
          <hl-button variant="basic" (onClick)="goToMfa()" icon="security">MFA Settings</hl-button>
          <hl-button variant="stroked" color="warn" (onClick)="logout()" icon="logout">Logout</hl-button>
        </div>
      </header>

      <main class="content">
        <div class="grid">
          <!-- Create Specialty Card -->
          <div class="col-left">
            <hl-card title="Add New Specialty" subtitle="Define a new clinical specialty area.">
              <form [formGroup]="specialtyForm" (ngSubmit)="onCreateSpecialty()">
                <hl-input
                  label="Specialty Name"
                  placeholder="e.g. Cardiology"
                  [control]="getControl('name')"
                  [required]="true"
                ></hl-input>

                <hl-input
                  label="Description"
                  placeholder="Brief description of clinical scope"
                  [control]="getControl('description')"
                  [required]="true"
                ></hl-input>

                <div class="form-actions">
                  <hl-button type="submit" variant="flat" color="primary" [loading]="submitting()">
                    Add Specialty
                  </hl-button>
                </div>
              </form>
            </hl-card>
          </div>

          <!-- Specialties Table -->
          <div class="col-right">
            <hl-card title="Active Specialties" subtitle="Clinical focus areas currently defined.">
              <hl-table
                [columns]="specialtyColumns"
                [data]="specialties()"
                [loading]="loadingSpecialties()"
                noDataMessage="No specialties defined yet."
              ></hl-table>
            </hl-card>
          </div>
        </div>

        <!-- Doctors Table -->
        <div class="full-width">
          <hl-card title="Registered Doctors" subtitle="Manage credentials and specialty links.">
            <hl-table
              [columns]="doctorColumns"
              [data]="doctors()"
              [loading]="loadingDoctors()"
              noDataMessage="No doctors registered yet."
            ></hl-table>
          </hl-card>
        </div>

        <!-- Audit Logs Table (Phase 7) -->
        <div class="full-width">
          <hl-card title="System Audit Logs" subtitle="Chronological timeline of system actions and security events.">
            <hl-table
              [columns]="auditColumns"
              [data]="auditLogs()"
              [loading]="loadingLogs()"
              noDataMessage="No audit logs recorded yet."
            ></hl-table>
          </hl-card>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .dashboard-layout {
      min-height: 100vh;
      background: #f8fafc;
    }
    .header {
      background: #0f172a;
      color: white;
      padding: 16px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 1.25rem;
      font-weight: 600;
    }
    .logo mat-icon {
      font-size: 28px;
      width: 28px;
      height: 28px;
    }
    .user-info {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .content {
      padding: 24px;
      max-width: 1200px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 2fr;
      gap: 24px;
    }
    .form-actions {
      margin-top: 16px;
    }
    .full-width {
      width: 100%;
    }
    @media (max-width: 768px) {
      .grid {
        grid-template-columns: 1fr;
      }
      .header {
        flex-direction: column;
        gap: 12px;
        text-align: center;
      }
    }
  `]
})
export class AdminDashboardComponent implements OnInit {
  specialtyForm = new FormGroup({
    name: new FormControl('', Validators.required),
    description: new FormControl('', Validators.required)
  });

  specialties = signal<Specialty[]>([]);
  doctors = signal<Doctor[]>([]);
  auditLogs = signal<AuditLog[]>([]);
  
  loadingSpecialties = signal(false);
  loadingDoctors = signal(false);
  loadingLogs = signal(false);
  submitting = signal(false);
  
  currentUserEmail = computed(() => this.authService.currentUser()?.email || '');

  specialtyColumns: HlTableColumn[] = [
    { key: 'name', label: 'Name' },
    { key: 'description', label: 'Description' }
  ];

  doctorColumns: HlTableColumn[] = [
    { key: 'firstName', label: 'First Name' },
    { key: 'lastName', label: 'Last Name' },
    { key: 'email', label: 'Email' },
    { key: 'licenseNumber', label: 'License Number' },
    { key: 'consultationFee', label: 'Consultation Fee', type: 'currency' }
  ];

  auditColumns: HlTableColumn[] = [
    { key: 'userEmail', label: 'User' },
    { key: 'action', label: 'Action Executed' },
    { key: 'ipAddress', label: 'IP' },
    { key: 'timestamp', label: 'Timestamp', type: 'date' },
    { key: 'details', label: 'Log Details' }
  ];

  constructor(
    private authService: AuthService, 
    private patientService: PatientService, 
    private auditService: AuditService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSpecialties();
    this.loadDoctors();
    this.loadAuditLogs();
  }

  getControl(name: string): FormControl {
    return this.specialtyForm.get(name) as FormControl;
  }

  loadSpecialties(): void {
    this.loadingSpecialties.set(true);
    this.patientService.getSpecialties().subscribe({
      next: (data) => {
        this.specialties.set(data);
        this.loadingSpecialties.set(false);
      },
      error: () => this.loadingSpecialties.set(false)
    });
  }

  loadDoctors(): void {
    this.loadingDoctors.set(true);
    this.patientService.getDoctors().subscribe({
      next: (data) => {
        this.doctors.set(data);
        this.loadingDoctors.set(false);
      },
      error: () => this.loadingDoctors.set(false)
    });
  }

  loadAuditLogs(): void {
    this.loadingLogs.set(true);
    this.auditService.getLogs().subscribe({
      next: (data) => {
        this.auditLogs.set(data);
        this.loadingLogs.set(false);
      },
      error: () => this.loadingLogs.set(false)
    });
  }

  onCreateSpecialty(): void {
    if (this.specialtyForm.invalid) {
      this.specialtyForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const val = this.specialtyForm.value as Specialty;
    this.patientService.createSpecialty(val).subscribe({
      next: () => {
        this.submitting.set(false);
        this.specialtyForm.reset();
        this.loadSpecialties();
      },
      error: () => this.submitting.set(false)
    });
  }

  goToMfa(): void {
    this.router.navigate(['/mfa-setup']);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
