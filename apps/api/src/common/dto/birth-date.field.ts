import { applyDecorators } from '@nestjs/common';
import { Matches, ValidateBy, ValidationArguments } from 'class-validator';

const EARLIEST = '1900-01-01';

/** True for a real calendar date written YYYY-MM-DD, from 1900 up to today (UTC). */
export function isPastCalendarDate(value: unknown, today = new Date()): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects dates that roll over, such as 2023-02-30.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  return value >= EARLIEST && value <= today.toISOString().slice(0, 10);
}

/** A date of birth: `YYYY-MM-DD`, not in the future. */
export const BirthDateField = () =>
  applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '$property must be a date written YYYY-MM-DD' }),
    ValidateBy({
      name: 'isPastCalendarDate',
      validator: {
        validate: (value: unknown) => isPastCalendarDate(value),
        defaultMessage: (args?: ValidationArguments) =>
          `${args?.property} must be a real date between ${EARLIEST} and today`,
      },
    }),
  );
