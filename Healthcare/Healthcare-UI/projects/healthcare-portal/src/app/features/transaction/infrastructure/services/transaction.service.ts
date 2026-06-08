import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TransactionModel } from '../../domain/models/transaction.model';

@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  private http = inject(HttpClient);
  private apiUrl = '/api/transaction';

  getById(id: string): Observable<TransactionModel> {
    return this.http.get<TransactionModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: TransactionModel): Observable<TransactionModel> {
    return this.http.post<TransactionModel>(this.apiUrl, entity);
  }
}
