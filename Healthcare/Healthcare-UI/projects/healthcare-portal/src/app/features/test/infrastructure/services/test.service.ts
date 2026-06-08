import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TestModel } from '../../domain/models/test.model';

@Injectable({
  providedIn: 'root'
})
export class TestService {
  private http = inject(HttpClient);
  private apiUrl = '/api/test';

  getById(id: string): Observable<TestModel> {
    return this.http.get<TestModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: TestModel): Observable<TestModel> {
    return this.http.post<TestModel>(this.apiUrl, entity);
  }
}
