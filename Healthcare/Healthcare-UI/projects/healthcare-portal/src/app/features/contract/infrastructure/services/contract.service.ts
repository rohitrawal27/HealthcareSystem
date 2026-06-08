import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ContractModel } from '../../domain/models/contract.model';

@Injectable({
  providedIn: 'root'
})
export class ContractService {
  private http = inject(HttpClient);
  private apiUrl = '/api/contract';

  getById(id: string): Observable<ContractModel> {
    return this.http.get<ContractModel>(`${this.apiUrl}/${id}`);
  }

  save(entity: ContractModel): Observable<ContractModel> {
    return this.http.post<ContractModel>(this.apiUrl, entity);
  }
}
