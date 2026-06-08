import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ETLModel } from '../../domain/models/etl.model';

@Injectable({
  providedIn: 'root'
})
export class ETLService {
  private http = inject(HttpClient);
  private apiUrl = '/api/etl';

  getById(id: string): Observable<ETLModel> {
    return this.http.get<ETLModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: ETLModel): Observable<ETLModel> {
    return this.http.post<ETLModel>(this.apiUrl, entity);
  }
}
