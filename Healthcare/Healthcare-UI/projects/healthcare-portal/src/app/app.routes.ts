import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login';
import { RegisterComponent } from './features/auth/register';
import { MfaSetupComponent } from './features/mfa/mfa-setup';
import { AdminDashboardComponent } from './features/admin/admin-dashboard';
import { DoctorDashboardComponent } from './features/doctor/doctor-dashboard';
import { PatientDashboardComponent } from './features/patient/patient-dashboard';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'mfa-setup', component: MfaSetupComponent, canActivate: [authGuard] },
  { 
    path: 'admin', 
    component: AdminDashboardComponent, 
    canActivate: [authGuard], 
    data: { roles: ['Admin'] } 
  },
  { 
    path: 'doctor', 
    component: DoctorDashboardComponent, 
    canActivate: [authGuard], 
    data: { roles: ['Doctor'] } 
  },
  { 
    path: 'patient', 
    component: PatientDashboardComponent, 
    canActivate: [authGuard], 
    data: { roles: ['Patient'] } 
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];
