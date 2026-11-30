import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { errorCode } from '../../core/api/api-error';
import { Beneficiary } from '../../core/api/models';
import { FieldErrorPipe } from '../../shared/forms/field-error.pipe';
import {
  birthDateValidator,
  nameValidators,
  readyToSubmit,
  todayIso,
} from '../../shared/forms/form-utils';
import { Alert } from '../../shared/ui/alert';
import { ConfirmDialog, ConfirmDialogData } from '../../shared/ui/confirm-dialog';
import { LocalDatePipe } from '../../shared/ui/local-date.pipe';
import { PageHeading } from '../../shared/ui/page-heading';
import { BeneficiariesApiService } from './beneficiaries-api.service';
import { BeneficiaryNoticeState } from './notice';

type Outcome = { kind: 'success' } | { kind: 'error'; code: string } | null;

/** Adds a person (route `new`) or shows and edits one (route `:id`). */
@Component({
  selector: 'app-beneficiary-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslocoDirective,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    PageHeading,
    Alert,
    FieldErrorPipe,
    LocalDatePipe,
  ],
  template: `
    <div class="narrow stack" *transloco="let t">
      <p>
        <a routerLink="/beneficiaries">{{ t('beneficiaries.back') }}</a>
      </p>

      @if (isNew()) {
        <app-page-heading>{{ t('beneficiaries.newTitle') }}</app-page-heading>
        <p>{{ t('beneficiaries.newIntro') }}</p>
      } @else if (beneficiary(); as b) {
        <app-page-heading>{{ b.firstName }} {{ b.lastName }}</app-page-heading>
      } @else if (loadError(); as code) {
        <app-page-heading>{{ t('titles.beneficiaryEdit') }}</app-page-heading>
        <app-alert kind="error">{{ t('errors.' + code) }}</app-alert>
      } @else {
        <p role="status">{{ t('common.loading') }}</p>
      }

      @if (outcome(); as o) {
        @if (o.kind === 'success') {
          <app-alert kind="success">{{ t('beneficiaries.saved') }}</app-alert>
        } @else {
          <app-alert kind="error">{{ t('errors.' + o.code) }}</app-alert>
        }
      }

      @if (isNew() || canManage()) {
        <form
          class="form"
          [formGroup]="form"
          #formElement
          (ngSubmit)="save(formElement)"
          novalidate
        >
          <!-- autocomplete="off": these are someone else's details, not the signed-in user's. -->
          <mat-form-field appearance="outline">
            <mat-label>{{ t('fields.firstName') }}</mat-label>
            <input matInput formControlName="firstName" autocomplete="off" required />
            <mat-error>{{ form.controls.firstName.errors | fieldError }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ t('fields.lastName') }}</mat-label>
            <input matInput formControlName="lastName" autocomplete="off" required />
            <mat-error>{{ form.controls.lastName.errors | fieldError }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ t('beneficiaries.birthDate') }}</mat-label>
            <input
              matInput
              type="date"
              formControlName="birthDate"
              autocomplete="off"
              min="1900-01-01"
              [max]="today"
            />
            <mat-hint>{{ t('beneficiaries.birthDateHint') }}</mat-hint>
            <mat-error>{{ form.controls.birthDate.errors | fieldError }}</mat-error>
          </mat-form-field>
          <div class="form-actions">
            <button matButton="filled" type="submit">
              {{ isNew() ? t('beneficiaries.create') : t('common.save') }}
            </button>
          </div>
        </form>
      } @else if (beneficiary(); as b) {
        <!-- A caregiver who may view but not manage this person. -->
        <dl>
          <dt>{{ t('beneficiaries.birthDate') }}</dt>
          <dd>{{ b.birthDate ? (b.birthDate | localDate) : t('beneficiaries.notGiven') }}</dd>
        </dl>
        <app-alert kind="info">{{ t('beneficiaries.viewOnly') }}</app-alert>
      }

      @if (canManage()) {
        <section class="stack danger" aria-labelledby="delete-title">
          <h2 id="delete-title">{{ t('beneficiaries.delete.title') }}</h2>
          <p>{{ t('beneficiaries.delete.intro') }}</p>
          @if (deleteError(); as code) {
            <app-alert kind="error">{{ t('errors.' + code) }}</app-alert>
          }
          <div>
            <button matButton="outlined" type="button" class="danger-button" (click)="delete()">
              {{ t('beneficiaries.delete.submit') }}
            </button>
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    section {
      margin-block-start: 2.5rem;
      padding-block-start: 1.5rem;
      border-block-start: 1px solid var(--ic-border);
    }
    dl {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 0.5rem 1.5rem;
      margin: 0;
    }
    dt {
      font-weight: 600;
    }
    dd {
      margin: 0;
    }
    .danger-button {
      --mat-button-outlined-label-text-color: var(--ic-error-text);
      --mat-button-outlined-outline-color: var(--ic-error-text);
    }
  `,
})
export class BeneficiaryFormPage implements OnInit {
  private readonly api = inject(BeneficiariesApiService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly transloco = inject(TranslocoService);

  /** Route parameter, bound by the router; absent on the `new` route. */
  readonly id = input<string>();

  protected readonly today = todayIso();
  protected readonly form = inject(NonNullableFormBuilder).group({
    firstName: ['', nameValidators],
    lastName: ['', nameValidators],
    birthDate: ['', birthDateValidator],
  });

  protected readonly beneficiary = signal<Beneficiary | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly outcome = signal<Outcome>(null);
  protected readonly deleteError = signal<string | null>(null);
  protected readonly isNew = computed(() => !this.id());
  protected readonly canManage = computed(
    () => this.beneficiary()?.scopes.includes('MANAGE') ?? false,
  );

  async ngOnInit(): Promise<void> {
    const id = this.id();
    if (!id) return;
    try {
      this.show(await this.api.get(id));
    } catch (error) {
      this.loadError.set(errorCode(error));
    }
  }

  protected async save(formElement: HTMLFormElement): Promise<void> {
    this.outcome.set(null);
    if (!readyToSubmit(this.form, formElement)) return;

    const { firstName, lastName, birthDate } = this.form.getRawValue();
    const request = { firstName, lastName, birthDate: birthDate || null };
    try {
      const current = this.beneficiary();
      if (current) {
        this.show(await this.api.update(current.id, request));
        this.outcome.set({ kind: 'success' });
      } else {
        await this.api.create(request);
        const state: BeneficiaryNoticeState = { beneficiaryNotice: 'created' };
        await this.router.navigateByUrl('/beneficiaries', { state });
      }
    } catch (error) {
      this.outcome.set({ kind: 'error', code: errorCode(error) });
    }
  }

  protected async delete(): Promise<void> {
    const person = this.beneficiary();
    if (!person) return;
    this.deleteError.set(null);

    const data: ConfirmDialogData = {
      title: this.transloco.translate('beneficiaries.delete.confirmTitle'),
      message: this.transloco.translate('beneficiaries.delete.confirmMessage', {
        name: `${person.firstName} ${person.lastName}`,
      }),
      confirmLabel: this.transloco.translate('beneficiaries.delete.submit'),
      cancelLabel: this.transloco.translate('common.cancel'),
    };
    const confirmed = await firstValueFrom(this.dialog.open(ConfirmDialog, { data }).afterClosed());
    if (!confirmed) return;

    try {
      await this.api.delete(person.id);
      const state: BeneficiaryNoticeState = { beneficiaryNotice: 'deleted' };
      await this.router.navigateByUrl('/beneficiaries', { state });
    } catch (error) {
      this.deleteError.set(errorCode(error));
    }
  }

  private show(beneficiary: Beneficiary): void {
    this.beneficiary.set(beneficiary);
    this.form.setValue({
      firstName: beneficiary.firstName,
      lastName: beneficiary.lastName,
      birthDate: beneficiary.birthDate ?? '',
    });
  }
}
