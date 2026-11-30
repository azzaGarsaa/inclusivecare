import { AbstractControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';

/** The same limits the API enforces, so most mistakes are caught before a round trip. */
export const emailValidators = [Validators.required, Validators.email, Validators.maxLength(254)];
export const nameValidators = [Validators.required, Validators.maxLength(80)];
export const newPasswordValidators = [
  Validators.required,
  Validators.minLength(10),
  Validators.maxLength(128),
];
export const currentPasswordValidators = [Validators.required, Validators.maxLength(128)];

/** Today's date as YYYY-MM-DD in the user's time zone, the format of `<input type="date">`. */
export function todayIso(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/**
 * An optional date of birth: empty, or a YYYY-MM-DD date from 1900 up to today.
 * The API checks the same range against UTC; a day's difference at most.
 */
export function birthDateValidator(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value;
  if (!value) return null;
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '1900-01-01' && value <= todayIso();
  return valid ? null : { birthDate: true };
}

/**
 * Returns true when the form can be sent. Otherwise reveals every error and
 * moves focus to the first field that needs attention (WCAG 3.3.1), instead
 * of leaving the user to hunt for it.
 */
export function readyToSubmit(form: FormGroup, formElement: HTMLFormElement): boolean {
  if (form.valid) return true;
  form.markAllAsTouched();
  formElement
    .querySelector<HTMLElement>('input.ng-invalid, select.ng-invalid, textarea.ng-invalid')
    ?.focus();
  return false;
}
