import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'fs';
import { join } from 'path';

/**
 * Test suite for the Prisma schema `era` field on `FossilRecord`.
 *
 * WU1 acceptance criteria:
 *   1. The Prisma schema declares an `era Era?` field on the `FossilRecord` model.
 *   2. An `Era` enum is defined in the schema (referenced by the field).
 *   3. The Prisma generated client exposes an optional `era` field on `FossilRecord`.
 *   4. A Prisma migration `*_add_era_to_fossilrecord/migration.sql` exists and
 *      contains the correct CREATE TYPE + ALTER TABLE statements.
 *
 * These tests are structural: they assert the schema source, the generated
 * client surface, and the migration artifact — not runtime DB behavior.
 * They encode the design's type contract.
 */

const SCHEMA_PATH = join(__dirname, '..', 'prisma', 'schema.prisma');
const MIGRATIONS_DIR = join(__dirname, '..', 'prisma', 'migrations');
const PRISMA_GENERATED = join(
  __dirname,
  '..',
  'node_modules',
  '.prisma',
  'client',
  'index.d.ts',
);

function readSchema(): string {
  return readFileSync(SCHEMA_PATH, 'utf-8');
}

function extractModel(source: string, modelName: string): string {
  // Capture the `model Foo { ... }` block, balancing braces.
  const re = new RegExp(`model\\s+${modelName}\\s*\\{`, 'g');
  const match = re.exec(source);
  if (!match) {
    throw new Error(`Model ${modelName} not found in schema.prisma`);
  }
  const start = match.index + match[0].length;
  let depth = 1;
  let i = start;
  while (i < source.length && depth > 0) {
    const ch = source[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  return source.slice(start, i - 1);
}

function extractEnum(source: string, enumName: string): string {
  const re = new RegExp(`enum\\s+${enumName}\\s*\\{`, 'g');
  const match = re.exec(source);
  if (!match) return '';
  const start = match.index + match[0].length;
  let depth = 1;
  let i = start;
  while (i < source.length && depth > 0) {
    const ch = source[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  return source.slice(start, i - 1);
}

describe('Prisma schema: era field on FossilRecord', () => {
  let schemaSource: string;

  beforeAll(() => {
    schemaSource = readSchema();
  });

  it('schema.prisma exists and is non-empty', () => {
    expect(existsSync(SCHEMA_PATH)).toBe(true);
    expect(schemaSource.length).toBeGreaterThan(0);
  });

  it('declares an Era enum (referenced by era field)', () => {
    const eraEnum = extractEnum(schemaSource, 'Era');
    expect(eraEnum).not.toBe('');
    // Must define at least one value
    expect(eraEnum.trim().length).toBeGreaterThan(0);
  });

  it('declares `era Era?` on the FossilRecord model', () => {
    const model = extractModel(schemaSource, 'FossilRecord');
    // The field must be optional (`?`) and reference the `Era` enum
    expect(model).toMatch(/^\s*era\s+Era\?\s*(?:\/\/[^\n]*)?$/m);
  });
});

describe('Prisma generated client: era on FossilRecord', () => {
  it('exposes the generated client typings on disk', () => {
    // If generate hasn't run yet, the .prisma/client folder won't exist.
    expect(existsSync(PRISMA_GENERATED)).toBe(true);
  });

  it('declares an `era` property on the generated FossilRecord type', async () => {
    if (!existsSync(PRISMA_GENERATED)) {
      throw new Error(
        'Prisma client not generated. Run `npx prisma generate` first.',
      );
    }
    const typings = readFileSync(PRISMA_GENERATED, 'utf-8');
    // The generated FossilRecord type must include an optional `era` field.
    // Match either `era?: Era | null` (Prisma nullable field) or
    // `era?: Era` depending on optionality. The schema declares `Era?`,
    // so the generated form is `era?: Era | null`.
    expect(typings).toMatch(/era\?:\s*[^;\n]*Era\b/);
  });
});

describe('Prisma migration: add_era_to_fossilrecord', () => {
  function findMigrationDir(): string | null {
    if (!existsSync(MIGRATIONS_DIR)) return null;
    const entries = readdirSync(MIGRATIONS_DIR, { withFileTypes: true });
    for (const entry of entries) {
      if (
        entry.isDirectory() &&
        entry.name.endsWith('_add_era_to_fossilrecord')
      ) {
        return join(MIGRATIONS_DIR, entry.name);
      }
    }
    return null;
  }

  it('has a migration directory `*_add_era_to_fossilrecord`', () => {
    const dir = findMigrationDir();
    expect(dir).not.toBeNull();
  });

  it('contains a `migration.sql` with the Era enum and ALTER TABLE', () => {
    const dir = findMigrationDir();
    expect(dir).not.toBeNull();
    const sqlPath = join(dir!, 'migration.sql');
    expect(existsSync(sqlPath)).toBe(true);
    const sql = readFileSync(sqlPath, 'utf-8');
    // Must create the Era enum
    expect(sql).toMatch(/CREATE\s+TYPE\s+"Era"/i);
    expect(sql).toMatch(/PRECAMBRICO|PALEOZOICO|MESOZOICO|CENOZOICO/);
    // Must add the era column to FossilRecord
    expect(sql).toMatch(/ALTER\s+TABLE\s+"FossilRecord"/i);
    expect(sql).toMatch(/ADD\s+COLUMN\s+[^;\n]*"era"/i);
  });
});
