import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { NotificationModel } from '../../domain/models/notification.model';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private http = inject(HttpClient);
  private apiUrl = '/api/notification';

  getById(id: string): Observable<NotificationModel> {
    return this.http.get<NotificationModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: NotificationModel): Observable<NotificationModel> {
    return this.http.post<NotificationModel>(this.apiUrl, entity);
  }
}
