import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PatientService, Doctor, Patient } from '../../core/services/patient.service';
import { AppointmentService, AppointmentSlot, Appointment } from '../../core/services/appointment.service';
import { BillingService, Invoice } from '../../core/services/billing.service';
import { PrescriptionService, Prescription, PrescriptionMedication } from '../../core/services/prescription.service';
import { ReportService, MedicalReport } from '../../core/services/report.service';
import { NotificationService, Notification } from '../../core/services/notification.service';
import { ClaimService, Claim, ClaimSubmission } from '../../core/services/claim.service';
import { DrugService, Drug, NccnGuideline } from '../../core/services/drug.service';
import { PayerService, Payer } from '../../core/services/payer.service';
import { HlButtonComponent, HlInputComponent, HlSelectComponent, HlCardComponent, HlTableComponent, HlTableColumn } from 'healthcare-lib';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MatIconModule, MatTabsModule, HlButtonComponent, HlInputComponent, HlSelectComponent, HlCardComponent, HlTableComponent],
  template: `
    <div class="dashboard-layout">
      <header class="header">
        <div class="logo">
          <mat-icon>medical_services</mat-icon>
          <span>Healthcare Doctor Portal</span>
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

          <span>Hello, Dr. {{ doctorName() }}</span>
          <hl-button variant="basic" (onClick)="goToMfa()" icon="security">MFA Settings</hl-button>
          <hl-button variant="stroked" color="warn" (onClick)="logout()" icon="logout">Logout</hl-button>
        </div>
      </header>

      <main class="content">
        <mat-tab-group class="dashboard-tabs" dynamicHeight>
          
          <!-- Tab 1: Profile Management -->
          <mat-tab label="My Profile">
            <div class="grid" style="margin-top: 16px;">
              <!-- Profile Card -->
              <div class="col-left">
                <hl-card title="My Profile" subtitle="Publicly visible credentials and consultation settings.">
                  <div *ngIf="doctor(); else loadingProfile" class="profile-display">
                    <div class="info-item">
                      <span class="label">Specialty:</span>
                      <span class="val">{{ doctor()?.specialty?.name || 'Not assigned' }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Consultation Fee:</span>
                      <span class="val">{{ doctor()?.consultationFee | currency }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">License Number:</span>
                      <span class="val">{{ doctor()?.licenseNumber }}</span>
                    </div>
                    <div class="info-item">
                      <span class="label">Biography:</span>
                      <p class="val biography">{{ doctor()?.biography }}</p>
                    </div>
                  </div>
                  <ng-template #loadingProfile>
                    <p>Loading profile details...</p>
                  </ng-template>
                </hl-card>
              </div>

              <!-- Edit Profile Card -->
              <div class="col-right">
                <hl-card title="Edit Profile Details" subtitle="Update contact numbers, fees, and biographic writeups.">
                  <form [formGroup]="profileForm" (ngSubmit)="onUpdateProfile()">
                    <div class="form-row">
                      <hl-input
                        label="Phone Number"
                        placeholder="Enter phone"
                        [control]="getControl('phone')"
                        [required]="true"
                      ></hl-input>

                      <hl-input
                        label="Consultation Fee"
                        placeholder="e.g. 150.00"
                        type="number"
                        [control]="getControl('consultationFee')"
                        [required]="true"
                      ></hl-input>
                    </div>

                    <hl-input
                      label="Biography"
                      placeholder="Tell patients about your medical background..."
                      [control]="getControl('biography')"
                      [required]="true"
                    ></hl-input>

                    <hl-select
                      label="Medical Specialty"
                      placeholder="Select specialty"
                      [options]="specialtyOptions()"
                      [control]="getControl('specialtyId')"
                      [required]="true"
                      prefixIcon="medical_services"
                    ></hl-select>

                    <hl-input
                      label="License Number"
                      placeholder="License Number"
                      [control]="getControl('licenseNumber')"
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

          <!-- Tab 2: Availability Slots -->
          <mat-tab label="Manage Slots">
            <div class="grid" style="margin-top: 16px;">
              <!-- Add Slot Form -->
              <div class="col-left">
                <hl-card title="Add Availability Slot" subtitle="Set up a time range when you are available.">
                  <form [formGroup]="slotForm" (ngSubmit)="onAddSlot()">
                    <hl-input
                      label="Date"
                      type="date"
                      [control]="getSlotControl('date')"
                      [required]="true"
                    ></hl-input>

                    <div class="form-row">
                      <hl-input
                        label="Start Time"
                        type="text"
                        placeholder="e.g. 09:00"
                        [control]="getSlotControl('startTime')"
                        [required]="true"
                      ></hl-input>

                      <hl-input
                        label="End Time"
                        type="text"
                        placeholder="e.g. 09:30"
                        [control]="getSlotControl('endTime')"
                        [required]="true"
                      ></hl-input>
                    </div>

                    <div class="form-actions">
                      <hl-button type="submit" variant="flat" color="primary" [loading]="addingSlot()">
                        Add Slot
                      </hl-button>
                    </div>
                  </form>
                </hl-card>
              </div>

              <!-- Slots List -->
              <div class="col-right">
                <hl-card title="My Availability Slots" subtitle="List of slots you have scheduled.">
                  <hl-table
                    [columns]="slotColumns"
                    [data]="slots()"
                    [loading]="loadingSlots()"
                    noDataMessage="No availability slots scheduled."
                    [customTemplates]="{ isBooked: bookedTemplate }"
                  ></hl-table>
                  
                  <ng-template #bookedTemplate let-row>
                    <span [ngClass]="['status-badge', row.isBooked ? 'badge-booked' : 'badge-available']">
                      {{ row.isBooked ? 'Booked' : 'Available' }}
                    </span>
                  </ng-template>
                </hl-card>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 3: Appointments List -->
          <mat-tab label="Patient Appointments">
            <div class="grid" style="margin-top: 16px;">
              <!-- Appointments Table -->
              <div [ngClass]="(activeBillingAppointment() || activePrescriptionAppointment() || activeReportAppointment()) ? 'col-left' : 'full-width'">
                <hl-card title="Scheduled Consultations" subtitle="List of patients booked to visit you.">
                  <hl-table
                    [columns]="appointmentColumns"
                    [data]="appointments()"
                    [loading]="loadingAppointments()"
                    noDataMessage="No appointments scheduled yet."
                    [actionsTemplate]="doctorActionTemplate"
                  ></hl-table>

                  <ng-template #doctorActionTemplate let-row>
                    <div class="table-actions">
                      <hl-button
                        *ngIf="row.status !== 'Cancelled'"
                        variant="flat"
                        color="primary"
                        (onClick)="initiatePrescription(row)"
                        icon="medication"
                        style="margin-right: 4px;"
                      >
                        Issue Rx
                      </hl-button>
                      <hl-button
                        *ngIf="row.status !== 'Cancelled'"
                        variant="flat"
                        (onClick)="initiateReport(row)"
                        icon="assignment"
                        style="margin-right: 4px;"
                      >
                        Write Report
                      </hl-button>
                      <hl-button
                        *ngIf="row.status !== 'Cancelled'"
                        variant="flat"
                        (onClick)="initiateBilling(row)"
                        icon="receipt"
                        style="margin-right: 4px;"
                      >
                        Issue Bill
                      </hl-button>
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

              <!-- Invoice Creation Panel (Shown only when initiated) -->
              <div class="col-right" *ngIf="activeBillingAppointment()">
                <hl-card [title]="'Issue Bill for ' + activeBillingAppointment()?.patientName" subtitle="Provide the consultation fee and custom notes.">
                  <form [formGroup]="billingForm" (ngSubmit)="onGenerateInvoice()">
                    <hl-input
                      label="Billed Amount ($)"
                      type="number"
                      [control]="getBillingControl('amount')"
                      [required]="true"
                    ></hl-input>

                    <hl-input
                      label="Billing Notes"
                      placeholder="e.g. Standard cardiology consultation and prescription guide."
                      [control]="getBillingControl('notes')"
                      [required]="true"
                    ></hl-input>

                    <div class="form-actions">
                      <hl-button type="submit" variant="flat" color="primary" [loading]="generatingInvoice()">
                        Generate Invoice
                      </hl-button>
                      <hl-button type="button" variant="basic" (onClick)="cancelBilling()" style="margin-left: 8px;">
                        Cancel
                      </hl-button>
                    </div>
                  </form>
                </hl-card>
              </div>

              <!-- Prescription Creation Panel (Shown only when initiated) -->
              <div class="col-right" *ngIf="activePrescriptionAppointment()">
                <hl-card [title]="'Issue Rx for ' + activePrescriptionAppointment()?.patientName" subtitle="Enter medications, dosage instructions, and diagnosis.">
                  <form [formGroup]="prescriptionForm" (ngSubmit)="onGeneratePrescription()">
                    <hl-input
                      label="Diagnosis / Notes"
                      placeholder="Enter diagnostic details and patient notes..."
                      [control]="getPrescriptionControl('notes')"
                      [required]="true"
                    ></hl-input>

                    <div class="meds-array-section" style="margin-top: 16px;">
                      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                        <h4 style="margin: 0; font-weight: 600;">Medications List</h4>
                        <hl-button type="button" variant="stroked" size="small" (onClick)="addMedicationRow()" icon="add">Add Med</hl-button>
                      </div>

                      <div *ngIf="medicationsArray.length === 0" style="text-align: center; color: #64748b; padding: 12px; background: #f8fafc; border-radius: 8px;">
                        No medications added. Please click "Add Med".
                      </div>

                      <div *ngFor="let ctrl of medicationsArray.controls; let i = index" [formGroup]="$any(ctrl)" class="med-row-group" style="padding: 12px; background: #f8fafc; border-radius: 8px; margin-bottom: 12px; border: 1px solid #e2e8f0;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                          <strong style="font-size: 0.85rem; color: #475569;">Medication #{{ i + 1 }}</strong>
                          <hl-button type="button" variant="basic" color="warn" (onClick)="removeMedicationRow(i)" icon="delete" size="small">Remove</hl-button>
                        </div>
                        
                        <hl-input
                          label="Drug Name"
                          placeholder="e.g. Amoxicillin"
                          [control]="$any(ctrl.get('drugName'))"
                          [required]="true"
                        ></hl-input>

                        <div class="form-row">
                          <hl-input
                            label="Dosage"
                            placeholder="e.g. 500mg"
                            [control]="$any(ctrl.get('dosage'))"
                            [required]="true"
                          ></hl-input>
                          <hl-input
                            label="Frequency"
                            placeholder="e.g. Twice daily"
                            [control]="$any(ctrl.get('frequency'))"
                            [required]="true"
                          ></hl-input>
                        </div>

                        <div class="form-row">
                          <hl-input
                            label="Duration"
                            placeholder="e.g. 7 days"
                            [control]="$any(ctrl.get('duration'))"
                            [required]="true"
                          ></hl-input>
                          <hl-input
                            label="Instructions"
                            placeholder="e.g. Take after meals"
                            [control]="$any(ctrl.get('instructions'))"
                          ></hl-input>
                        </div>
                      </div>
                    </div>

                    <div class="form-actions" style="margin-top: 16px;">
                      <hl-button type="submit" variant="flat" color="primary" [loading]="issuingPrescription()" [disabled]="medicationsArray.length === 0">
                        Issue Prescription
                      </hl-button>
                      <hl-button type="button" variant="basic" (onClick)="cancelPrescription()" style="margin-left: 8px;">
                        Cancel
                      </hl-button>
                    </div>
                  </form>
                </hl-card>
              </div>

              <!-- Medical Report Creation Panel (Shown only when initiated) -->
              <div class="col-right" *ngIf="activeReportAppointment()">
                <hl-card [title]="'Issue Report for ' + activeReportAppointment()?.patientName" subtitle="Create clinical report and attach diagnostic files.">
                  <form [formGroup]="reportForm" (ngSubmit)="onGenerateReport()">
                    <hl-input
                      label="Report Title"
                      placeholder="e.g. Echo Cardiology Findings"
                      [control]="getReportControl('title')"
                      [required]="true"
                    ></hl-input>

                    <hl-input
                      label="Findings / Description"
                      placeholder="Enter detailed laboratory/clinical diagnostic findings..."
                      [control]="getReportControl('description')"
                      [required]="true"
                    ></hl-input>

                    <!-- File Upload Component (Phase 8) -->
                    <div style="margin-top: 12px; margin-bottom: 12px;">
                      <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #475569; margin-bottom: 6px;">
                        Attach Report File (PDF/Image)
                      </label>
                      <input type="file" (change)="onFileSelected($event)" accept=".pdf,image/*" style="display: block; width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 8px; background: white;" />
                      <div *ngIf="uploadingFile()" style="font-size: 0.8rem; color: #2563eb; margin-top: 4px;">Uploading file...</div>
                      <div *ngIf="uploadedFileUrl()" style="font-size: 0.8rem; color: #16a34a; margin-top: 4px;">✔ File attached successfully.</div>
                    </div>

                    <div class="form-actions">
                      <hl-button type="submit" variant="flat" color="primary" [loading]="generatingReport()">
                        Save Report
                      </hl-button>
                      <hl-button type="button" variant="basic" (onClick)="cancelReport()" style="margin-left: 8px;">
                        Cancel
                      </hl-button>
                    </div>
                  </form>
                </hl-card>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 4: Billing History -->
          <mat-tab label="Billing & Invoices">
            <div style="margin-top: 16px;">
              <hl-card title="Billing History" subtitle="List of all invoices generated by your practice.">
                <hl-table
                  [columns]="invoiceColumns"
                  [data]="invoices()"
                  [loading]="loadingInvoices()"
                  noDataMessage="No invoices generated yet."
                  [customTemplates]="{ status: invoiceStatusTemplate }"
                ></hl-table>

                <ng-template #invoiceStatusTemplate let-row>
                  <span [ngClass]="['status-badge', 'badge-' + row.status.toLowerCase()]">
                    {{ row.status }}
                  </span>
                </ng-template>
              </hl-card>
            </div>
          </mat-tab>

          <!-- Tab 5: Issued Prescriptions -->
          <mat-tab label="Issued Prescriptions">
            <div class="grid" style="margin-top: 16px;">
              <div [ngClass]="selectedPrescription() ? 'col-left' : 'full-width'">
                <hl-card title="Issued Prescriptions" subtitle="Check prescription histories and medication details.">
                  <hl-table
                    [columns]="prescriptionColumns"
                    [data]="prescriptions()"
                    [loading]="loadingPrescriptions()"
                    noDataMessage="No prescriptions issued yet."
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
                <hl-card [title]="'Prescription - ' + selectedPrescription()?.patientName" [subtitle]="'Issued on ' + (selectedPrescription()?.datePrescribed | date:'mediumDate')">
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
              <div [ngClass]="selectedReport() ? 'col-left' : 'full-width'">
                <hl-card title="Issued Reports" subtitle="View clinical laboratory finding reports and file downloads.">
                  <hl-table
                    [columns]="reportColumns"
                    [data]="reports()"
                    [loading]="loadingReports()"
                    noDataMessage="No medical reports issued yet."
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
                <hl-card [title]="selectedReport()?.title || ''" [subtitle]="'Patient: ' + selectedReport()?.patientName + ' | Date: ' + (selectedReport()?.dateCreated | date:'mediumDate')">
                  <div class="prescription-details">
                    <div class="detail-item">
                      <strong>Clinical Findings:</strong>
                      <p class="notes-p">{{ selectedReport()?.description }}</p>
                    </div>

                    <div *ngIf="selectedReport()?.fileUrl" class="detail-item" style="margin-top: 12px;">
                      <strong>Diagnostic Attachment:</strong> <br/>
                      <a [href]="'https://localhost:5001' + selectedReport()?.fileUrl" target="_blank" class="download-link" style="display: inline-flex; align-items: center; gap: 8px; margin-top: 6px; padding: 10px 14px; background: #eff6ff; border-radius: 8px; font-weight: 600; text-decoration: none; color: #2563eb;">
                        <mat-icon>file_download</mat-icon> Download/View Attachment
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
            <div class="grid" style="margin-top: 16px;">
              <!-- Claims Directory -->
              <div class="col-left">
                <hl-card title="Insurance Adjudication Logs" subtitle="Track all submitted claims and live adjudication logs.">
                  <hl-table
                    [columns]="claimColumns"
                    [data]="claims()"
                    [loading]="loadingClaims()"
                    noDataMessage="No claims submitted yet."
                    [customTemplates]="{ status: claimStatusTemplate }"
                    [actionsTemplate]="claimActionTemplate"
                  ></hl-table>

                  <ng-template #claimStatusTemplate let-row>
                    <span [ngClass]="['status-badge', 'badge-' + row.status.toLowerCase()]">
                      {{ row.status }}
                    </span>
                  </ng-template>

                  <ng-template #claimActionTemplate let-row>
                    <div *ngIf="row.adjudicationReason" style="font-size: 0.825rem; color: #64748b; margin-top: 6px; padding: 8px; background: #f1f5f9; border-radius: 6px; border-left: 3px solid #64748b;">
                      <strong>Adjudication Reason:</strong> {{ row.adjudicationReason }}
                    </div>
                  </ng-template>
                </hl-card>
              </div>

              <!-- Submit Claim Form -->
              <div class="col-right">
                <hl-card title="Submit Insurance Claim" subtitle="Initiate claim adjudication through the Decision Rules Engine.">
                  <form [formGroup]="claimForm" (ngSubmit)="onSubmitClaim()">
                    <div style="margin-bottom: 16px;">
                      <label style="font-size: 0.875rem; font-weight: 600; color: #334155; display: block; margin-bottom: 6px;">Patient</label>
                      <select formControlName="patientId" style="width:100%; padding:10px; border-radius:8px; border:1px solid #cbd5e1; background:white; font-family:inherit;">
                        <option value="">-- Select Patient --</option>
                        <option *ngFor="let p of patients()" [value]="p.id">{{ p.lastName }}, {{ p.firstName }}</option>
                      </select>
                      <div *ngIf="claimForm.get('patientId')?.touched && claimForm.get('patientId')?.invalid" style="color:#ef4444; font-size:0.8rem; margin-top:4px;">
                        Patient is required.
                      </div>
                    </div>

                    <hl-input
                      label="Diagnosis Description"
                      placeholder="e.g. Breast Cancer, Cardiology Check"
                      [control]="getClaimControl('diagnosis')"
                      [required]="true"
                    ></hl-input>

                    <hl-input
                      label="Cancer Stage (for Oncology guidelines)"
                      placeholder="e.g. Stage III, Stage I, or N/A"
                      [control]="getClaimControl('cancerStage')"
                    ></hl-input>

                    <div style="margin-bottom: 16px;">
                      <label style="font-size: 0.875rem; font-weight: 600; color: #334155; display: block; margin-bottom: 6px;">Prescribed Medication</label>
                      <select formControlName="drugId" style="width:100%; padding:10px; border-radius:8px; border:1px solid #cbd5e1; background:white; font-family:inherit;">
                        <option value="">-- Select Drug --</option>
                        <option *ngFor="let d of drugs()" [value]="d.id">
                          {{ d.name }} ({{ d.code }}) {{ d.isOncology ? '[Chemotherapy / Oncology]' : '' }}
                        </option>
                      </select>
                      <div *ngIf="claimForm.get('drugId')?.touched && claimForm.get('drugId')?.invalid" style="color:#ef4444; font-size:0.8rem; margin-top:4px;">
                        Prescribed drug is required.
                      </div>
                    </div>

                    <div style="margin-bottom: 16px;">
                      <label style="font-size: 0.875rem; font-weight: 600; color: #334155; display: block; margin-bottom: 6px;">Insurance Payer</label>
                      <select formControlName="payerId" style="width:100%; padding:10px; border-radius:8px; border:1px solid #cbd5e1; background:white; font-family:inherit;">
                        <option value="">-- Select Payer --</option>
                        <option *ngFor="let p of payers()" [value]="p.id">{{ p.name }} ({{ p.code }})</option>
                      </select>
                      <div *ngIf="claimForm.get('payerId')?.touched && claimForm.get('payerId')?.invalid" style="color:#ef4444; font-size:0.8rem; margin-top:4px;">
                        Insurance payer is required.
                      </div>
                    </div>

                    <hl-input
                      label="Total Claim Amount ($)"
                      type="number"
                      placeholder="100.00"
                      [control]="getClaimControl('totalAmount')"
                      [required]="true"
                    ></hl-input>

                    <div class="form-actions" style="margin-top: 24px;">
                      <hl-button type="submit" variant="flat" color="primary" [loading]="submittingClaim()" style="width: 100%;">
                        Submit Claim & Adjudicate
                      </hl-button>
                    </div>
                  </form>
                </hl-card>
              </div>
            </div>
          </mat-tab>

          <!-- Tab 8: NCCN Guidelines Directory -->
          <mat-tab label="NCCN Guidelines">
            <div class="full-width" style="margin-top: 16px;">
              <hl-card title="National Comprehensive Cancer Network (NCCN) Guidelines" subtitle="Evidence-based consensus guidelines for oncology drug therapies.">
                <hl-table
                  [columns]="nccnColumns"
                  [data]="nccnGuidelines()"
                  [loading]="loadingGuidelines()"
                  noDataMessage="No oncology guidelines found in the registry."
                ></hl-table>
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
      grid-template-columns: 1fr 1.5fr;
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
    .info-item .biography {
      line-height: 1.5;
      background: #f1f5f9;
      padding: 12px;
      border-radius: 8px;
    }
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .form-actions {
      margin-top: 16px;
      display: flex;
      gap: 8px;
    }
    .status-badge {
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .badge-booked {
      background: #fee2e2;
      color: #ef4444;
    }
    .badge-available {
      background: #dcfce7;
      color: #22c55e;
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
    .meds-array-section {
      max-height: 350px;
      overflow-y: auto;
      padding-right: 4px;
      margin-bottom: 16px;
    }
    .med-row-group {
      animation: fadeIn 0.2s ease;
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
    
    /* SignalR alerts system */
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
    
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @media (max-width: 992px) {
      .grid {
        grid-template-columns: 1fr;
      }
      .form-row {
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
export class DoctorDashboardComponent implements OnInit {
  profileForm = new FormGroup({
    phone: new FormControl('', Validators.required),
    consultationFee: new FormControl<number>(100, [Validators.required, Validators.min(0)]),
    biography: new FormControl('', Validators.required),
    specialtyId: new FormControl('', Validators.required),
    licenseNumber: new FormControl('', Validators.required)
  });

  slotForm = new FormGroup({
    date: new FormControl('', Validators.required),
    startTime: new FormControl('', [Validators.required, Validators.pattern('^[0-2][0-9]:[0-5][0-9]$')]),
    endTime: new FormControl('', [Validators.required, Validators.pattern('^[0-2][0-9]:[0-5][0-9]$')])
  });

  billingForm = new FormGroup({
    amount: new FormControl<number>(100, [Validators.required, Validators.min(1)]),
    notes: new FormControl('', Validators.required)
  });

  claimForm = new FormGroup({
    patientId: new FormControl('', Validators.required),
    diagnosis: new FormControl('', Validators.required),
    cancerStage: new FormControl('N/A'),
    drugId: new FormControl('', Validators.required),
    payerId: new FormControl('', Validators.required),
    totalAmount: new FormControl<number>(100, [Validators.required, Validators.min(0.01)])
  });

  claims = signal<Claim[]>([]);
  nccnGuidelines = signal<NccnGuideline[]>([]);
  payers = signal<Payer[]>([]);
  drugs = signal<Drug[]>([]);
  patients = signal<Patient[]>([]);

  loadingClaims = signal(false);
  loadingGuidelines = signal(false);
  submittingClaim = signal(false);

  claimColumns: HlTableColumn[] = [
    { key: 'patientName', label: 'Patient Name' },
    { key: 'diagnosis', label: 'Diagnosis' },
    { key: 'drugName', label: 'Prescribed Drug' },
    { key: 'payerName', label: 'Payer' },
    { key: 'totalAmount', label: 'Total Amount', type: 'currency' },
    { key: 'coverageAmount', label: 'Coverage Amount', type: 'currency' },
    { key: 'copayAmount', label: 'Patient Copay', type: 'currency' },
    { key: 'status', label: 'Status' }
  ];

  nccnColumns: HlTableColumn[] = [
    { key: 'diagnosis', label: 'Diagnosis' },
    { key: 'stage', label: 'Cancer Stage' },
    { key: 'recommendedRegimen', label: 'Recommended Regimen' },
    { key: 'notes', label: 'Notes / Guidelines' }
  ];

  prescriptionForm = new FormGroup({
    notes: new FormControl('', Validators.required),
    medications: new FormArray([])
  });

  reportForm = new FormGroup({
    title: new FormControl('', Validators.required),
    description: new FormControl('', Validators.required)
  });

  doctor = signal<Doctor | null>(null);
  specialtyOptions = signal<{ value: string; label: string }[]>([]);
  slots = signal<AppointmentSlot[]>([]);
  appointments = signal<Appointment[]>([]);
  invoices = signal<Invoice[]>([]);
  prescriptions = signal<Prescription[]>([]);
  reports = signal<MedicalReport[]>([]);

  activeBillingAppointment = signal<Appointment | null>(null);
  activePrescriptionAppointment = signal<Appointment | null>(null);
  activeReportAppointment = signal<Appointment | null>(null);
  selectedPrescription = signal<Prescription | null>(null);
  selectedReport = signal<MedicalReport | null>(null);

  submitting = signal(false);
  addingSlot = signal(false);
  generatingInvoice = signal(false);
  issuingPrescription = signal(false);
  generatingReport = signal(false);
  uploadingFile = signal(false);
  uploadedFileUrl = signal('');
  selectedFile: File | null = null;
  
  loadingSlots = signal(false);
  loadingAppointments = signal(false);
  loadingInvoices = signal(false);
  loadingPrescriptions = signal(false);
  loadingReports = signal(false);

  showNotificationsDropdown = signal(false);

  doctorName = computed(() => {
    const user = this.authService.currentUser();
    return user ? `${user.firstName} ${user.lastName}` : '';
  });

  // Notifications bell integrations using getters to prevent early-use compiler errors
  get notifications() {
    return this.notificationService.notifications;
  }
  get unreadCount() {
    return this.notificationService.unreadCount;
  }

  slotColumns: HlTableColumn[] = [
    { key: 'startTime', label: 'Start Time', type: 'date' },
    { key: 'endTime', label: 'End Time', type: 'date' },
    { key: 'isBooked', label: 'Status', type: 'custom' }
  ];

  appointmentColumns: HlTableColumn[] = [
    { key: 'patientName', label: 'Patient Name' },
    { key: 'appointmentDate', label: 'Appointment Date', type: 'date' },
    { key: 'notes', label: 'Reason / Notes' },
    { key: 'status', label: 'Status' }
  ];

  invoiceColumns: HlTableColumn[] = [
    { key: 'patientName', label: 'Patient Name' },
    { key: 'amount', label: 'Amount Billed', type: 'currency' },
    { key: 'createdAt', label: 'Created At', type: 'date' },
    { key: 'notes', label: 'Details / Notes' },
    { key: 'status', label: 'Status', type: 'custom' }
  ];

  prescriptionColumns: HlTableColumn[] = [
    { key: 'patientName', label: 'Patient Name' },
    { key: 'datePrescribed', label: 'Date Prescribed', type: 'date' },
    { key: 'notes', label: 'Diagnosis / Notes' }
  ];

  reportColumns: HlTableColumn[] = [
    { key: 'patientName', label: 'Patient Name' },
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
    private drugService: DrugService,
    private payerService: PayerService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSpecialties();
    this.loadProfile();
  }

  getControl(name: string): FormControl {
    return this.profileForm.get(name) as FormControl;
  }

  getSlotControl(name: string): FormControl {
    return this.slotForm.get(name) as FormControl;
  }

  getBillingControl(name: string): FormControl {
    return this.billingForm.get(name) as FormControl;
  }

  getPrescriptionControl(name: string): FormControl {
    return this.prescriptionForm.get(name) as FormControl;
  }

  getReportControl(name: string): FormControl {
    return this.reportForm.get(name) as FormControl;
  }

  get medicationsArray(): FormArray {
    return this.prescriptionForm.get('medications') as FormArray;
  }

  addMedicationRow(): void {
    this.medicationsArray.push(new FormGroup({
      drugName: new FormControl('', Validators.required),
      dosage: new FormControl('', Validators.required),
      frequency: new FormControl('', Validators.required),
      duration: new FormControl('', Validators.required),
      instructions: new FormControl('')
    }));
  }

  removeMedicationRow(index: number): void {
    this.medicationsArray.removeAt(index);
  }

  toggleNotifications(): void {
    this.showNotificationsDropdown.set(!this.showNotificationsDropdown());
  }

  markNotifRead(id: string): void {
    this.notificationService.markAsRead(id).subscribe({
      next: () => this.notificationService.loadNotifications()
    });
  }

  loadSpecialties(): void {
    this.patientService.getSpecialties().subscribe({
      next: (data) => {
        this.specialtyOptions.set(data.map(s => ({ value: s.id, label: s.name })));
      }
    });
  }

  loadProfile(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.patientService.getDoctorById(user.id).subscribe({
      next: (data) => {
        this.doctor.set(data);
        this.profileForm.patchValue({
          phone: data.phone,
          consultationFee: data.consultationFee,
          biography: data.biography,
          specialtyId: data.specialtyId,
          licenseNumber: data.licenseNumber
        });

        // Load slots, appointments, invoices, prescriptions, and reports
        this.loadSlots();
        this.loadAppointments();
        this.loadInvoices();
        this.loadPrescriptions();
        this.loadReports();
        this.loadClaims();
        this.loadGuidelines();
        this.loadPayers();
        this.loadDrugs();
        this.loadPatients();
      }
    });
  }

  loadSlots(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.loadingSlots.set(true);
    this.appointmentService.getDoctorSlots(user.id).subscribe({
      next: (data) => {
        this.slots.set(data);
        this.loadingSlots.set(false);
      },
      error: () => this.loadingSlots.set(false)
    });
  }

  loadAppointments(): void {
    const user = this.authService.currentUser();
    if (!user) return;

    this.loadingAppointments.set(true);
    this.appointmentService.getDoctorAppointments(user.id).subscribe({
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
    this.billingService.getDoctorInvoices(user.id).subscribe({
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
    this.prescriptionService.getDoctorPrescriptions(user.id).subscribe({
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
    this.reportService.getDoctorReports(user.id).subscribe({
      next: (data) => {
        this.reports.set(data);
        this.loadingReports.set(false);
      },
      error: () => this.loadingReports.set(false)
    });
  }

  onUpdateProfile(): void {
    if (this.profileForm.invalid || !this.doctor()) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const formVal = this.profileForm.value;
    const doc = this.doctor()!;
    
    const updatePayload: Doctor = {
      ...doc,
      phone: formVal.phone || '',
      consultationFee: formVal.consultationFee || 0,
      biography: formVal.biography || '',
      specialtyId: formVal.specialtyId || '',
      licenseNumber: formVal.licenseNumber || ''
    };

    this.patientService.upsertDoctor(updatePayload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.loadProfile();
      },
      error: () => this.submitting.set(false)
    });
  }

  onAddSlot(): void {
    if (this.slotForm.invalid || !this.doctor()) {
      this.slotForm.markAllAsTouched();
      return;
    }

    this.addingSlot.set(true);
    const val = this.slotForm.value;
    const user = this.authService.currentUser()!;
    
    const [year, month, day] = (val.date || '').split('-').map(Number);
    const [startH, startM] = (val.startTime || '').split(':').map(Number);
    const [endH, endM] = (val.endTime || '').split(':').map(Number);

    const startDate = new Date(year, month - 1, day, startH, startM);
    const endDate = new Date(year, month - 1, day, endH, endM);

    const newSlot: AppointmentSlot = {
      doctorId: user.id,
      doctorName: `Dr. ${user.firstName} ${user.lastName}`,
      startTime: startDate.toISOString(),
      endTime: endDate.toISOString(),
      isBooked: false
    };

    this.appointmentService.createSlots([newSlot]).subscribe({
      next: () => {
        this.addingSlot.set(false);
        this.slotForm.reset();
        this.loadSlots();
      },
      error: (err) => {
        this.addingSlot.set(false);
        alert(err.error?.message || 'Failed to add availability slot.');
      }
    });
  }

  cancelAppointment(id: string): void {
    if (confirm('Are you sure you want to cancel this appointment?')) {
      this.appointmentService.cancelAppointment(id).subscribe({
        next: () => {
          this.loadAppointments();
          this.loadSlots();
        },
        error: (err) => {
          alert(err.error?.message || 'Failed to cancel appointment.');
        }
      });
    }
  }

  initiateBilling(appointment: Appointment): void {
    this.activePrescriptionAppointment.set(null);
    this.activeReportAppointment.set(null);
    this.activeBillingAppointment.set(appointment);
    this.billingForm.patchValue({
      amount: this.doctor()?.consultationFee || 100,
      notes: `Consultation fee for patient visit on ${new Date(appointment.appointmentDate!).toLocaleDateString()}`
    });
  }

  cancelBilling(): void {
    this.activeBillingAppointment.set(null);
    this.billingForm.reset();
  }

  onGenerateInvoice(): void {
    if (this.billingForm.invalid || !this.activeBillingAppointment()) {
      this.billingForm.markAllAsTouched();
      return;
    }

    this.generatingInvoice.set(true);
    const val = this.billingForm.value;
    const app = this.activeBillingAppointment()!;
    const user = this.authService.currentUser()!;

    const payload: Invoice = {
      appointmentId: app.id!,
      patientId: app.patientId,
      patientName: app.patientName,
      doctorId: user.id,
      doctorName: `Dr. ${user.firstName} ${user.lastName}`,
      amount: val.amount || 0,
      notes: val.notes || ''
    };

    this.billingService.createInvoice(payload).subscribe({
      next: () => {
        this.generatingInvoice.set(false);
        this.activeBillingAppointment.set(null);
        this.billingForm.reset();
        this.loadInvoices();
      },
      error: (err) => {
        this.generatingInvoice.set(false);
        alert(err.error?.message || 'Failed to generate invoice.');
      }
    });
  }

  initiatePrescription(appointment: Appointment): void {
    this.activeBillingAppointment.set(null);
    this.activeReportAppointment.set(null);
    this.activePrescriptionAppointment.set(appointment);
    this.prescriptionForm.reset();
    this.medicationsArray.clear();
    this.addMedicationRow();
  }

  cancelPrescription(): void {
    this.activePrescriptionAppointment.set(null);
    this.prescriptionForm.reset();
    this.medicationsArray.clear();
  }

  onGeneratePrescription(): void {
    if (this.prescriptionForm.invalid || !this.activePrescriptionAppointment()) {
      this.prescriptionForm.markAllAsTouched();
      return;
    }

    this.issuingPrescription.set(true);
    const val = this.prescriptionForm.value;
    const app = this.activePrescriptionAppointment()!;
    const user = this.authService.currentUser()!;

    const meds: PrescriptionMedication[] = (val.medications || []).map((m: any) => ({
      drugName: m.drugName || '',
      dosage: m.dosage || '',
      frequency: m.frequency || '',
      duration: m.duration || '',
      instructions: m.instructions || ''
    }));

    const payload: Prescription = {
      appointmentId: app.id!,
      patientId: app.patientId,
      patientName: app.patientName,
      doctorId: user.id,
      doctorName: `Dr. ${user.firstName} ${user.lastName}`,
      notes: val.notes || '',
      medications: meds
    };

    this.prescriptionService.createPrescription(payload).subscribe({
      next: () => {
        this.issuingPrescription.set(false);
        this.activePrescriptionAppointment.set(null);
        this.prescriptionForm.reset();
        this.medicationsArray.clear();
        this.loadPrescriptions();
        alert('Prescription issued successfully.');
      },
      error: (err) => {
        this.issuingPrescription.set(false);
        alert(err.error?.message || 'Failed to issue prescription.');
      }
    });
  }

  initiateReport(appointment: Appointment): void {
    this.activeBillingAppointment.set(null);
    this.activePrescriptionAppointment.set(null);
    this.activeReportAppointment.set(appointment);
    this.reportForm.reset();
    this.uploadedFileUrl.set('');
    this.selectedFile = null;
  }

  cancelReport(): void {
    this.activeReportAppointment.set(null);
    this.reportForm.reset();
    this.uploadedFileUrl.set('');
    this.selectedFile = null;
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      this.uploadingFile.set(true);
      
      this.reportService.uploadFile(file).subscribe({
        next: (res) => {
          this.uploadingFile.set(false);
          this.uploadedFileUrl.set(res.url);
        },
        error: (err) => {
          this.uploadingFile.set(false);
          alert('File upload failed.');
        }
      });
    }
  }

  onGenerateReport(): void {
    if (this.reportForm.invalid || !this.activeReportAppointment()) {
      this.reportForm.markAllAsTouched();
      return;
    }

    this.generatingReport.set(true);
    const val = this.reportForm.value;
    const app = this.activeReportAppointment()!;
    const user = this.authService.currentUser()!;

    const payload: MedicalReport = {
      appointmentId: app.id!,
      patientId: app.patientId,
      patientName: app.patientName,
      doctorId: user.id,
      doctorName: `Dr. ${user.firstName} ${user.lastName}`,
      title: val.title || '',
      description: val.description || '',
      fileUrl: this.uploadedFileUrl()
    };

    this.reportService.createReport(payload).subscribe({
      next: () => {
        this.generatingReport.set(false);
        this.activeReportAppointment.set(null);
        this.reportForm.reset();
        this.uploadedFileUrl.set('');
        this.loadReports();
        alert('Medical report created successfully.');
      },
      error: (err) => {
        this.generatingReport.set(false);
        alert(err.error?.message || 'Failed to create report.');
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

  getClaimControl(name: string): FormControl {
    return this.claimForm.get(name) as FormControl;
  }

  loadClaims(): void {
    this.loadingClaims.set(true);
    this.claimService.getAllClaims().subscribe({
      next: (data) => {
        this.claims.set(data);
        this.loadingClaims.set(false);
      },
      error: () => this.loadingClaims.set(false)
    });
  }

  loadGuidelines(): void {
    this.loadingGuidelines.set(true);
    this.drugService.getNccnGuidelines().subscribe({
      next: (data) => {
        this.nccnGuidelines.set(data);
        this.loadingGuidelines.set(false);
      },
      error: () => this.loadingGuidelines.set(false)
    });
  }

  loadPayers(): void {
    this.payerService.getAllPayers().subscribe({
      next: (data) => this.payers.set(data)
    });
  }

  loadDrugs(): void {
    this.drugService.getAllDrugs().subscribe({
      next: (data) => this.drugs.set(data)
    });
  }

  loadPatients(): void {
    this.patientService.getAllPatients().subscribe({
      next: (data) => this.patients.set(data)
    });
  }

  onSubmitClaim(): void {
    if (this.claimForm.invalid) {
      this.claimForm.markAllAsTouched();
      return;
    }

    this.submittingClaim.set(true);
    const val = this.claimForm.value;
    const user = this.authService.currentUser()!;
    
    // Find patient name
    const patientObj = this.patients().find(p => p.id === val.patientId);
    const patientName = patientObj ? `${patientObj.firstName} ${patientObj.lastName}` : 'Unknown Patient';

    // Find drug details
    const drugObj = this.drugs().find(d => d.id === val.drugId);
    const drugName = drugObj ? drugObj.name : 'Unknown Drug';
    const drugCode = drugObj ? drugObj.code : '';
    const isOncology = drugObj ? drugObj.isOncology : false;

    // Find payer details
    const payerObj = this.payers().find(p => p.id === val.payerId);
    const payerName = payerObj ? payerObj.name : 'Unknown Payer';

    const submission: ClaimSubmission = {
      patientId: val.patientId || '',
      patientName: patientName,
      doctorId: user.id,
      doctorName: `Dr. ${user.firstName} ${user.lastName}`,
      diagnosis: val.diagnosis || '',
      cancerStage: val.cancerStage || 'N/A',
      drugId: val.drugId || '',
      drugName: drugName,
      drugCode: drugCode,
      payerId: val.payerId || '',
      payerName: payerName,
      totalAmount: val.totalAmount || 0,
      isOncology: isOncology
    };

    this.claimService.submitClaim(submission).subscribe({
      next: (res) => {
        this.submittingClaim.set(false);
        this.claimForm.reset({ totalAmount: 100, cancerStage: 'N/A' });
        this.loadClaims();
        alert(`Claim Adjudication Result:\nStatus: ${res.status}\nCovered: $${res.coverageAmount}\nCopay: $${res.copayAmount}\nReason: ${res.adjudicationReason}`);
      },
      error: (err) => {
        this.submittingClaim.set(false);
        alert(err.error?.message || 'Failed to submit claim.');
      }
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
