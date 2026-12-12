import { randomBytes, randomInt } from 'crypto';

export function prefixedId(prefix: string): string {
  return `${prefix}_${randomBytes(8).toString('hex')}`;
}

export function tripCode(): string {
  return `MF-${randomInt(1000, 10000)}`;
}

export function otpCode(): string {
  return String(randomInt(100000, 1000000));
}
