import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ProtocolModel } from '../../domain/models/protocol.model';

@Injectable({
  providedIn: 'root'
})
export class ProtocolService {
  private http = inject(HttpClient);
  private apiUrl = '/api/protocol';

  getById(id: string): Observable<ProtocolModel> {
    return this.http.get<ProtocolModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: ProtocolModel): Observable<ProtocolModel> {
    return this.http.post<ProtocolModel>(this.apiUrl, entity);
  }
}
