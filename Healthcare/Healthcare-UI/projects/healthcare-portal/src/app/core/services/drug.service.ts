import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Drug {
  id: string;
  code: string;
  name: string;
  genericName: string;
  manufacturer: string;
  description: string;
  isOncology: boolean;
  unitPrice: number;
}

export interface NccnGuideline {
  id: string;
  diagnosis: string;
  stage: string;
  recommendedRegimen: string;
  notes: string;
  drugId: string;
  drug?: Drug;
}

@Injectable({
  providedIn: 'root'
})
export class DrugService {
  private readonly apiUrl = 'https://localhost:5001/api/drugs';

  constructor(private http: HttpClient) {}

  getAllDrugs(isOncology?: boolean): Observable<Drug[]> {
    let params: Record<string, string> = {};
    if (isOncology !== undefined) {
      params['isOncology'] = String(isOncology);
    }
    return this.http.get<Drug[]>(this.apiUrl, { params });
  }

  getDrugById(id: string): Observable<Drug> {
    return this.http.get<Drug>(`${this.apiUrl}/${id}`);
  }

  searchDrugs(query: string): Observable<Drug[]> {
    return this.http.get<Drug[]>(`${this.apiUrl}/search`, { params: { query } });
  }

  getNccnGuidelines(): Observable<NccnGuideline[]> {
    return this.http.get<NccnGuideline[]>(`${this.apiUrl}/nccn`);
  }
}
