import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PayerModel } from '../../domain/models/payer.model';

@Injectable({
  providedIn: 'root'
})
export class PayerService {
  private http = inject(HttpClient);
  private apiUrl = '/api/payer';

  getById(id: string): Observable<PayerModel> {
    return this.http.get<PayerModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: PayerModel): Observable<PayerModel> {
    return this.http.post<PayerModel>(this.apiUrl, entity);
  }
}
