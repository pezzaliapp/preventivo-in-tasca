/*
 * Margine garantito (#/margine): si parte dall'obiettivo e si lavora a ritroso.
 * Costo e margine sono dati riservati: restano in questa schermata, non si salvano
 * e non vanno mai nel preventivo, in stampa o in condivisione verso il cliente.
 * I calcoli sono in js/core/margine.js.
 */
import * as M from '../core/margine.js';
import { parseDisc } from '../core/preventivo.js';
import { leggiImporto, euro, percento, esc } from '../core/formato.js';
import { piede } from '../ui.js';

const campo = (id, etichetta, aiuto, segnaposto, valore = '', mode = 'decimal') => `
  <div class="campo">
    <label class="campo-etichetta" for="${id}">${etichetta}</label>
    <input id="${id}" class="input" type="text" inputmode="${mode}" autocomplete="off" placeholder="${segnaposto}" value="${esc(valore)}" aria-describedby="${id}-aiuto">
    <p id="${id}-aiuto" class="campo-aiuto">${aiuto}</p>
  </div>`;

const pc = v => percento(Math.round(v * 100) / 100) + '%';

export function mostra(vista, app) {
  vista.innerHTML = `
    <h1 class="titolo" tabindex="-1">Margine garantito</h1>
    <p class="sottotitolo">Parti dal margine che vuoi tenere: l'app trova il prezzo minimo e lo sconto massimo sul listino.</p>

    <section class="riquadro sezione" aria-labelledby="mg-dati">
      <h2 id="mg-dati" class="sezione-titolo">I numeri</h2>
      ${campo('mg-listino', 'Prezzo di listino (IVA esclusa)', 'Il prezzo lordo del listino, per esempio 4.280,00.', 'Es. 4.280,00')}
      ${campo('mg-costo', 'Costo netto d\'acquisto', 'Quanto paghi tu la macchina. Resta su questa schermata e non si salva.', 'Es. 2.690,00')}
      ${campo('mg-margine', 'Margine minimo %', 'Margine sul prezzo di vendita, non ricarico sul costo.', '30', '30')}
      ${campo('mg-sconto', 'Sconto del cliente (facoltativo)', 'Anche in cascata, per esempio 15 oppure 10+5.', 'Es. 15', '', 'text')}
    </section>

    <div id="mg-risultato" aria-live="polite"></div>

    <section class="sezione">
      <p class="nota">Margine = (prezzo − costo) ÷ prezzo. Ricarico = (prezzo − costo) ÷ costo. Con un costo di 2.690 € e un ricarico del 30% il margine è solo del 23,1%.</p>
      <p class="nota">Costo e margine sono dati tuoi: non entrano nel preventivo e non si stampano né si condividono.</p>
    </section>
    ${piede(app.versione)}`;

  const $ = s => vista.querySelector(s);
  const ids = ['mg-listino', 'mg-costo', 'mg-margine', 'mg-sconto'];

  function disegna() {
    const out = $('#mg-risultato');
    const listino = leggiImporto($('#mg-listino').value);
    const costo = leggiImporto($('#mg-costo').value);
    const mPct = leggiImporto($('#mg-margine').value || '30');
    const sc = parseDisc($('#mg-sconto').value);
    if (!(listino > 0) || !(costo > 0)) { out.innerHTML = ''; return; }
    if (!(mPct >= 0 && mPct < 100)) { out.innerHTML = '<p class="avviso avviso-errore sezione" role="alert">Il margine deve essere tra 0 e 99%.</p>'; return; }
    if (!sc.valid) { out.innerHTML = '<p class="avviso avviso-errore sezione" role="alert">Sconto non valido: scrivi per esempio 15 oppure 10+5.</p>'; return; }

    const min = M.prezzoMinimo(costo, mPct);
    const smax = M.scontoMassimo(listino, costo, mPct);
    const tondo = Math.floor(smax);
    const extra = tondo > 0 ? M.extraSconto(listino, tondo, costo, mPct) : NaN;
    let righe = `
      <tr><th scope="row">Prezzo minimo per il ${pc(mPct)} di margine</th><td>${euro(min)}</td></tr>
      <tr><th scope="row">Sconto massimo sul listino</th><td>${listino >= min ? pc(smax) : 'nessuno: il listino è già sotto il prezzo minimo'}</td></tr>
      ${tondo > 0 && extra > 0.004 ? `<tr><th scope="row">In forma commerciale</th><td>${tondo}% + extra ${pc(extra)}</td></tr>` : ''}`;
    let esito = '';
    if (String($('#mg-sconto').value).trim()) {
      const v = M.verifica({ listino, costo, marginePct: mPct, fattoreSconto: sc.factor });
      righe += `
        <tr><th scope="row">Con lo sconto del cliente (${pc(sc.pct)})</th><td>${euro(v.prezzo)}</td></tr>
        <tr><th scope="row">Margine con quello sconto</th><td>${pc(v.margine)} <span class="nota">(ricarico ${pc(v.ricarico)})</span></td></tr>`;
      esito = v.ok
        ? `<p class="avviso avviso-ok sezione">✅ Lo sconto del cliente rispetta il margine minimo.</p>`
        : `<p class="avviso sezione" role="alert">⚠️ Con questo sconto il margine scende al ${pc(v.margine)}: mancano ${euro(v.mancano)} a macchina. Puoi concedere al massimo il ${pc(smax)}. La decisione è tua.</p>`;
    }
    out.innerHTML = `
      <section class="riquadro sezione" aria-labelledby="mg-ris">
        <h2 id="mg-ris" class="sezione-titolo">Risultato</h2>
        <table class="tabella"><tbody>${righe}</tbody></table>
      </section>${esito}
      <p class="nota sezione-stretta">Controllo: (prezzo minimo − costo) ÷ prezzo minimo = ${pc(M.margine(min, costo))}.</p>`;
  }
  ids.forEach(id => $('#' + id).addEventListener('input', disegna));
  disegna();
}
