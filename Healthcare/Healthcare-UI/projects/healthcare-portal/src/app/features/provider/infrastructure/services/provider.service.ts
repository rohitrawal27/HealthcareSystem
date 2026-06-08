import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Specialty, Provider } from '../../domain/models/provider.model';

@Injectable({
  providedIn: 'root'
})
export class ProviderService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'https://localhost:5001/api/patients'; // Matches old endpoint mapping

  getSpecialties(): Observable<Specialty[]> {
    return this.http.get<Specialty[]>(`${this.apiUrl}/specialties`);
  }

  createSpecialty(specialty: Specialty): Observable<Specialty> {
    return this.http.post<Specialty>(`${this.apiUrl}/specialties`, specialty);
  }

  getDoctors(specialtyId?: string): Observable<Provider[]> {
    const url = specialtyId ? `${this.apiUrl}/doctors?specialtyId=${specialtyId}` : `${this.apiUrl}/doctors`;
    return this.http.get<Provider[]>(url);
  }

  getDoctorById(id: string): Observable<Provider> {
    return this.http.get<Provider>(`${this.apiUrl}/doctors/${id}`);
  }

  upsertDoctor(doctor: Provider): Observable<Provider> {
    return this.http.post<Provider>(`${this.apiUrl}/doctors`, doctor);
  }
}
