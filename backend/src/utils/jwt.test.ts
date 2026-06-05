import { describe, it, expect, vi } from 'vitest';
import { generateToken, verifyToken, JWTPayload } from './jwt';
import { UserRole } from '@prisma/client';

// Mock config
vi.mock('../config', () => ({
  config: {
    jwtSecret: 'test-secret',
    jwtExpiresIn: '1h',
  },
}));

describe('jwt utils', () => {
  it('should generate and verify token', () => {
    const payload: JWTPayload = {
      userId: '1',
      email: 'test@example.com',
      role: 'USER' as UserRole,
    };

    const token = generateToken(payload);
    expect(token).toBeDefined();

    const decoded = verifyToken(token);
    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.role).toBe(payload.role);
  });
});
