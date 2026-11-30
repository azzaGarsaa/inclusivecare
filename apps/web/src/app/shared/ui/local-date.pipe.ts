import { inject, Pipe, PipeTransform } from '@angular/core';
import { LanguageService } from '../../core/i18n/language.service';

/** Formats an ISO date in the interface language. Impure so it follows language changes. */
@Pipe({ name: 'localDate', pure: false })
export class LocalDatePipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(value: string | null | undefined, style: 'date' | 'datetime' = 'date'): string {
    if (!value) return '';
    // A calendar date (YYYY-MM-DD, e.g. a date of birth) has no time zone: format it as UTC
    // so it does not show as the previous day west of Greenwich.
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    return new Intl.DateTimeFormat(this.language.lang(), {
      dateStyle: 'medium',
      timeStyle: style === 'datetime' && !dateOnly ? 'short' : undefined,
      timeZone: dateOnly ? 'UTC' : undefined,
    }).format(new Date(value));
  }
}
