import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  API,
  Beneficiary,
  CreateBeneficiaryRequest,
  Data,
  UpdateBeneficiaryRequest,
} from '../../core/api/models';

@Injectable({ providedIn: 'root' })
export class BeneficiariesApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API}/beneficiaries`;

  async list(): Promise<Beneficiary[]> {
    return (await firstValueFrom(this.http.get<Data<Beneficiary[]>>(this.url))).data;
  }

  async get(id: string): Promise<Beneficiary> {
    return (await firstValueFrom(this.http.get<Data<Beneficiary>>(`${this.url}/${id}`))).data;
  }

  async create(request: CreateBeneficiaryRequest): Promise<Beneficiary> {
    return (await firstValueFrom(this.http.post<Data<Beneficiary>>(this.url, request))).data;
  }

  async update(id: string, changes: UpdateBeneficiaryRequest): Promise<Beneficiary> {
    return (await firstValueFrom(this.http.patch<Data<Beneficiary>>(`${this.url}/${id}`, changes)))
      .data;
  }

  delete(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.url}/${id}`));
  }
}
