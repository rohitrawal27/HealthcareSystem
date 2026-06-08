import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { WorkflowModel } from '../../domain/models/workflow.model';

@Injectable({
  providedIn: 'root'
})
export class WorkflowService {
  private http = inject(HttpClient);
  private apiUrl = '/api/workflow';

  getById(id: string): Observable<WorkflowModel> {
    return this.http.get<WorkflowModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: WorkflowModel): Observable<WorkflowModel> {
    return this.http.post<WorkflowModel>(this.apiUrl, entity);
  }
}
