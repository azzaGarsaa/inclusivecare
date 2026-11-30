import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { errorCode } from '../../core/api/api-error';
import { Beneficiary } from '../../core/api/models';
import { Alert } from '../../shared/ui/alert';
import { LocalDatePipe } from '../../shared/ui/local-date.pipe';
import { PageHeading } from '../../shared/ui/page-heading';
import { BeneficiariesApiService } from './beneficiaries-api.service';
import { BeneficiaryNotice, BeneficiaryNoticeState } from './notice';

@Component({
  selector: 'app-beneficiaries-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslocoDirective, MatButtonModule, PageHeading, Alert, LocalDatePipe],
  template: `
    <div class="narrow stack" *transloco="let t">
      <app-page-heading>{{ t('beneficiaries.title') }}</app-page-heading>
      <p>{{ t('beneficiaries.intro') }}</p>

      @if (notice(); as n) {
        <app-alert kind="success">{{ t('beneficiaries.notice.' + n) }}</app-alert>
      }
      @if (error(); as code) {
        <app-alert kind="error">{{ t('errors.' + code) }}</app-alert>
      }

      <p>
        <a matButton="filled" routerLink="/beneficiaries/new">{{ t('beneficiaries.add') }}</a>
      </p>

      @if (beneficiaries(); as list) {
        @if (list.length === 0) {
          <p class="muted">{{ t('beneficiaries.empty') }}</p>
        } @else {
          <ul class="people">
            @for (person of list; track person.id) {
              <li class="card">
                <h2>
                  <a [routerLink]="['/beneficiaries', person.id]"
                    >{{ person.firstName }} {{ person.lastName }}</a
                  >
                </h2>
                @if (person.birthDate) {
                  <p>{{ t('beneficiaries.bornOn', { date: person.birthDate | localDate }) }}</p>
                }
              </li>
            }
          </ul>
        }
      } @else if (!error()) {
        <p role="status">{{ t('common.loading') }}</p>
      }
    </div>
  `,
  styles: `
    .people {
      display: grid;
      gap: 1rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .people h2 {
      font-size: 1.2rem;
      margin: 0;
    }
    .people p {
      margin: 0.5rem 0 0;
    }
  `,
})
export class BeneficiariesListPage {
  private readonly api = inject(BeneficiariesApiService);

  protected readonly beneficiaries = signal<Beneficiary[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<BeneficiaryNotice | null>(
    (inject(Router).currentNavigation()?.extras.state as BeneficiaryNoticeState | undefined)
      ?.beneficiaryNotice ?? null,
  );

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.beneficiaries.set(await this.api.list());
    } catch (error) {
      this.error.set(errorCode(error));
    }
  }
}
