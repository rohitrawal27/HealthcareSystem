import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DocumentsModel } from '../../domain/models/documents.model';

@Injectable({
  providedIn: 'root'
})
export class DocumentsService {
  private http = inject(HttpClient);
  private apiUrl = '/api/documents';

  getById(id: string): Observable<DocumentsModel> {
    return this.http.get<DocumentsModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: DocumentsModel): Observable<DocumentsModel> {
    return this.http.post<DocumentsModel>(this.apiUrl, entity);
  }
}
