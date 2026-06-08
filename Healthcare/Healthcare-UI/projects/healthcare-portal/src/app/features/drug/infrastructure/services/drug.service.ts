import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DrugModel } from '../../domain/models/drug.model';

@Injectable({
  providedIn: 'root'
})
export class DrugService {
  private http = inject(HttpClient);
  private apiUrl = '/api/drug';

  getById(id: string): Observable<DrugModel> {
    return this.http.get<DrugModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: DrugModel): Observable<DrugModel> {
    return this.http.post<DrugModel>(this.apiUrl, entity);
  }
}
