import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ClaimModel } from '../../domain/models/claim.model';

@Injectable({
  providedIn: 'root'
})
export class ClaimService {
  private http = inject(HttpClient);
  private apiUrl = '/api/claim';

  getById(id: string): Observable<ClaimModel> {
    return this.http.get<ClaimModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: ClaimModel): Observable<ClaimModel> {
    return this.http.post<ClaimModel>(this.apiUrl, entity);
  }
}
