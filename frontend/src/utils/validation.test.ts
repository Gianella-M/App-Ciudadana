import { describe, it, expect } from 'vitest';
import { validateEmail, validatePassword, validateCoordinates } from './validation';

describe('validation utils', () => {
  it('validateEmail should return true for valid email', () => {
    expect(validateEmail('test@example.com')).toBe(true);
  });

  it('validateEmail should return false for invalid email', () => {
    expect(validateEmail('invalid-email')).toBe(false);
  });

  it('validatePassword should return true for password length >= 6', () => {
    expect(validatePassword('123456')).toBe(true);
  });

  it('validatePassword should return false for password length < 6', () => {
    expect(validatePassword('123')).toBe(false);
  });

  it('validateCoordinates should return true for valid coordinates', () => {
    expect(validateCoordinates(0, 0)).toBe(true);
  });

  it('validateCoordinates should return false for invalid coordinates', () => {
    expect(validateCoordinates(91, 0)).toBe(false);
  });
});
