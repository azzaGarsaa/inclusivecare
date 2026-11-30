import { isPastCalendarDate } from './birth-date.field.js';

describe('isPastCalendarDate', () => {
  const today = new Date('2026-11-26T10:00:00Z');

  it('accepts real past dates and today', () => {
    expect(isPastCalendarDate('2016-04-21', today)).toBe(true);
    expect(isPastCalendarDate('2024-02-29', today)).toBe(true);
    expect(isPastCalendarDate('2026-11-26', today)).toBe(true);
    expect(isPastCalendarDate('1900-01-01', today)).toBe(true);
  });

  it('rejects future, too old and impossible dates', () => {
    expect(isPastCalendarDate('2026-11-27', today)).toBe(false);
    expect(isPastCalendarDate('1899-12-31', today)).toBe(false);
    expect(isPastCalendarDate('2023-02-29', today)).toBe(false);
    expect(isPastCalendarDate('2023-13-01', today)).toBe(false);
  });

  it('rejects other formats and types', () => {
    expect(isPastCalendarDate('21/04/2016', today)).toBe(false);
    expect(isPastCalendarDate('2016-04-21T00:00:00Z', today)).toBe(false);
    expect(isPastCalendarDate(20160421, today)).toBe(false);
    expect(isPastCalendarDate(null, today)).toBe(false);
  });
});
