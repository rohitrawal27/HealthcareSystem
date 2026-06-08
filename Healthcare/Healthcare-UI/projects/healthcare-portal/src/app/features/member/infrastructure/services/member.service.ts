import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Member } from '../../domain/models/member.model';

@Injectable({
  providedIn: 'root'
})
export class MemberService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'https://localhost:5001/api/patients/patients';

  getById(id: string): Observable<Member> {
    return this.http.get<Member>(`${this.apiUrl}/${id}`);
  }

  upsert(member: Member): Observable<Member> {
    return this.http.post<Member>(this.apiUrl, member);
  }
}
