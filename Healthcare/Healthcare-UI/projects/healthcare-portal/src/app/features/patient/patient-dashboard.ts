import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PatientService, Patient, Doctor } from '../../core/services/patient.service';
import { AppointmentService, AppointmentSlot, Appointment } from '../../core/services/appointment.service';
import { BillingService, Invoice } from '../../core/services/billing.service';
import { PrescriptionService, Prescription, PrescriptionMedication } from '../../core/services/prescription.service';
import { ReportService, MedicalReport } from '../../core/services/report.service';
import { NotificationService, Notification } from '../../core/services/notification.service';
import { ClaimService, Claim } from '../../core/services/claim.service';
import { HlButtonComponent, HlInputComponent, HlSelectComponent, HlCardComponent, HlTableComponent, HlTableColumn } from 'healthcare-lib';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';

@Component({
  selector: 'app-patient-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MatIconModule, MatTabsModule, HlButtonComponent, HlInputComponent, HlSelectComponent, HlCardComponent, HlTableComponent],
  template: `
    <div class="dashboard-layout">
      <header class="header">
        <div class="logo">
          <mat-icon>favorite</mat-icon>
          <span>Healthcare Patient Portal</span>
        </div>
        <div class="user-info">

          <!-- SignalR Notifications Bell -->
          <div class="bell-wrapper">
            <hl-button variant="basic" (onClick)="toggleNotifications()" icon="notifications">
              Alerts <span *ngIf="unreadCount() > 0" class="bell-badge">{{ unreadCount() }}</span>
            </hl-button>
            <div class="notifications-dropdown" *ngIf="showNotificationsDropdown()">
              <h4>Live Alerts</h4>
              <div class="dropdown-list">
                <div *ngIf="notifications().length === 0" class="no-notifs">No alerts.</div>
                <div *ngFor="let n of notifications()" [ngClass]="{'unread': !n.isRead}" class="notif-item">
                  <div class="notif-header">
                    <strong>{{ n.title }}</strong>
                    <button *ngIf="!n.isRead" (click)="markNotifRead(n.id); $event.stopPropagation()">Mark Read</button>
                  </div>
                  <p>{{ n.message }}</p>
                  <span>{{ n.createdAt | date:'short' }}</span>
                </div>
              </div>
            </div>
          </div>

          <span>Hello, {{ patientName() }}</span>
          <hl-button variant="basic" (onClick)="goToMfa()" icon="security">MFA Settings</hl-button>
          <hl-button variant="stroked" color="warn" (onClick)="logout()" icon="logout">Logout</hl-button>
        </div>
      </header>

      <main class="content">
        <mat-tab-group class="dashboard-tabs" dynamicHeight>

          <!-- Tab 1: My Health Record -->
          <mat-tab label="My Profile & Health Record">
            <div class="grid" style="margin-top: 16px;">
              <!-- Patient Profile Display -->
              <div class="col-left">
                <hl-card title="My Health Record" subtitle="Personal contact details and medical history.">
                  <div *ngIf="patient(); else loadingProfile" class="profile-display">
                    <div class="info-item">
                      <span class="label">Date of Birth:</span>
                      <span class="val">{{ patient()?.dateOfBirth | date:'longDate' }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Gender:</span>
                      <span class="val">{{ patient()?.gender }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Address:</span>
                      <span class="val">{{ patient()?.address }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Medical History:</span>
                      <p class="val history-summary">{{ patient()?.medicalHistorySummary }}</p>
                    </div>
                  </div>
                  <ng-template #loadingProfile>
                    <p>Loading health record...</p>
                  </ng-template>
                </hl-card>
              </div>

              <!-- Edit Health Record Form -->
              <div class="col-right">
                <hl-card title="Update Health Record" subtitle="Keep your details and medical history current.">
                  <form [formGroup]="profileForm" (ngSubmit)="onUpdateProfile()">
                    <hl-input
                      label="Phone Number"
                      placeholder="Enter phone"
                      [control]="getControl('phone')"
                      [required]="true"
                    ></hl-input>

                    <hl-input
                      label="Date of Birth"
                      type="date"
                      [control]="getControl('dateOfBirth')"
                      [required]="true"
                    ></hl-input>

                    <hl-select
                      label="Gender"
                      placeholder="Select gender"
                      [options]="genderOptions"
                      [control]="getControl('gender')"
                      [required]="true"
                    ></hl-select>

                    <hl-input
                      label="Address"
                      placeholder="Enter address"
                      [control]="getControl('address')"
                      [required]="true"
                    ></hl-input>

                    <hl-input
                      label="Medical History Summary"
                      placeholder="e.g. Diagnosed with high blood pressure, allergic to Penicillin."
                      [control]="getControl('medicalHistorySummary')"
                      [required]="true"
                    ></hl-input>

                    <div class="form-actions">
                      <hl-button type="submit" variant="flat" color="primary" [loading]="submitting()">
                        Save Changes
                      </hl-button>
                    </div>
                  </form>
                </hl-card>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 2: Book Appointment -->
          <mat-tab label="Book Appointment">
            <div class="grid" style="margin-top: 16px;">
              <!-- Doctors List -->
              <div class="col-left">
                <hl-card title="Browse Medical Practitioners" subtitle="Select a practitioner to see available slots.">
                  <div class="filter-bar">
                    <hl-select
                      label="Filter by Specialty"
                      placeholder="All specialties"
                      [options]="specialtyOptions()"
                      [control]="specialtyFilterCtrl"
                    ></hl-select>
                  </div>

                  <hl-table
                    [columns]="doctorColumns"
                    [data]="doctors()"
                    [loading]="loadingDoctors()"
                    noDataMessage="No doctors match the selected specialty."
                    [actionsTemplate]="bookActionTemplate"
                  ></hl-table>

                  <ng-template #bookActionTemplate let-row>
                    <hl-button variant="flat" (onClick)="selectDoctor(row)" size="small">
                      View Slots
                    </hl-button>
                  </ng-template>
                </hl-card>
              </div>

              <!-- Available Slots & Booking Form -->
              <div class="col-right">
                <hl-card *ngIf="selectedDoctor()" [title]="'Available Slots for Dr. ' + selectedDoctor()?.firstName + ' ' + selectedDoctor()?.lastName" subtitle="Choose an availability window and complete the reservation.">
                  
                  <hl-table
                    [columns]="slotColumns"
                    [data]="availableSlots()"
                    [loading]="loadingSlots()"
                    noDataMessage="No available slots for this doctor."
                    [actionsTemplate]="slotSelectTemplate"
                  ></hl-table>

                  <ng-template #slotSelectTemplate let-row>
                    <hl-button
                      [variant]="selectedSlot()?.id === row.id ? 'flat' : 'stroked'"
                      color="primary"
                      (onClick)="selectSlot(row)"
                    >
                      {{ selectedSlot()?.id === row.id ? 'Selected' : 'Select' }}
                    </hl-button>
                  </ng-template>

                  <!-- Booking Details Form (Conditional on slot selection) -->
                  <div *ngIf="selectedSlot()" class="booking-form-box" style="margin-top: 24px;">
                    <h3>Consultation Notes</h3>
                    <form [formGroup]="bookingForm" (ngSubmit)="onBookAppointment()">
                      <hl-input
                        label="Appointment Notes / Symptoms"
                        placeholder="Brief description of symptoms or reason for visit..."
                        [control]="getBookingControl('notes')"
                        [required]="true"
                      ></hl-input>

                      <div class="form-actions" style="margin-top: 16px;">
                        <hl-button type="submit" variant="flat" color="primary" [loading]="bookingSlot()">
                          Confirm Booking
                        </hl-button>
                      </div>
                    </form>
                  </div>
                </hl-card>
                
                <div *ngIf="!selectedDoctor()" class="no-doctor-selected">
                  <mat-icon style="font-size: 48px; width: 48px; height: 48px; color: #94a3b8;">event</mat-icon>
                  <p>Please select a practitioner from the left panel to browse their scheduling calendar.</p>
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 3: My Appointments -->
          <mat-tab label="My Scheduled Appointments">
            <div style="margin-top: 16px;">
              <hl-card title="My Consultations" subtitle="List of your active and past appointments.">
                <hl-table
                  [columns]="appointmentColumns"
                  [data]="appointments()"
                  [loading]="loadingAppointments()"
                  noDataMessage="You have no scheduled consultations."
                  [actionsTemplate]="patientActionTemplate"
                ></hl-table>

                <ng-template #patientActionTemplate let-row>
                  <div class="table-actions">
                    <hl-button
                      *ngIf="row.status !== 'Cancelled'"
                      variant="stroked"
                      color="warn"
                      (onClick)="cancelAppointment(row.id)"
                      icon="cancel"
                    >
                      Cancel
                    </hl-button>
                    <span *ngIf="row.status === 'Cancelled'" class="cancelled-text">Cancelled</span>
                  </div>
                </ng-template>
              </hl-card>
            </div>
          </mat-tab>

          <!-- Tab 4: Invoices & Payments -->
          <mat-tab label="Invoices & Payments">
            <div class="grid" style="margin-top: 16px;">
              <!-- Invoices List -->
              <div [ngClass]="activeInvoiceForPayment() ? 'col-left' : 'full-width'">
                <hl-card title="Medical Bills" subtitle="List of billing invoices issued for your consultations.">
                  <hl-table
                    [columns]="invoiceColumns"
                    [data]="invoices()"
                    [loading]="loadingInvoices()"
                    noDataMessage="No medical bills generated."
                    [actionsTemplate]="invoiceActionTemplate"
                    [customTemplates]="{ status: invoiceStatusTemplate }"
                  ></hl-table>

                  <ng-template #invoiceStatusTemplate let-row>
                    <span [ngClass]="['status-badge', 'badge-' + row.status.toLowerCase()]">
                      {{ row.status }}
                    </span>
                  </ng-template>

                  <ng-template #invoiceActionTemplate let-row>
                    <div class="table-actions">
                      <hl-button
                        *ngIf="row.status === 'Unpaid'"
                        variant="flat"
                        (onClick)="initiatePayment(row)"
                        icon="payment"
                      >
                        Pay Bill
                      </hl-button>
                      <span *ngIf="row.status === 'Paid'" class="paid-date-text">Paid on {{ row.paidAt | date:'mediumDate' }}</span>
                      <span *ngIf="row.status === 'Cancelled'" class="cancelled-text">Cancelled</span>
                    </div>
                  </ng-template>
                </hl-card>
              </div>

              <!-- Payment Checkout Panel -->
              <div class="col-right" *ngIf="activeInvoiceForPayment()">
                <hl-card [title]="'Checkout - Pay Dr. ' + activeInvoiceForPayment()?.doctorName" [subtitle]="'Amount Billed: ' + (activeInvoiceForPayment()?.amount | currency)">
                  
                  <form [formGroup]="paymentForm" (ngSubmit)="onProcessPayment()">
                    <hl-input
                      label="Cardholder Name"
                      placeholder="e.g. John Doe"
                      [control]="getPaymentControl('cardHolderName')"
                      [required]="true"
                    ></hl-input>

                    <hl-input
                      label="Card Number"
                      placeholder="e.g. 4111 2222 3333 4444"
                      [control]="getPaymentControl('cardNumber')"
                      [required]="true"
                    ></hl-input>

                    <div class="form-row">
                      <hl-input
                        label="Expiry Date (MM/YY)"
                        placeholder="MM/YY"
                        [control]="getPaymentControl('expiryDate')"
                        [required]="true"
                      ></hl-input>

                      <hl-input
                        label="CVV"
                        placeholder="3-4 digits"
                        type="password"
                        [control]="getPaymentControl('cvv')"
                        [required]="true"
                      ></hl-input>
                    </div>

                    <div class="form-actions" style="margin-top: 24px;">
                      <hl-button type="submit" variant="flat" color="primary" [loading]="processingPayment()" style="width: 100%;">
                        Pay {{ activeInvoiceForPayment()?.amount | currency }}
                      </hl-button>
                      <hl-button type="button" variant="basic" (onClick)="cancelPayment()" style="width: 100%; margin-top: 8px;">
                        Cancel
                      </hl-button>
                    </div>
                  </form>

                  <div class="payment-error-box" *ngIf="paymentError()">
                    {{ paymentError() }}
                  </div>
                </hl-card>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 5: My Prescriptions -->
          <mat-tab label="My Prescriptions">
            <div class="grid" style="margin-top: 16px;">
              <!-- Prescriptions List -->
              <div [ngClass]="selectedPrescription() ? 'col-left' : 'full-width'">
                <hl-card title="My Prescriptions" subtitle="View all medications prescribed by your doctors.">
                  <hl-table
                    [columns]="prescriptionColumns"
                    [data]="prescriptions()"
                    [loading]="loadingPrescriptions()"
                    noDataMessage="No prescriptions found."
                    [actionsTemplate]="prescriptionActionTemplate"
                  ></hl-table>

                  <ng-template #prescriptionActionTemplate let-row>
                    <hl-button variant="stroked" size="small" (onClick)="viewPrescriptionDetails(row)">
                      View Details
                    </hl-button>
                  </ng-template>
                </hl-card>
              </div>

              <!-- Prescription Detail View Panel -->
              <div class="col-right" *ngIf="selectedPrescription()">
                <hl-card [title]="'Prescription Details'" [subtitle]="'Issued by ' + selectedPrescription()?.doctorName + ' on ' + (selectedPrescription()?.datePrescribed | date:'mediumDate')">
                  <div class="prescription-details">
                    <div class="detail-item">
                      <strong>Diagnosis / Notes:</strong>
                      <p class="notes-p">{{ selectedPrescription()?.notes }}</p>
                    </div>
                    
                    <strong>Medications:</strong>
                    <table class="meds-table">
                      <thead>
                        <tr>
                          <th>Drug</th>
                          <th>Dosage</th>
                          <th>Frequency</th>
                          <th>Duration</th>
                          <th>Instructions</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr *ngFor="let med of selectedPrescription()?.medications">
                          <td><strong>{{ med.drugName }}</strong></td>
                          <td>{{ med.dosage }}</td>
                          <td>{{ med.frequency }}</td>
                          <td>{{ med.duration }}</td>
                          <td>{{ med.instructions || 'N/A' }}</td>
                        </tr>
                      </tbody>
                    </table>

                    <div class="form-actions" style="margin-top: 16px;">
                      <hl-button variant="basic" (onClick)="closePrescriptionDetails()">Close</hl-button>
                    </div>
                  </div>
                </hl-card>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 6: Medical Reports -->
          <mat-tab label="Medical Reports">
            <div class="grid" style="margin-top: 16px;">
              <!-- Reports List -->
              <div [ngClass]="selectedReport() ? 'col-left' : 'full-width'">
                <hl-card title="My Laboratory Reports" subtitle="View test results and diagnostic findings.">
                  <hl-table
                    [columns]="reportColumns"
                    [data]="reports()"
                    [loading]="loadingReports()"
                    noDataMessage="No medical reports found."
                    [actionsTemplate]="reportActionTemplate"
                  ></hl-table>

                  <ng-template #reportActionTemplate let-row>
                    <hl-button variant="stroked" size="small" (onClick)="viewReportDetails(row)">
                      View Details
                    </hl-button>
                  </ng-template>
                </hl-card>
              </div>

              <!-- Report Detail View Panel -->
              <div class="col-right" *ngIf="selectedReport()">
                <hl-card [title]="selectedReport()?.title || ''" [subtitle]="'Doctor: ' + selectedReport()?.doctorName + ' | Date: ' + (selectedReport()?.dateCreated | date:'mediumDate')">
                  <div class="prescription-details">
                    <div class="detail-item">
                      <strong>Clinical Findings:</strong>
                      <p class="notes-p">{{ selectedReport()?.description }}</p>
                    </div>

                    <div *ngIf="selectedReport()?.fileUrl" class="detail-item" style="margin-top: 12px;">
                      <strong>Attachment File:</strong> <br/>
                      <a [href]="'https://localhost:5001' + selectedReport()?.fileUrl" target="_blank" class="download-link" style="display: inline-flex; align-items: center; gap: 8px; margin-top: 6px; padding: 10px 14px; background: #eff6ff; border-radius: 8px; font-weight: 600; text-decoration: none; color: #2563eb;">
                        <mat-icon>file_download</mat-icon> Download/View PDF Report
                      </a>
                    </div>

                    <div class="form-actions" style="margin-top: 16px;">
                      <hl-button variant="basic" (onClick)="closeReportDetails()">Close</hl-button>
                    </div>
                  </div>
                </hl-card>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 7: Insurance Claims -->
          <mat-tab label="Insurance Claims">
            <div class="full-width" style="margin-top: 16px;">
              <hl-card title="My Insurance Claims & Coverage Adjudications" subtitle="Track claims submitted by your providers and real-time adjudication details.">
                <hl-table
                  [columns]="claimColumns"
                  [data]="claims()"
                  [loading]="loadingClaims()"
                  noDataMessage="No insurance claims recorded."
                  [customTemplates]="{ status: claimStatusTemplate }"
                  [actionsTemplate]="claimActionTemplate"
                ></hl-table>

                <ng-template #claimStatusTemplate let-row>
                  <span [ngClass]="['status-badge', 'badge-' + row.status.toLowerCase()]">
                    {{ row.status }}
                  </span>
                </ng-template>

                <ng-template #claimActionTemplate let-row>
                  <div *ngIf="row.adjudicationReason" style="font-size: 0.825rem; color: #64748b; margin-top: 6px; padding: 12px; background: #f1f5f9; border-radius: 8px; border-left: 3px solid #64748b; line-height: 1.4;">
                    <strong>Explanation of Benefits (EOB):</strong> {{ row.adjudicationReason }}
                  </div>
                </ng-template>
              </hl-card>
            </div>
          </mat-tab>

        </mat-tab-group>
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
      color: #f43f5e;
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
    }
    .grid {
      display: grid;
      grid-template-columns: 1.2fr 1.8fr;
      gap: 24px;
    }
    .full-width {
      grid-column: 1 / -1;
    }
    .profile-display {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .info-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .info-item .label {
      font-size: 0.85rem;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
    }
    .info-item .val {
      font-size: 1rem;
      color: #1e293b;
    }
    .info-item .history-summary {
      line-height: 1.5;
      background: #fff1f2;
      padding: 12px;
      border-radius: 8px;
      border-left: 4px solid #f43f5e;
    }
    .filter-bar {
      margin-bottom: 16px;
    }
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .form-actions {
      margin-top: 16px;
    }
    .no-doctor-selected {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 300px;
      background: #ffffff;
      border: 1px solid rgba(0, 0, 0, 0.05);
      border-radius: 12px;
      padding: 24px;
      text-align: center;
      color: #64748b;
    }
    .booking-form-box {
      border-top: 1px solid #e2e8f0;
      padding-top: 20px;
    }
    .booking-form-box h3 {
      font-size: 1.1rem;
      font-weight: 600;
      margin-bottom: 12px;
      color: #1e293b;
    }
    .status-badge {
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .badge-paid {
      background: #dcfce7;
      color: #22c55e;
    }
    .badge-unpaid {
      background: #fef9c3;
      color: #ca8a04;
    }
    .badge-cancelled {
      background: #f1f5f9;
      color: #64748b;
    }
    .badge-submitted {
      background: #e2e8f0;
      color: #475569;
    }
    .badge-approved {
      background: #dcfce7;
      color: #16a34a;
    }
    .badge-denied {
      background: #ffedd5;
      color: #d97706;
    }
    .badge-rejected {
      background: #fee2e2;
      color: #dc2626;
    }
    .table-actions {
      display: flex;
      justify-content: flex-end;
      align-items: center;
    }
    .cancelled-text {
      color: #94a3b8;
      font-style: italic;
      font-size: 0.875rem;
    }
    .paid-date-text {
      color: #22c55e;
      font-weight: 500;
      font-size: 0.875rem;
    }
    .payment-error-box {
      margin-top: 16px;
      color: #ef4444;
      font-size: 0.875rem;
      text-align: center;
      background: #fef2f2;
      padding: 8px;
      border-radius: 6px;
      border: 1px solid #fee2e2;
    }
    .prescription-details {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .notes-p {
      line-height: 1.5;
      background: #f1f5f9;
      padding: 12px;
      border-radius: 8px;
      margin: 4px 0 0 0;
    }
    .meds-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
    }
    .meds-table th, .meds-table td {
      padding: 8px;
      text-align: left;
      border-bottom: 1px solid #e2e8f0;
      font-size: 0.875rem;
    }
    .meds-table th {
      font-weight: 600;
      color: #475569;
      background: #f8fafc;
    }

    /* SignalR alerts */
    .bell-wrapper {
      position: relative;
    }
    .bell-badge {
      background: #ef4444;
      color: white;
      font-size: 0.75rem;
      padding: 2px 6px;
      border-radius: 9999px;
      margin-left: 4px;
      font-weight: bold;
    }
    .notifications-dropdown {
      position: absolute;
      top: 45px;
      right: 0;
      width: 320px;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
      z-index: 1000;
      color: #1e293b;
      padding: 12px;
    }
    .notifications-dropdown h4 {
      margin: 0 0 12px 0;
      font-weight: 600;
      font-size: 1rem;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 8px;
    }
    .dropdown-list {
      max-height: 250px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .no-notifs {
      text-align: center;
      color: #64748b;
      font-size: 0.875rem;
      padding: 12px 0;
    }
    .notif-item {
      padding: 8px;
      border-radius: 6px;
      background: #f8fafc;
      font-size: 0.8rem;
      display: flex;
      flex-direction: column;
      gap: 4px;
      border-left: 3px solid transparent;
      text-align: left;
    }
    .notif-item.unread {
      background: #eff6ff;
      border-left-color: #3b82f6;
    }
    .notif-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .notif-header button {
      background: none;
      border: none;
      color: #2563eb;
      cursor: pointer;
      font-size: 0.75rem;
      font-weight: 500;
      padding: 0;
    }
    .notif-header button:hover {
      text-decoration: underline;
    }
    .notif-item p {
      margin: 0;
      color: #475569;
    }
    .notif-item span {
      font-size: 0.7rem;
      color: #94a3b8;
    }

    @media (max-width: 992px) {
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
export class PatientDashboardComponent implements OnInit {
  profileForm = new FormGroup({
    phone: new FormControl('', Validators.required),
    dateOfBirth: new FormControl('', Validators.required),
    gender: new FormControl('Other', Validators.required),
    address: new FormControl('', Validators.required),
    medicalHistorySummary: new FormControl('', Validators.required)
  });

  claims = signal<Claim[]>([]);
  loadingClaims = signal(false);

  claimColumns: HlTableColumn[] = [
    { key: 'doctorName', label: 'Provider / Doctor' },
    { key: 'diagnosis', label: 'Diagnosis' },
    { key: 'drugName', label: 'Prescribed Drug' },
    { key: 'payerName', label: 'Insurance Payer' },
    { key: 'totalAmount', label: 'Total Charge', type: 'currency' },
    { key: 'coverageAmount', label: 'Covered By Insurance', type: 'currency' },
    { key: 'copayAmount', label: 'My Copay', type: 'currency' },
    { key: 'status', label: 'Status' }
  ];

  bookingForm = new FormGroup({
    notes: new FormControl('', Validators.required)
  });

  paymentForm = new FormGroup({
    cardHolderName: new FormControl('', Validators.required),
    cardNumber: new FormControl('', [Validators.required, Validators.pattern('^[0-9]{13,19}$')]),
    expiryDate: new FormControl('', [Validators.required, Validators.pattern('^(0[1-9]|1[0-2])\\/[0-9]{2}$')]),
    cvv: new FormControl('', [Validators.required, Validators.pattern('^[0-9]{3,4}$')])
  });

  specialtyFilterCtrl = new FormControl('');

  patient = signal<Patient | null>(null);
  doctors = signal<Doctor[]>([]);
  specialtyOptions = signal<{ value: string; label: string }[]>([]);
  availableSlots = signal<AppointmentSlot[]>([]);
  appointments = signal<Appointment[]>([]);
  invoices = signal<Invoice[]>([]);
  prescriptions = signal<Prescription[]>([]);
  reports = signal<MedicalReport[]>([]);

  selectedDoctor = signal<Doctor | null>(null);
  selectedSlot = signal<AppointmentSlot | null>(null);
  activeInvoiceForPayment = signal<Invoice | null>(null);
  selectedPrescription = signal<Prescription | null>(null);
  selectedReport = signal<MedicalReport | null>(null);

  loadingDoctors = signal(false);
  loadingSlots = signal(false);
  loadingAppointments = signal(false);
  loadingInvoices = signal(false);
  loadingPrescriptions = signal(false);
  loadingReports = signal(false);
  submitting = signal(false);
  bookingSlot = signal(false);
  processingPayment = signal(false);
  paymentError = signal('');

  showNotificationsDropdown = signal(false);

  genderOptions = [
    { value: 'Male', label: 'Male' },
    { value: 'Female', label: 'Female' },
    { value: 'Other', label: 'Other' }
  ];

  patientName = computed(() => {
    const user = this.authService.currentUser();
    return user ? `${user.firstName} ${user.lastName}` : '';
  });

  // SignalR notification system using getters to prevent early-use compiler errors
  get notifications() {
    return this.notificationService.notifications;
  }
  get unreadCount() {
    return this.notificationService.unreadCount;
  }

  doctorColumns: HlTableColumn[] = [
    { key: 'firstName', label: 'First Name' },
    { key: 'lastName', label: 'Last Name' },
    { key: 'consultationFee', label: 'Fee', type: 'currency' }
  ];

  slotColumns: HlTableColumn[] = [
    { key: 'startTime', label: 'Start', type: 'date' },
    { key: 'endTime', label: 'End', type: 'date' }
  ];

  appointmentColumns: HlTableColumn[] = [
    { key: 'doctorName', label: 'Doctor' },
    { key: 'appointmentDate', label: 'Date/Time', type: 'date' },
    { key: 'notes', label: 'Notes' },
    { key: 'status', label: 'Status' }
  ];

  invoiceColumns: HlTableColumn[] = [
    { key: 'doctorName', label: 'Doctor Name' },
    { key: 'amount', label: 'Amount Billed', type: 'currency' },
    { key: 'createdAt', label: 'Created At', type: 'date' },
    { key: 'status', label: 'Status', type: 'custom' }
  ];

  prescriptionColumns: HlTableColumn[] = [
    { key: 'doctorName', label: 'Doctor Name' },
    { key: 'datePrescribed', label: 'Date Prescribed', type: 'date' },
    { key: 'notes', label: 'Diagnosis / Notes' }
  ];

  reportColumns: HlTableColumn[] = [
    { key: 'doctorName', label: 'Doctor Name' },
    { key: 'dateCreated', label: 'Date Created', type: 'date' },
    { key: 'title', label: 'Report Title' }
  ];

  constructor(
    private authService: AuthService, 
    private patientService: PatientService, 
    private appointmentService: AppointmentService,
    private billingService: BillingService,
    private prescriptionService: PrescriptionService,
    private reportService: ReportService,
    private notificationService: NotificationService,
    private claimService: ClaimService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadProfile();
    this.loadSpecialties();
    this.loadDoctors();
    this.loadAppointments();
    this.loadInvoices();
    this.loadPrescriptions();
    this.loadReports();
    this.loadClaims();

    this.specialtyFilterCtrl.valueChanges.subscribe(val => {
      this.loadDoctors(val || undefined);
    });
  }

  getControl(name: string): FormControl {
    return this.profileForm.get(name) as FormControl;
  }

  getBookingControl(name: string): FormControl {
    return this.bookingForm.get(name) as FormControl;
  }

  getPaymentControl(name: string): FormControl {
    return this.paymentForm.get(name) as FormControl;
  }

  toggleNotifications(): void {
    this.showNotificationsDropdown.set(!this.showNotificationsDropdown());
  }

  markNotifRead(id: string): void {
    this.notificationService.markAsRead(id).subscribe({
      next: () => this.notificationService.loadNotifications()
    });
  }

  loadProfile(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.patientService.getPatientById(user.id).subscribe({
      next: (data) => {
        this.patient.set(data);
        
        let dobStr = '';
        if (data.dateOfBirth) {
          dobStr = new Date(data.dateOfBirth).toISOString().split('T')[0];
        }

        this.profileForm.patchValue({
          phone: data.phone,
          dateOfBirth: dobStr,
          gender: data.gender,
          address: data.address,
          medicalHistorySummary: data.medicalHistorySummary
        });
      }
    });
  }

  loadSpecialties(): void {
    this.patientService.getSpecialties().subscribe({
      next: (data) => {
        const opts = data.map(s => ({ value: s.id, label: s.name }));
        this.specialtyOptions.set([{ value: '', label: 'All specialties' }, ...opts]);
      }
    });
  }

  loadDoctors(specialtyId?: string): void {
    this.loadingDoctors.set(true);
    this.patientService.getDoctors(specialtyId).subscribe({
      next: (data) => {
        this.doctors.set(data);
        this.loadingDoctors.set(false);
      },
      error: () => this.loadingDoctors.set(false)
    });
  }

  loadAppointments(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.loadingAppointments.set(true);
    this.appointmentService.getPatientAppointments(user.id).subscribe({
      next: (data) => {
        this.appointments.set(data);
        this.loadingAppointments.set(false);
      },
      error: () => this.loadingAppointments.set(false)
    });
  }

  loadInvoices(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.loadingInvoices.set(true);
    this.billingService.getPatientInvoices(user.id).subscribe({
      next: (data) => {
        this.invoices.set(data);
        this.loadingInvoices.set(false);
      },
      error: () => this.loadingInvoices.set(false)
    });
  }

  loadPrescriptions(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.loadingPrescriptions.set(true);
    this.prescriptionService.getPatientPrescriptions(user.id).subscribe({
      next: (data) => {
        this.prescriptions.set(data);
        this.loadingPrescriptions.set(false);
      },
      error: () => this.loadingPrescriptions.set(false)
    });
  }

  loadReports(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.loadingReports.set(true);
    this.reportService.getPatientReports(user.id).subscribe({
      next: (data) => {
        this.reports.set(data);
        this.loadingReports.set(false);
      },
      error: () => this.loadingReports.set(false)
    });
  }

  selectDoctor(doctor: Doctor): void {
    this.selectedDoctor.set(doctor);
    this.selectedSlot.set(null);
    this.bookingForm.reset();
    this.loadAvailableSlots(doctor.id);
  }

  loadAvailableSlots(doctorId: string): void {
    this.loadingSlots.set(true);
    this.appointmentService.getAvailableSlots(doctorId).subscribe({
      next: (data) => {
        this.availableSlots.set(data);
        this.loadingSlots.set(false);
      },
      error: () => this.loadingSlots.set(false)
    });
  }

  selectSlot(slot: AppointmentSlot): void {
    this.selectedSlot.set(slot);
  }

  onBookAppointment(): void {
    if (this.bookingForm.invalid || !this.selectedSlot() || !this.patient()) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    this.bookingSlot.set(true);
    const notesVal = this.bookingForm.get('notes')?.value || '';
    const user = this.authService.currentUser()!;
    const slot = this.selectedSlot()!;

    const payload: Appointment = {
      slotId: slot.id!,
      patientId: user.id,
      patientName: `${user.firstName} ${user.lastName}`,
      notes: notesVal
    };

    this.appointmentService.bookAppointment(payload).subscribe({
      next: () => {
        this.bookingSlot.set(false);
        this.selectedSlot.set(null);
        this.selectedDoctor.set(null);
        this.bookingForm.reset();
        
        this.loadAppointments();
        this.loadDoctors(this.specialtyFilterCtrl.value || undefined);
      },
      error: (err) => {
        this.bookingSlot.set(false);
        alert(err.error?.message || 'Failed to book appointment.');
      }
    });
  }

  cancelAppointment(id: string): void {
    if (confirm('Are you sure you want to cancel this appointment?')) {
      this.appointmentService.cancelAppointment(id).subscribe({
        next: () => {
          this.loadAppointments();
          if (this.selectedDoctor()) {
            this.loadAvailableSlots(this.selectedDoctor()!.id);
          }
        },
        error: (err) => {
          alert(err.error?.message || 'Failed to cancel appointment.');
        }
      });
    }
  }

  initiatePayment(invoice: Invoice): void {
    this.activeInvoiceForPayment.set(invoice);
    this.paymentError.set('');
    this.paymentForm.reset();
    
    // Set cardholder name default
    const user = this.authService.currentUser();
    if (user) {
      this.paymentForm.patchValue({
        cardHolderName: `${user.firstName} ${user.lastName}`
      });
    }
  }

  cancelPayment(): void {
    this.activeInvoiceForPayment.set(null);
    this.paymentError.set('');
    this.paymentForm.reset();
  }

  onProcessPayment(): void {
    if (this.paymentForm.invalid || !this.activeInvoiceForPayment()) {
      this.paymentForm.markAllAsTouched();
      return;
    }

    this.processingPayment.set(true);
    this.paymentError.set('');
    const formVal = this.paymentForm.value;
    const inv = this.activeInvoiceForPayment()!;

    const payload = {
      cardNumber: formVal.cardNumber || '',
      cardHolderName: formVal.cardHolderName || '',
      expiryDate: formVal.expiryDate || '',
      cvv: formVal.cvv || ''
    };

    this.billingService.payInvoice(inv.id!, payload).subscribe({
      next: () => {
        this.processingPayment.set(false);
        this.activeInvoiceForPayment.set(null);
        this.paymentForm.reset();
        this.loadInvoices();
      },
      error: (err) => {
        this.processingPayment.set(false);
        this.paymentError.set(err.error?.message || 'Payment processing failed.');
      }
    });
  }

  viewPrescriptionDetails(prescription: Prescription): void {
    this.selectedPrescription.set(prescription);
  }

  closePrescriptionDetails(): void {
    this.selectedPrescription.set(null);
  }

  viewReportDetails(report: MedicalReport): void {
    this.selectedReport.set(report);
  }

  closeReportDetails(): void {
    this.selectedReport.set(null);
  }

  onUpdateProfile(): void {
    if (this.profileForm.invalid || !this.patient()) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const formVal = this.profileForm.value;
    const pat = this.patient()!;
    
    const updatePayload: Patient = {
      ...pat,
      phone: formVal.phone || '',
      dateOfBirth: formVal.dateOfBirth || '',
      gender: formVal.gender || '',
      address: formVal.address || '',
      medicalHistorySummary: formVal.medicalHistorySummary || ''
    };

    this.patientService.upsertPatient(updatePayload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.loadProfile();
      },
      error: () => this.submitting.set(false)
    });
  }

  loadClaims(): void {
    this.loadingClaims.set(true);
    this.claimService.getAllClaims().subscribe({
      next: (data) => {
        const user = this.authService.currentUser();
        if (user) {
          this.claims.set(data.filter(c => c.patientId === user.id));
        } else {
          this.claims.set([]);
        }
        this.loadingClaims.set(false);
      },
      error: () => this.loadingClaims.set(false)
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
