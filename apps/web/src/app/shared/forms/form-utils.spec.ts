import { FormControl, FormGroup } from '@angular/forms';
import {
  birthDateValidator,
  emailValidators,
  newPasswordValidators,
  readyToSubmit,
  todayIso,
} from './form-utils';

describe('readyToSubmit', () => {
  function setup() {
    const form = new FormGroup({
      email: new FormControl('', { nonNullable: true, validators: emailValidators }),
      password: new FormControl('', { nonNullable: true, validators: newPasswordValidators }),
    });
    const element = document.createElement('form');
    element.innerHTML = `<input name="email" class="ng-valid" /><input name="password" class="ng-invalid" />`;
    document.body.append(element);
    return { form, element };
  }

  it('accepts a valid form', () => {
    const { form, element } = setup();
    form.setValue({ email: 'amina@example.test', password: 'long enough password' });
    expect(readyToSubmit(form, element)).toBe(true);
  });

  it('reveals the errors and focuses the first invalid field', () => {
    const { form, element } = setup();
    form.controls.email.setValue('amina@example.test');

    expect(readyToSubmit(form, element)).toBe(false);
    expect(form.controls.password.touched).toBe(true);
    expect(document.activeElement).toBe(element.querySelector('[name=password]'));
  });

  it('applies the same password length rule as the API', () => {
    const control = new FormControl('123456789', {
      nonNullable: true,
      validators: newPasswordValidators,
    });
    expect(control.errors).toHaveProperty('minlength');
    control.setValue('1234567890');
    expect(control.valid).toBe(true);
  });
});

describe('birthDateValidator', () => {
  const check = (value: string) =>
    birthDateValidator(new FormControl(value, { nonNullable: true }));

  it('accepts an empty value, since the date is optional', () => {
    expect(check('')).toBeNull();
  });

  it('accepts dates from 1900 up to today', () => {
    expect(check('1900-01-01')).toBeNull();
    expect(check('2016-04-21')).toBeNull();
    expect(check(todayIso())).toBeNull();
  });

  it('rejects future and too old dates', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(check(todayIso(tomorrow))).toEqual({ birthDate: true });
    expect(check('1899-12-31')).toEqual({ birthDate: true });
    expect(check('not a date')).toEqual({ birthDate: true });
  });
});

describe('todayIso', () => {
  it('formats the local calendar date as YYYY-MM-DD', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});
