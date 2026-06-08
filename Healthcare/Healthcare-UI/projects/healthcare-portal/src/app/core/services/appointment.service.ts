import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AppointmentSlot {
  id?: string;
  doctorId: string;
  doctorName: string;
  startTime: string;
  endTime: string;
  isBooked?: boolean;
}

export interface Appointment {
  id?: string;
  slotId: string;
  patientId: string;
  patientName: string;
  doctorId?: string;
  doctorName?: string;
  appointmentDate?: string;
  status?: string;
  notes: string;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AppointmentService {
  private readonly apiUrl = 'https://localhost:5001/api/appointments';

  constructor(private http: HttpClient) {}

  getAvailableSlots(doctorId?: string, start?: string, end?: string): Observable<AppointmentSlot[]> {
    let url = `${this.apiUrl}/slots/available`;
    const params: string[] = [];

    if (doctorId) params.push(`doctorId=${doctorId}`);
    if (start) params.push(`start=${start}`);
    if (end) params.push(`end=${end}`);

    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }

    return this.http.get<AppointmentSlot[]>(url);
  }

  getDoctorSlots(doctorId: string): Observable<AppointmentSlot[]> {
    return this.http.get<AppointmentSlot[]>(`${this.apiUrl}/slots/doctor/${doctorId}`);
  }

  createSlots(slots: AppointmentSlot[]): Observable<AppointmentSlot[]> {
    return this.http.post<AppointmentSlot[]>(`${this.apiUrl}/slots`, slots);
  }

  bookAppointment(appointment: Appointment): Observable<Appointment> {
    return this.http.post<Appointment>(this.apiUrl, appointment);
  }

  getPatientAppointments(patientId: string): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${this.apiUrl}/patient/${patientId}`);
  }

  getDoctorAppointments(doctorId: string): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${this.apiUrl}/doctor/${doctorId}`);
  }

  cancelAppointment(id: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/cancel`, {});
  }
}
