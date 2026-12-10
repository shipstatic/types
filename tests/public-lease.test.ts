import { describe, expect, it } from 'vitest';
import { formatLastDay, publicDeploymentExpiry } from '../src/index';

/** Unix seconds of an ISO instant, so every expectation reads as a date. */
const at = (iso: string) => Date.parse(iso) / 1_000;

describe('publicDeploymentExpiry', () => {
  it.each([
    // An upload in London on the morning of the 10th is promised the 13th,
    // which ends Anywhere on Earth at noon UTC on the 14th.
    ['a morning upload', '2026-12-10T09:00:00Z', '2026-12-14T12:00:00Z'],
    ['the first second of a date', '2026-12-10T00:00:00Z', '2026-12-14T12:00:00Z'],
    ['the last second of a date', '2026-12-10T23:59:59Z', '2026-12-14T12:00:00Z'],
    ['the next date', '2026-12-11T00:00:00Z', '2026-12-15T12:00:00Z'],
    ['across a year', '2026-12-29T18:00:00Z', '2027-01-02T12:00:00Z'],
    ['onto a leap day', '2028-02-26T10:00:00Z', '2028-03-01T12:00:00Z'],
  ])('%s: born %s, expires %s', (_case, created, expires) => {
    expect(publicDeploymentExpiry(at(created))).toBe(at(expires));
  });

  it('is unix seconds, as the wire carries them', () => {
    expect(publicDeploymentExpiry(1_796_893_200)).toBe(1_797_249_600);
  });

  it('lasts three and a half to four and a half days', () => {
    const HOUR = 3_600;
    expect(publicDeploymentExpiry(at('2026-12-10T23:59:59Z')) - at('2026-12-10T23:59:59Z')).toBe(
      84 * HOUR + 1,
    );
    expect(publicDeploymentExpiry(at('2026-12-10T00:00:00Z')) - at('2026-12-10T00:00:00Z')).toBe(
      108 * HOUR,
    );
  });
});

describe('formatLastDay', () => {
  it.each([
    ['2026-12-14T12:00:00Z', '13 December'],
    ['2026-12-15T12:00:00Z', '14 December'],
    ['2027-01-02T12:00:00Z', '1 January'],
    ['2028-03-01T12:00:00Z', '29 February'],
    ['2026-07-01T12:00:00Z', '30 June'],
  ])('a lease ending %s names %s', (expires, day) => {
    expect(formatLastDay(at(expires))).toBe(day);
  });

  // The promise the date makes: at every moment of that calendar day, in the
  // earliest zone on Earth and in the latest, the deployment is still up.
  it('names a day that is whole inside the lease in every time zone', () => {
    const expires = at('2026-12-14T12:00:00Z');
    const created = at('2026-12-10T23:59:59Z');
    // 13 December begins first at UTC+14 and ends last at UTC-12.
    expect(at('2026-12-13T00:00:00+14:00')).toBeGreaterThan(created);
    expect(at('2026-12-14T00:00:00-12:00')).toBe(expires);
  });
});
