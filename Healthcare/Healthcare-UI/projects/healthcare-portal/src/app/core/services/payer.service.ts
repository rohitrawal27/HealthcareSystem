import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Payer {
  id: string;
  code: string;
  name: string;
  contactNumber: string;
  email: string;
}

@Injectable({
  providedIn: 'root'
})
export class PayerService {
  private readonly apiUrl = 'https://localhost:5001/api/payers';

  constructor(private http: HttpClient) {}

  getAllPayers(): Observable<Payer[]> {
    return this.http.get<Payer[]>(this.apiUrl);
  }

  getPayerById(id: string): Observable<Payer> {
    return this.http.get<Payer>(`${this.apiUrl}/${id}`);
  }
}
