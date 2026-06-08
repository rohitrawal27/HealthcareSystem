import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PublicModel } from '../../domain/models/public.model';

@Injectable({
  providedIn: 'root'
})
export class PublicService {
  private http = inject(HttpClient);
  private apiUrl = '/api/public';

  getById(id: string): Observable<PublicModel> {
    return this.http.get<PublicModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: PublicModel): Observable<PublicModel> {
    return this.http.post<PublicModel>(this.apiUrl, entity);
  }
}
