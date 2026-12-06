/*
 * Margine garantito: si parte dall'obiettivo (margine minimo sul prezzo di vendita) e si
 * lavora a ritroso fino allo sconto sul listino. Funzioni pure, nessun dato salvato.
 *
 * Margine  = (prezzo − costo) ÷ prezzo   → sul prezzo di vendita
 * Ricarico = (prezzo − costo) ÷ costo    → sul costo d'acquisto
 * Le percentuali entrano e escono in punti (30 = 30%).
 */

/** Margine percentuale sul prezzo di vendita. */
export function margine(prezzo, costo) {
  if (!(prezzo > 0)) return 0;
  return (prezzo - costo) / prezzo * 100;
}

/** Ricarico percentuale sul costo. */
export function ricarico(prezzo, costo) {
  if (!(costo > 0)) return 0;
  return (prezzo - costo) / costo * 100;
}

/** Prezzo minimo che garantisce il margine richiesto: costo ÷ (1 − margine). */
export function prezzoMinimo(costo, marginePct) {
  const m = Number(marginePct) / 100;
  if (!(costo > 0) || !(m >= 0) || m >= 1) return NaN;
  return costo / (1 - m);
}

/** Sconto massimo sul listino che rispetta il margine (0 se il listino è già sotto il prezzo minimo). */
export function scontoMassimo(listino, costo, marginePct) {
  const p = prezzoMinimo(costo, marginePct);
  if (!(listino > 0) || !Number.isFinite(p)) return NaN;
  return Math.max(0, (1 - p / listino) * 100);
}

/**
 * Extra sconto da aggiungere in cascata a uno sconto tondo per arrivare esattamente al prezzo
 * minimo. Negativo se lo sconto tondo scende già sotto il prezzo minimo.
 */
export function extraSconto(listino, scontoBasePct, costo, marginePct) {
  const base = listino * (1 - Number(scontoBasePct) / 100);
  const p = prezzoMinimo(costo, marginePct);
  if (!(base > 0) || !Number.isFinite(p)) return NaN;
  return (1 - p / base) * 100;
}

/**
 * Verifica completa di un'offerta. `fattoreSconto` è quello di parseDisc (1 = nessuno sconto),
 * così valgono anche gli sconti in cascata come "30+5".
 * Restituisce i numeri e l'esito: ok se il margine è almeno quello richiesto.
 */
export function verifica({ listino, costo, marginePct, fattoreSconto = 1 }) {
  const prezzo = listino * fattoreSconto;
  const minimo = prezzoMinimo(costo, marginePct);
  const m = margine(prezzo, costo);
  return {
    prezzo,
    margine: m,
    ricarico: ricarico(prezzo, costo),
    prezzoMinimo: minimo,
    scontoMassimo: scontoMassimo(listino, costo, marginePct),
    ok: Number.isFinite(minimo) && prezzo >= minimo - 0.005,
    mancano: Number.isFinite(minimo) ? Math.max(0, minimo - prezzo) : NaN
  };
}
