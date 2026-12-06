/* Margine garantito: calcolo a ritroso dal margine allo sconto. Dati d'esempio inventati. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/core/margine.js';
import { parseDisc } from '../js/core/preventivo.js';

const vicino = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('margine e ricarico non sono la stessa cosa', () => {
  vicino(M.margine(3497, 2690), 23.0769230769);
  vicino(M.ricarico(3497, 2690), 30);
  assert.equal(M.margine(0, 100), 0);
  assert.equal(M.ricarico(100, 0), 0);
});

test('prezzo minimo per un margine del 30%: costo ÷ 0,70', () => {
  vicino(M.prezzoMinimo(2690, 30), 3842.857142857);
  vicino(M.prezzoMinimo(1150, 30), 1642.857142857);
  assert.ok(Number.isNaN(M.prezzoMinimo(1000, 100)));
  assert.ok(Number.isNaN(M.prezzoMinimo(0, 30)));
});

test('sconto massimo sul listino e extra sconto da uno sconto tondo', () => {
  vicino(M.scontoMassimo(4280, 2690, 30), 10.2136181575, 1e-8);
  vicino(M.extraSconto(4280, 10, 2690, 30), 0.2373535084, 1e-8);
  vicino(M.scontoMassimo(1890, 1150, 30), 13.0763416477, 1e-8);
  assert.equal(M.scontoMassimo(1000, 900, 30), 0); // listino già sotto il prezzo minimo
  assert.ok(M.extraSconto(4280, 15, 2690, 30) < 0); // il 15% scende già sotto
});

test('verifica: sconto in cascata come nel preventivo', () => {
  const v = M.verifica({ listino: 4280, costo: 2690, marginePct: 30, fattoreSconto: parseDisc('15').factor });
  vicino(v.prezzo, 3638);
  vicino(v.margine, 26.0582737768, 1e-8);
  assert.equal(v.ok, false);
  vicino(v.mancano, 204.857142857, 1e-6);
  const ok = M.verifica({ listino: 4280, costo: 2690, marginePct: 30, fattoreSconto: parseDisc('10').factor });
  assert.equal(ok.ok, true);
  const cascata = M.verifica({ listino: 4280, costo: 2690, marginePct: 30, fattoreSconto: parseDisc('10+0,2373535084').factor });
  vicino(cascata.margine, 30, 1e-6);
  assert.equal(cascata.ok, true);
});
