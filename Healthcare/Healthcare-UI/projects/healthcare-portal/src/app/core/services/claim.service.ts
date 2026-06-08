import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Claim {
  id?: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  diagnosis: string;
  cancerStage: string;
  drugId: string;
  drugName: string;
  drugCode: string;
  payerId: string;
  payerName: string;
  totalAmount: number;
  coverageAmount?: number;
  copayAmount?: number;
  status?: string; // Submitted, Approved, Denied, Rejected
  submittedAt?: string;
  adjudicatedAt?: string;
  adjudicationReason?: string;
}

export interface ClaimSubmission {
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  diagnosis: string;
  cancerStage: string;
  drugId: string;
  drugName: string;
  drugCode: string;
  payerId: string;
  payerName: string;
  totalAmount: number;
  isOncology: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ClaimService {
  private readonly apiUrl = 'https://localhost:5001/api/claims';

  constructor(private http: HttpClient) {}

  getAllClaims(): Observable<Claim[]> {
    return this.http.get<Claim[]>(this.apiUrl);
  }

  getClaimById(id: string): Observable<Claim> {
    return this.http.get<Claim>(`${this.apiUrl}/${id}`);
  }

  submitClaim(submission: ClaimSubmission): Observable<Claim> {
    return this.http.post<Claim>(this.apiUrl, submission);
  }
}
