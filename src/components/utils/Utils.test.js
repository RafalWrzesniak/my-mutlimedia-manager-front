import { formatDate, todayIsoDate } from './Utils';

describe('formatDate', () => {
  it.each([
    ['2022-09-28', '28.09.2022'],
    ['2000-01-01', '01.01.2000'],
    ['1999-12-31', '31.12.1999'],
    ['2024-02-29', '29.02.2024'],
    ['2023-10-23T18:13:23.3915091', '23.10.2023'],
  ])('formats %s as %s regardless of timezone', (input, expected) => {
    expect(formatDate(input)).toBe(expected);
  });

  it('returns "Invalid date" for null and unparsable values', () => {
    expect(formatDate(null)).toBe('Invalid date');
    expect(formatDate('not a date')).toBe('Invalid date');
  });

  it('formats today when called without a date', () => {
    const [year, month, day] = todayIsoDate().split('-');
    expect(formatDate(undefined)).toBe(`${day}.${month}.${year}`);
  });
});

describe('todayIsoDate', () => {
  it('returns the local date as YYYY-MM-DD', () => {
    const now = new Date();
    expect(todayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(todayIsoDate()).toBe(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    );
  });
});
