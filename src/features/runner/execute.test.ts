import { dirname } from 'node:path';
import { createRequire } from 'node:module';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadPyodide, type PyodideAPI } from 'pyodide';
import { cleanTraceback, execute } from './execute';
import { sameOutput } from './check';

// En Node, Pyodide se carga desde node_modules: es el mismo Python que usa el navegador.
let py: PyodideAPI;
beforeAll(async () => {
  const indexURL = dirname(createRequire(import.meta.url).resolve('pyodide')) + '/';
  py = await loadPyodide({ indexURL });
}, 60_000);

describe('execute', () => {
  it('captura print e input()', async () => {
    const r = await execute(py, 'n = input()\nprint(f"Hola, {n}!")', 'Ana\n');
    expect(r).toEqual({ stdout: 'Hola, Ana!\n' });
  });

  it('una entrada con \\r\\n no deja \\r pegado al texto leído', async () => {
    const r = await execute(py, 'n = input()\nx = float(input())\nprint(f"{n}: Q{x:.2f}")', 'Regla\r\n2.78\r\n', true);
    expect(r.stdout).toBe('Regla: Q2.78\n');
  });

  it('con quietPrompts, input("...") no imprime el mensaje', async () => {
    const code = 'n = input("Nombre: ")\nprint(n)';
    expect((await execute(py, code, 'Ana\n')).stdout).toBe('Nombre: Ana\n');
    expect((await execute(py, code, 'Ana\n', true)).stdout).toBe('Ana\n');
    expect((await execute(py, 'input()', '', true)).error).toMatch(/EOFError/);
  });

  it('no pierde lo impreso sin salto de línea al final', async () => {
    expect((await execute(py, "print(1, end=' ')\nprint(2, end=' ')", '')).stdout).toBe('1 2 ');
  });

  it('no comparte variables entre corridas', async () => {
    await execute(py, 'x = 1', '');
    expect((await execute(py, 'print(x)', '')).error).toMatch(/NameError/);
  });

  it('cada corrida empieza en una carpeta vacía con los archivos dados', async () => {
    const r = await execute(py, "print(open('a.txt').read())\nopen('b.txt', 'w').write('hola')", '', false, { 'a.txt': 'ñandú' });
    expect(r.stdout).toBe('ñandú\n');
    expect(r.files).toEqual([{ name: 'a.txt', text: 'ñandú' }, { name: 'b.txt', text: 'hola' }]);
    expect((await execute(py, "import os\nprint(os.listdir())", '')).stdout).toBe('[]\n');
  });

  it('muestra los archivos binarios en hexadecimal', async () => {
    const r = await execute(py, "open('r.dat', 'wb').write(bytes([0, 26, 255]))", '');
    expect(r.files).toEqual([{ name: 'r.dat', text: '00 1a ff', binary: true }]);
    const chico = await execute(py, "open('n.dat', 'wb').write(bytes([7, 0, 65]))", '');
    expect(chico.files).toEqual([{ name: 'n.dat', text: '07 00 41', binary: true }]);
  });

  it('da EOFError si se piden más datos de los que hay', async () => {
    expect((await execute(py, 'input()\ninput()', 'uno\n')).error).toMatch(/EOFError/);
  });

  it('muestra solo el traceback del programa', async () => {
    const r = await execute(py, 'print("antes")\n1 / 0', '');
    expect(r.stdout).toBe('antes\n');
    expect(r.error).toMatch(/^Traceback[\s\S]*programa\.py", line 2[\s\S]*ZeroDivisionError/);
    expect(r.error).not.toMatch(/_pyodide/);
  });
});

describe('cleanTraceback', () => {
  it('sin marcos del programa deja solo el último renglón', () => {
    expect(cleanTraceback('Traceback\n  File "x"\nSyntaxError: algo')).toBe('SyntaxError: algo');
  });
});

describe('sameOutput', () => {
  it('ignora espacios finales y saltos de línea finales', () => {
    expect(sameOutput('7  \n\n', '7\n')).toBe(true);
    expect(sameOutput('7\r\n8', '7\n8\n')).toBe(true);
    expect(sameOutput('7\n8', '78')).toBe(false);
  });
  it('ignora líneas en blanco y texto extra, pero no acepta palabras a medias', () => {
    expect(sameOutput('\nResultado:\n\n7\n\n8\nfin\n', '7\n8\n')).toBe(true);
    expect(sameOutput('17\n8', '7\n8')).toBe(false);
    expect(sameOutput('8\n7', '7\n8')).toBe(false);
  });
  it('no exige los mismos saltos de línea ni espacios', () => {
    const want = 'Promedio: 70.00\nAprobados: 2\n';
    expect(sameOutput('Promedio: 70.00 Aprobados: 2', want)).toBe(true);
    expect(sameOutput('Promedio:   70.00\n\nAprobados:\t2', want)).toBe(true);
    expect(sameOutput('Promedio: 70.0 Aprobados: 2', want)).toBe(false);
    expect(sameOutput('Promedio:70.00 Aprobados: 2', want)).toBe(false);
  });
  it('las comas cuentan como espacio', () => {
    expect(sameOutput('Vuelto: Q499, 4 x Q100, 1 x Q50', 'Vuelto: Q499\n4 x Q100\n1 x Q50\n')).toBe(true);
    expect(sameOutput('Vuelto: Q49, 9', 'Vuelto: Q499')).toBe(false);
  });
});
