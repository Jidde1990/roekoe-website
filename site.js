// Wachtlijst: stuurt het mailadres naar de wachtlijst-functie (Supabase edge function "wachtlijst"), die de bevestigingsmail stuurt.
// Leeg adres = proefversie, dan alleen door naar bedankt. De testvraag staat op de Gelukt-pagina.
const SUPABASE = 'https://gksfwizfielifaarhibg.supabase.co';
const SLEUTEL = 'sb_publishable_k5mtASybft9En6niSnO5fQ_aw_oOmGw'; // openbare sleutel, mag in de site staan
const WACHTLIJST_URL = /roekoeapp\.nl$/.test(location.hostname) || /[?&]echt=1/.test(location.search) ? SUPABASE + '/functions/v1/wachtlijst' : '';
const rpc = (f, t) => fetch(SUPABASE + '/rest/v1/rpc/' + f, { method: 'POST', headers: { apikey: SLEUTEL, 'Content-Type': 'application/json' }, body: JSON.stringify({ t }) })
  .then(r => r.ok ? r.json() : null).catch(() => null); // null = niet gelukt (bv. slecht bereik), false = link onbekend
document.querySelectorAll('form.lijst').forEach(f => {
  // Telefoonvraag: op een telefoon vooraf aangevinkt, op een laptop pas Aanmelden na een keuze.
  const tels = [...f.querySelectorAll('input[name=telefoon]')], ua = navigator.userAgent;
  const vooraf = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/.test(ua) ? 'android' : '';
  tels.forEach(t => { if (t.value === vooraf) t.checked = true; });
  const telKeus = () => tels.find(t => t.checked)?.value || '';
  const telKnop = f.querySelector('button');
  if (tels.length) { const zet = () => { telKnop.disabled = !telKeus(); }; zet(); tels.forEach(t => t.addEventListener('change', zet)); }
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const mail = f.querySelector('input[type=email]'), knop = f.querySelector('button'), fout = f.querySelector('.fout');
    fout.textContent = '';
    if (!mail.checkValidity()) { fout.textContent = 'Dit lijkt nog geen mailadres. Kijk je hem even na?'; mail.focus(); return; }
    const valkuil = f.querySelector('input[name=website]')?.value || '';
    const bron = new URLSearchParams(location.search).get('via') || '';
    knop.disabled = true; const oud = knop.textContent; knop.textContent = 'Even geduld…';
    try {
      if (WACHTLIJST_URL) {
        const r = await fetch(WACHTLIJST_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mail: mail.value.trim(), bron, website: valkuil, ...(telKeus() ? { telefoon: telKeus() } : {}) }) });
        if (!r.ok) throw new Error(r.status);
      }
      try { sessionStorage.setItem('roekoe.mail', mail.value.trim()); } catch (e) {}
      location.href = f.dataset.naar || 'bedankt/index.html';
    } catch (err) {
      fout.textContent = 'Dat lukte niet. Probeer het zo nog eens, of mail naar hallo@roekoeapp.nl.';
      knop.disabled = false; knop.textContent = oud;
    }
  });
});
// Slider: pijlen, stippen en pijltjestoetsen; stip volgt het scrollen.
document.querySelectorAll('.slider').forEach(sl => {
  const dias = sl.querySelector('.dias'), stippen = [...sl.querySelectorAll('.stip')], n = stippen.length;
  const stap = () => dias.children[1].offsetLeft - dias.children[0].offsetLeft;
  const nu = () => Math.round(dias.scrollLeft / stap());
  const naar = i => { i = Math.max(0, Math.min(n - 1, i)); dias.scrollTo({ left: i * stap(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  sl.querySelectorAll('.pijl').forEach(b => b.addEventListener('click', () => naar(nu() + Number(b.dataset.r))));
  stippen.forEach((s, i) => s.addEventListener('click', () => naar(i)));
  dias.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); naar(nu() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); naar(nu() - 1); } });
  let t; dias.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => { const i = nu(); stippen.forEach((s, j) => j === i ? s.setAttribute('aria-current', 'true') : s.removeAttribute('aria-current')); }, 60); });
});
// Getal en het woord erna nooit uit elkaar ("1 maart", "15 testers").
document.querySelectorAll('h1,h2,h3,p,li,dd,figcaption,summary').forEach(el => {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) n.nodeValue = n.nodeValue.replace(/(\d) (?=\S)/g, '$1\u00a0');
});
// Nooit één los woord op de laatste regel: laatste twee woorden van elk tekstblok aan elkaar (Jidde 20 dec).
document.querySelectorAll('h1,h2,h3,p,li,dd,figcaption,summary,.stappen span').forEach(el => {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, laatste = null;
  while ((n = w.nextNode())) if (n.nodeValue.trim()) laatste = n;
  if (!laatste) return;
  const t = laatste.nodeValue.replace(/\s+$/, ''), i = t.lastIndexOf(' ');
  if (i > 0) laatste.nodeValue = t.slice(0, i) + '\u00a0' + t.slice(i + 1) + laatste.nodeValue.slice(t.length);
});

