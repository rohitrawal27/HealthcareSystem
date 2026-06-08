import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ReportingModel } from '../../domain/models/reporting.model';

@Injectable({
  providedIn: 'root'
})
export class ReportingService {
  private http = inject(HttpClient);
  private apiUrl = '/api/reporting';

  getById(id: string): Observable<ReportingModel> {
    return this.http.get<ReportingModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: ReportingModel): Observable<ReportingModel> {
    return this.http.post<ReportingModel>(this.apiUrl, entity);
  }
}
