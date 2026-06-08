import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { LetterModel } from '../../domain/models/letter.model';

@Injectable({
  providedIn: 'root'
})
export class LetterService {
  private http = inject(HttpClient);
  private apiUrl = '/api/letter';

  getById(id: string): Observable<LetterModel> {
    return this.http.get<LetterModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: LetterModel): Observable<LetterModel> {
    return this.http.post<LetterModel>(this.apiUrl, entity);
  }
}
