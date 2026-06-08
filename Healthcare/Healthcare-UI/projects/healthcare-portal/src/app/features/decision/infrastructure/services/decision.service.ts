import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DecisionModel } from '../../domain/models/decision.model';

@Injectable({
  providedIn: 'root'
})
export class DecisionService {
  private http = inject(HttpClient);
  private apiUrl = '/api/decision';

  getById(id: string): Observable<DecisionModel> {
    return this.http.get<DecisionModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: DecisionModel): Observable<DecisionModel> {
    return this.http.post<DecisionModel>(this.apiUrl, entity);
  }
}
