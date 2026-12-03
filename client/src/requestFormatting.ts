import type { RequestDetail } from './inboxApi';

export function formatRequestBody(
  body: RequestDetail['body'],
  encoding: RequestDetail['bodyEncoding'],
) {
  if (body === null || encoding !== 'utf8') return body;

  try {
    const value: unknown = JSON.parse(body);
    return JSON.stringify(value, null, 2);
  } catch {
    return body;
  }
}

const bytesPerUnit = 1024;
const sizeUnits = ['KB', 'MB', 'GB', 'TB'];

export function formatSize(bytes: number) {
  if (bytes < bytesPerUnit) return `${bytes} B`;

  let size = bytes;
  for (const unit of sizeUnits) {
    size /= bytesPerUnit;
    if (size < bytesPerUnit) return `${size.toFixed(1)} ${unit}`;
  }

  return `${(size / bytesPerUnit).toFixed(1)} PB`;
}

const relativeTime = new Intl.RelativeTimeFormat(undefined, { numeric: 'always' });
const timeUnits = [
  { unit: 'day', seconds: 86_400 },
  { unit: 'hour', seconds: 3_600 },
  { unit: 'minute', seconds: 60 },
] as const;

export function formatRelativeTime(timestamp: string, now: number) {
  const seconds = (Date.parse(timestamp) - now) / 1000;
  if (!Number.isFinite(seconds)) return '—';

  for (const { unit, seconds: unitSeconds } of timeUnits) {
    if (Math.abs(seconds) >= unitSeconds) {
      return relativeTime.format(Math.trunc(seconds / unitSeconds), unit);
    }
  }

  return relativeTime.format(Math.trunc(seconds), 'second');
}
