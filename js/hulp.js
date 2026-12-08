/* Gedeelde hulp voor alle oefeningen:
   - voorlezen (Engelse stem van de browser)
   - dyslexie-weergave (meer ruimte tussen letters, woorden en regels)
   - onthouden op dit apparaat (fouten en vorige cijfers)
   - resultaat kopiëren */
window.Hulp = (() => {
  const css = `.spk{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;border:2px solid #dde2ee;background:#fff;color:#1f4fd8;cursor:pointer;vertical-align:middle;margin-left:6px;flex:none;padding:0}
.spk:hover{border-color:#1f4fd8}.spk svg{width:20px;height:20px}.spk.on{background:#1f4fd8;color:#fff;border-color:#1f4fd8}
.spk:focus-visible{outline:3px solid #ffc93c;outline-offset:2px}
.aa{font:700 15px Lexend,sans-serif;border:0;border-radius:99px;min-height:40px;padding:8px 14px;background:rgba(255,255,255,.15);color:#fff;cursor:pointer}
.aa[aria-pressed=true]{background:#fff;color:#1f4fd8}
html.dysview body{letter-spacing:.035em;word-spacing:.16em;line-height:1.8}
html.dysview p,html.dysview li,html.dysview .opt{font-size:18px}
html.dysview .sent{line-height:2.7}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const store = {
    get(k, d) { try { const v = localStorage.getItem('ce_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ce_' + k, JSON.stringify(v)); } catch (e) {} }
  };

  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let voice = null, cur = null;
  function pick() { try { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /en[-_]GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; } catch (e) {} }
  if (canSpeak) { pick(); try { speechSynthesis.addEventListener('voiceschanged', pick); } catch (e) {} }
  function speak(text, btn) {
    if (!canSpeak || !text) return;
    try {
      const again = cur && cur === btn;
      speechSynthesis.cancel();
      if (cur) cur.classList.remove('on');
      cur = null;
      if (again) return; /* tweede klik = stoppen */
      const u = new SpeechSynthesisUtterance(text.replace(/[→←]/g, ', '));
      u.lang = 'en-GB'; if (voice) u.voice = voice; u.rate = .85;
      if (btn) { cur = btn; btn.classList.add('on'); }
      u.onend = u.onerror = () => { if (btn) btn.classList.remove('on'); if (cur === btn) cur = null; };
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  const q = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const btn = (text, label) => canSpeak ? `<button type="button" class="spk" data-say="${q(text)}" aria-label="${q(label || 'Lees voor')}" title="${q(label || 'Lees voor')}">${ICON}</button>` : '';

  /* voorbeeldzinnen in de uitleg (.ex) krijgen vanzelf een voorleesknop; alleen de Engelse stukjes (.en) als die er zijn */
  function enhance() {
    if (!canSpeak) return;
    document.querySelectorAll('.ex:not([data-spk])').forEach(el => {
      el.dataset.spk = '1';
      const en = [...el.querySelectorAll('.en')].map(x => x.textContent).join(' ');
      el.insertAdjacentHTML('beforeend', btn(en || el.textContent, 'Lees de voorbeelden voor'));
    });
  }
  new MutationObserver(enhance).observe(document.documentElement, { childList: true, subtree: true });

  function setDys(on) {
    document.documentElement.classList.toggle('dysview', on);
    store.set('dysview', on);
    document.querySelectorAll('[data-dysview]').forEach(b => b.setAttribute('aria-pressed', on ? 'true' : 'false'));
  }
  const startDys = () => setDys(!!store.get('dysview', false));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startDys); else startDys();

  document.addEventListener('click', e => {
    const s = e.target.closest('.spk'); if (s) { e.preventDefault(); speak(s.dataset.say, s); return; }
    const a = e.target.closest('[data-dysview]'); if (a) setDys(!document.documentElement.classList.contains('dysview'));
  });

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      try { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; }
      catch (e2) { return false; }
    }
  }
  return { store, speak, btn, canSpeak, copy };
})();
