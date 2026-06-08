import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Invoice {
  id?: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  amount: number;
  status?: string; // Unpaid, Paid, Cancelled
  notes: string;
  createdAt?: string;
  paidAt?: string;
}

export interface Payment {
  cardNumber: string;
  cardHolderName: string;
  expiryDate: string;
  cvv: string;
}

@Injectable({
  providedIn: 'root'
})
export class BillingService {
  private readonly apiUrl = 'https://localhost:5001/api/billing/invoices';

  constructor(private http: HttpClient) {}

  createInvoice(invoice: Invoice): Observable<Invoice> {
    return this.http.post<Invoice>(this.apiUrl, invoice);
  }

  getPatientInvoices(patientId: string): Observable<Invoice[]> {
    return this.http.get<Invoice[]>(`${this.apiUrl}/patient/${patientId}`);
  }

  getDoctorInvoices(doctorId: string): Observable<Invoice[]> {
    return this.http.get<Invoice[]>(`${this.apiUrl}/doctor/${doctorId}`);
  }

  payInvoice(id: string, payment: Payment): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/pay`, payment);
  }
}
