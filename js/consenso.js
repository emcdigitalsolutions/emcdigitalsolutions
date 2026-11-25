/*
 * Consenso cookie — EMC Digital Solutions
 *
 * Unica implementazione condivisa da tutte le pagine del sito.
 * - Google Analytics (gtag.js) NON viene scaricato finché il visitatore non clicca «Accetta».
 * - «Rifiuta» ha la stessa evidenza di «Accetta»; nessuna casella preselezionata.
 * - La scelta resta nel localStorage (chiave emc-consenso-cookie) e si cambia da
 *   «Preferenze cookie» (link aggiunto nel footer e pulsante nella Cookie Policy).
 * - Con il consenso lo script viene iniettato al volo con Consent Mode v2:
 *   tutto 'denied' di default, poi solo analytics_storage 'granted'.
 */
(function () {
  'use strict';

  var GA_ID = 'G-MNWXL8RZ4Z';
  var CHIAVE = 'emc-consenso-cookie';
  var CHIAVE_VECCHIA = 'emc-cookies-accepted'; // vecchio banner solo informativo: non vale come consenso
  var gaCaricato = false;

  var TESTI = {
    it: {
      titolo: 'Cookie e privacy',
      testo: 'Questo sito usa cookie tecnici, necessari al suo funzionamento. Solo con il tuo consenso attiveremo anche Google Analytics, che installa cookie di terze parti per misurare in forma aggregata le visite al sito. Puoi cambiare idea quando vuoi da «Preferenze cookie», in fondo alla pagina.',
      policy: 'Leggi la Cookie Policy',
      rifiuta: 'Rifiuta',
      accetta: 'Accetta',
      attuale: { si: 'Scelta attuale: statistiche accettate.', no: 'Scelta attuale: statistiche rifiutate.' },
      preferenze: 'Preferenze cookie'
    },
    en: {
      titolo: 'Cookies and privacy',
      testo: 'This website uses technical cookies that are necessary for it to work. Only with your consent will we also enable Google Analytics, which sets third-party cookies to measure visits to the site in aggregate form. You can change your mind at any time from “Cookie preferences” at the bottom of the page.',
      policy: 'Read the Cookie Policy',
      rifiuta: 'Reject',
      accetta: 'Accept',
      attuale: { si: 'Current choice: statistics accepted.', no: 'Current choice: statistics rejected.' },
      preferenze: 'Cookie preferences'
    }
  };

  /* ---------------- Memoria della scelta ---------------- */
  function leggiScelta() {
    try {
      var o = JSON.parse(localStorage.getItem(CHIAVE) || 'null');
      if (o && typeof o.analytics === 'boolean') return o;
    } catch (e) {}
    return null;
  }
  function salvaScelta(analytics) {
    try {
      localStorage.setItem(CHIAVE, JSON.stringify({ analytics: analytics, data: new Date().toISOString() }));
      localStorage.removeItem(CHIAVE_VECCHIA);
    } catch (e) {}
  }

  function lingua() {
    // Le pagine impostano <html lang> quando cambiano lingua (osservato più sotto).
    return document.documentElement.lang === 'en' ? 'en' : 'it';
  }

  /* ---------------- Google Analytics ---------------- */
  function caricaAnalytics() {
    if (gaCaricato) return;
    gaCaricato = true;
    window['ga-disable-' + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied'
    });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  // Cancella i cookie di Analytics (_ga, _ga_<ID>, _gid, _gat) su dominio e domini superiori.
  function cancellaCookieAnalytics() {
    var nomi = document.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); })
      .filter(function (n) { return /^_ga($|_)|^_gid$|^_gat/.test(n); });
    if (!nomi.length) return;
    var parti = location.hostname.split('.'), domini = [''];
    for (var i = 0; i < parti.length - 1; i++) {
      var d = parti.slice(i).join('.');
      domini.push('; domain=' + d, '; domain=.' + d);
    }
    nomi.forEach(function (n) {
      domini.forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  function revocaAnalytics() {
    // Prima blocca ogni ulteriore invio, poi aggiorna il Consent Mode e cancella i cookie.
    window['ga-disable-' + GA_ID] = true;
    if (gaCaricato && typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
    }
    cancellaCookieAnalytics();
  }

  /* ---------------- Banner ---------------- */
  var CSS =
    '.emc-cc{position:fixed;left:20px;bottom:20px;z-index:2147483600;max-width:440px;box-sizing:border-box;' +
    'padding:22px 22px 20px;border-radius:18px;background:rgba(7,16,38,.97);border:1px solid rgba(226,190,120,.32);' +
    'box-shadow:0 30px 60px -20px rgba(0,0,0,.85);color:#e9e6de;' +
    "font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:15px;line-height:1.55;text-align:left;" +
    'transform:translateY(16px);opacity:0;transition:transform .45s cubic-bezier(.2,.7,.2,1),opacity .45s}' +
    '.emc-cc[hidden]{display:none}' +
    '.emc-cc.emc-cc-on{transform:none;opacity:1}' +
    ".emc-cc h2{margin:0 0 8px;font-family:'Fraunces',Georgia,'Times New Roman',serif;font-weight:500;font-size:1.2rem;line-height:1.25;color:#f5f1e8;letter-spacing:0}" +
    '.emc-cc p{margin:0 0 10px;font-size:.9rem;color:#c3cadb}' +
    '.emc-cc a{color:#ecd29a;text-decoration:underline;text-underline-offset:2px}' +
    '.emc-cc a:hover{color:#f6e7c4}' +
    '.emc-cc .emc-cc-attuale{font-size:.84rem;color:#ecd29a;margin-bottom:10px}' +
    '.emc-cc-azioni{display:flex;gap:10px;margin-top:16px}' +
    '.emc-cc-azioni button{flex:1 1 0;min-height:44px;padding:10px 18px;border-radius:999px;cursor:pointer;' +
    "font:600 .92rem/1.2 'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.01em;" +
    'color:#f5f1e8;background:rgba(226,190,120,.08);border:1.5px solid #e2be78;transition:background .25s,color .25s}' +
    '.emc-cc-azioni button:hover{background:#e2be78;color:#1a1408}' +
    '.emc-cc a:focus-visible,.emc-cc-azioni button:focus-visible,[data-emc-preferenze-cookie]:focus-visible{outline:3px solid #f6e7c4;outline-offset:3px}' +
    '@media (max-width:520px){.emc-cc{left:12px;right:12px;bottom:12px;max-width:none;padding:18px 16px 16px}}' +
    '@media (prefers-reduced-motion:reduce){.emc-cc{transition:none}}';

  var banner, apertoDa = null;

  function creaBanner() {
    if (banner) return banner;
    var st = document.createElement('style');
    st.id = 'emc-cc-stile';
    st.textContent = CSS;
    document.head.appendChild(st);

    banner = document.createElement('div');
    banner.className = 'emc-cc';
    banner.id = 'emc-consenso';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-labelledby', 'emc-cc-titolo');
    banner.hidden = true;
    banner.innerHTML =
      '<h2 id="emc-cc-titolo"></h2>' +
      '<p id="emc-cc-testo"></p>' +
      '<p><a href="cookie-policy.html" id="emc-cc-policy"></a></p>' +
      '<p class="emc-cc-attuale" id="emc-cc-attuale" aria-live="polite"></p>' +
      '<div class="emc-cc-azioni">' +
      '<button type="button" id="emc-cc-rifiuta"></button>' +
      '<button type="button" id="emc-cc-accetta"></button>' +
      '</div>';
    // In cima al body: è il primo elemento raggiunto con il tasto Tab.
    document.body.insertBefore(banner, document.body.firstChild);

    banner.querySelector('#emc-cc-rifiuta').addEventListener('click', function () { scegli(false); });
    banner.querySelector('#emc-cc-accetta').addEventListener('click', function () { scegli(true); });
    banner.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && leggiScelta()) chiudiBanner();
    });
    aggiornaTesti();
    return banner;
  }

  function aggiornaTesti() {
    var t = TESTI[lingua()];
    if (banner) {
      banner.querySelector('#emc-cc-titolo').textContent = t.titolo;
      banner.querySelector('#emc-cc-testo').textContent = t.testo;
      banner.querySelector('#emc-cc-policy').textContent = t.policy;
      banner.querySelector('#emc-cc-rifiuta').textContent = t.rifiuta;
      banner.querySelector('#emc-cc-accetta').textContent = t.accetta;
      var sc = leggiScelta(), att = banner.querySelector('#emc-cc-attuale');
      att.textContent = sc ? t.attuale[sc.analytics ? 'si' : 'no'] : '';
      att.hidden = !sc;
    }
    document.querySelectorAll('[data-emc-preferenze-cookie][data-emc-cc-auto]').forEach(function (a) {
      a.textContent = t.preferenze;
    });
  }

  function apriBanner(spostaFocus) {
    creaBanner();
    aggiornaTesti();
    banner.hidden = false;
    // forza il reflow perché parta la transizione
    void banner.offsetWidth;
    banner.classList.add('emc-cc-on');
    if (spostaFocus) banner.querySelector('#emc-cc-rifiuta').focus();
  }

  function chiudiBanner() {
    if (!banner) return;
    banner.classList.remove('emc-cc-on');
    banner.hidden = true;
    if (apertoDa && document.contains(apertoDa)) apertoDa.focus();
    apertoDa = null;
  }

  function scegli(analytics) {
    salvaScelta(analytics);
    if (analytics) caricaAnalytics(); else revocaAnalytics();
    chiudiBanner();
  }

  /* ---------------- Link «Preferenze cookie» ---------------- */
  function aggiungiLinkFooter() {
    document.querySelectorAll('footer a[href="cookie-policy.html"]').forEach(function (a) {
      var li = a.closest('li');
      if (!li || (li.nextElementSibling && li.nextElementSibling.querySelector('[data-emc-preferenze-cookie]'))) return;
      var nuovo = document.createElement('li');
      var link = document.createElement('a');
      link.href = '#preferenze-cookie';
      link.className = a.className;
      link.setAttribute('role', 'button');
      link.setAttribute('data-emc-preferenze-cookie', '');
      link.setAttribute('data-emc-cc-auto', '');
      nuovo.appendChild(link);
      li.parentNode.insertBefore(nuovo, li.nextSibling);
    });
  }

  function apriPreferenze(e, el) {
    e.preventDefault();
    apertoDa = el;
    apriBanner(true);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-emc-preferenze-cookie]');
    if (el) apriPreferenze(e, el);
  });
  document.addEventListener('keydown', function (e) {
    var el = e.target.closest && e.target.closest('a[data-emc-preferenze-cookie]');
    if (el && (e.key === ' ' || e.key === 'Spacebar')) apriPreferenze(e, el);
  });

  /* ---------------- Avvio ---------------- */
  function avvia() {
    aggiungiLinkFooter();
    var sc = leggiScelta();
    if (sc && sc.analytics) {
      caricaAnalytics();
    } else {
      // Nessun consenso: rimuove eventuali cookie _ga lasciati da visite precedenti.
      cancellaCookieAnalytics();
      if (!sc) apriBanner(false);
    }
    aggiornaTesti();
    // Le pagine cambiano lingua impostando <html lang>: il banner la segue.
    new MutationObserver(aggiornaTesti).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    if (location.hash === '#preferenze-cookie') apriBanner(true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
  else avvia();
})();
