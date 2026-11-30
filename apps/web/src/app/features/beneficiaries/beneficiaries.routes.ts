import { Routes } from '@angular/router';

export const BENEFICIARIES_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'titles.beneficiaries',
    loadComponent: () => import('./beneficiaries-list.page').then((m) => m.BeneficiariesListPage),
  },
  {
    path: 'new',
    title: 'titles.beneficiaryNew',
    loadComponent: () => import('./beneficiary-form.page').then((m) => m.BeneficiaryFormPage),
  },
  {
    path: ':id',
    title: 'titles.beneficiaryEdit',
    loadComponent: () => import('./beneficiary-form.page').then((m) => m.BeneficiaryFormPage),
  },
];
