import { describe, expect, it } from 'vitest';
import { canReadCvInBrowser } from '../src/lib/cvText';

describe('canReadCvInBrowser', () => {
  it('allows plain text and markdown CV files for browser reading', () => {
    expect(canReadCvInBrowser('cv.txt')).toBe(true);
    expect(canReadCvInBrowser('cv.md')).toBe(true);
  });

  it('does not pretend browser can directly parse PDF/DOC files in this MVP', () => {
    expect(canReadCvInBrowser('cv.pdf')).toBe(false);
    expect(canReadCvInBrowser('cv.docx')).toBe(false);
  });
});
