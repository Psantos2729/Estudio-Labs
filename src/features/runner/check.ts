import type { TestCase } from '@/content/types';
import type { RunResult } from './runner';
import { runCode, type Lang } from '@/features/pseudo/run';

export interface TestResult {
  test: TestCase;
  run: RunResult;
  passed: boolean;
}

/**
 * Pasa si las palabras esperadas aparecen seguidas y en orden en la salida, sin importar cómo se
 * reparten en líneas ni cuántos espacios o comas hay entre ellas. El texto extra antes o después
 * (p. ej. un título) no cuenta. Igual que exam_match() en la base (migraciones 028 y 029).
 */
export function sameOutput(actual: string, expected: string): boolean {
  const words = (s: string) => ` ${s.split(/[\s,]+/).filter(Boolean).join(' ')} `;
  return words(actual).includes(words(expected));
}

/** Corre el código contra cada prueba pública, en orden. Los mensajes de input("...") no cuentan. */
export async function runTests(code: string, tests: TestCase[], lang?: Lang): Promise<TestResult[]> {
  const results: TestResult[] = [];
  for (const test of tests) {
    const run = await runCode(code, lang, test.stdin, { quietPrompts: true, files: test.files });
    results.push({ test, run, passed: !run.error && sameOutput(run.stdout, test.stdout) });
  }
  return results;
}
