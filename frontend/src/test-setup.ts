/**
 * Vitest setup for React component tests.
 *
 * Loads the @testing-library/jest-dom matchers (`toBeInTheDocument`,
 * `toHaveTextContent`, etc.) so we can write behavioural assertions
 * against the rendered DOM. The setup runs once per test file; jest-dom
 * mutates Vitest's `expect` globally.
 *
 * Why this file exists:
 *   The previous RED run showed `toBeInTheDocument` and friends as
 *   "Invalid Chai property" — the matchers were never registered. This
 *   file fixes that for every FE test that imports it.
 *
 * It also runs `cleanup()` after every test so DOM nodes from one test
 * do not leak into the next (we observed "Found multiple elements" in
 * the first failing run, which is the symptom of missing cleanup).
 */

import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
});