// Bedankpagina: laat zien naar welk adres de mail ging. Bij Microsoft-adressen ook waar hij vaak belandt (2 jan 2027: alles in Ongewenste e-mail).
const adres = document.getElementById('adres');
if (adres) { try { const m = sessionStorage.getItem('roekoe.mail'); if (m) { adres.textContent = m; adres.parentElement.hidden = false; document.getElementById('outlook').hidden = !/@(hotmail|outlook|live|msn)\.[a-z.]+$/i.test(m); } } catch (e) {} }


// Gelukt-pagina: de link uit de bevestigingsmail (?t=token) bevestigt de aanmelding; daarna kan je je als tester aanmelden.
const testja = document.getElementById('testja');
if (testja) {
  const s = testja.closest('.test');
  const p = new URLSearchParams(location.search);
  let token = p.get('t');
  if (token) { try { sessionStorage.setItem('roekoe.token', token); } catch (e) {} history.replaceState(null, '', location.pathname); }
  else { try { token = sessionStorage.getItem('roekoe.token'); } catch (e) {} }
  const toon = () => {
    s.querySelectorAll('h2, p:not(.testok p), .knop, ul.punten').forEach(e => { e.hidden = true; });
    s.querySelector('.testok').hidden = false;
  };
  if (p.get('t')) rpc('wachtlijst_bevestig', token).then(ok => {
    if (ok === null) document.querySelector('.gelukt .wrap').innerHTML =
      '<h1><span class="voorkop">Het lukt even niet.</span> <span class="blauw">Probeer het zo nog eens.</span></h1>' +
      '<p><a class="knop" href="' + location.pathname + '?t=' + encodeURIComponent(token) + '">Probeer het opnieuw</a></p>';
    if (ok === false) document.querySelector('.gelukt .wrap').innerHTML =
      '<h1><span class="voorkop">Dat lukte niet.</span> <span class="blauw">Deze link werkt niet meer.</span></h1>' +
      '<p class="lead">Meld je opnieuw aan, dan sturen we je een nieuwe mail.</p><p><a class="knop" href="index.html">Opnieuw aanmelden</a></p>';
  });
  if (location.hash === '#testen' || p.get('t') && /#testen$/.test(performance.getEntriesByType('navigation')[0]?.name || '')) addEventListener('load', () => s.scrollIntoView());
  testja.addEventListener('click', async () => {
    if (!token) { toon(); return; } // proefversie zonder link uit de mail
    testja.disabled = true; const oud = testja.textContent; testja.textContent = 'Even geduld…';
    const ok = await rpc('wachtlijst_testen', token);
    if (ok === true) toon();
    else { testja.disabled = false; testja.textContent = oud; const k = s.querySelector('.klein'); k.textContent = 'Dat lukte niet. Probeer het zo nog eens, of mail naar hallo@roekoeapp.nl.'; }
  });
}

// Afmeldpagina: pas afmelden na een tik, want mailprogramma's openen links soms zelf al om ze te controleren.
const afmeld = document.getElementById('afmeld');
if (afmeld) {
  const token = new URLSearchParams(location.search).get('t'), k = afmeld.parentElement.querySelector('.klein');
  history.replaceState(null, '', location.pathname);
  afmeld.addEventListener('click', async () => {
    afmeld.disabled = true; afmeld.textContent = 'Even geduld…';
    if (token && await rpc('wachtlijst_afmelden', token) === true) {
      document.querySelector('.gelukt .wrap').innerHTML = '<h1><span class="voorkop">Gelukt.</span> <span class="blauw">Je bent afgemeld.</span></h1><p class="lead">Je krijgt geen mails meer van Roekoe.</p>';
    } else { afmeld.disabled = false; afmeld.textContent = 'Meld me af'; k.textContent = 'Dat lukte niet. Mail naar hallo@roekoeapp.nl, dan doen wij het voor je.'; }
  });
}
// Testpagina: het geheim uit de maillink hoort niet in de adresbalk te blijven staan.
if (!testja && !afmeld && /[?&]t=/.test(location.search)) history.replaceState(null, '', location.pathname);
