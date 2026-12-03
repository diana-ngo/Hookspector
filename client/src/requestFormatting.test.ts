import { describe, expect, it } from 'vitest';
import { formatRequestBody } from './requestFormatting';

describe('formatRequestBody', () => {
  it('indents valid UTF-8 JSON', () => {
    expect(formatRequestBody('{"event":"payment.completed"}', 'utf8')).toBe(
      '{\n  "event": "payment.completed"\n}',
    );
  });

  it.each([' leading text\n', '{"incomplete":', '<event />', '<strong>captured</strong>', ''])(
    'preserves UTF-8 content that is not JSON (%j)',
    (body) => {
      expect(formatRequestBody(body, 'utf8')).toBe(body);
    },
  );

  it('preserves Base64 as encoded text', () => {
    expect(formatRequestBody('AAEC/w==', 'base64')).toBe('AAEC/w==');
  });

  it('preserves the null sentinel for an absent body', () => {
    expect(formatRequestBody(null, null)).toBeNull();
  });
});
