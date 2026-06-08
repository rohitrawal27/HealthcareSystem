import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface MedicalReport {
  id?: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  title: string;
  description: string;
  fileUrl: string;
  dateCreated?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private readonly apiUrl = 'https://localhost:5001/api/reports';

  constructor(private http: HttpClient) {}

  createReport(report: MedicalReport): Observable<MedicalReport> {
    return this.http.post<MedicalReport>(this.apiUrl, report);
  }

  getPatientReports(patientId: string): Observable<MedicalReport[]> {
    return this.http.get<MedicalReport[]>(`${this.apiUrl}/patient/${patientId}`);
  }

  getDoctorReports(doctorId: string): Observable<MedicalReport[]> {
    return this.http.get<MedicalReport[]>(`${this.apiUrl}/doctor/${doctorId}`);
  }

  getReportDetails(id: string): Observable<MedicalReport> {
    return this.http.get<MedicalReport>(`${this.apiUrl}/${id}`);
  }

  uploadFile(file: File): Observable<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string }>(`${this.apiUrl}/upload`, formData);
  }
}
