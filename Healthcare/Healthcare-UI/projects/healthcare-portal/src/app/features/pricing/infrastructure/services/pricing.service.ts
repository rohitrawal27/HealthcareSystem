import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PricingModel } from '../../domain/models/pricing.model';

@Injectable({
  providedIn: 'root'
})
export class PricingService {
  private http = inject(HttpClient);
  private apiUrl = '/api/pricing';

  getById(id: string): Observable<PricingModel> {
    return this.http.get<PricingModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: PricingModel): Observable<PricingModel> {
    return this.http.post<PricingModel>(this.apiUrl, entity);
  }
}
