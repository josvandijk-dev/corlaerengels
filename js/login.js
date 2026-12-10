/* Inloggen met Google (alleen schoolaccounts) en resultaten bewaren in Firebase.
   Werkt dit bestand niet (geen internet, Firebase geblokkeerd)? Dan werken de oefeningen gewoon zonder inloggen. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, getDocs, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyA3--KJqwUJkhGycMgT6BAlVLse7CzsPzA',
  authDomain: 'corlaer-bbad2.firebaseapp.com',
  projectId: 'corlaer-bbad2',
  storageBucket: 'corlaer-bbad2.firebasestorage.app',
  messagingSenderId: '503128767228',
  appId: '1:503128767228:web:fdfdf36cd04d9350967579'
};
const DOMEIN = 'corlaercollege.nl';
/* Alleen deze accounts zien de docentenpagina (ook vastgelegd in de Firestore-regels). */
const DOCENTEN = ['jvandijk@corlaercollege.nl'];

const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lc = s => String(s || '').toLowerCase();
const voornaam = n => String(n || '').trim().split(/\s+/)[0] || '';
const normKlas = k => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const CE = {
  user: null, profile: null, isTeacher: false, loaded: false,
  get naam() { return CE.profile?.naam || CE.user?.displayName || ''; },
  get voornaam() { return voornaam(CE.naam); },
  async signIn() {
    const p = new GoogleAuthProvider();
    p.setCustomParameters({ hd: DOMEIN, prompt: 'select_account' });
    try { await signInWithPopup(auth, p); }
    catch (e) {
      if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code))
        toast(e.code === 'auth/popup-blocked' ? 'Je browser blokkeerde het inlogvenster. Sta pop-ups toe voor deze site en probeer het opnieuw.' : 'Inloggen lukte niet. Probeer het nog eens.');
    }
  },
  signOut() { return signOut(auth); },
  async setKlas(klas) {
    if (!CE.user) return false;
    const data = { naam: CE.user.displayName || '', email: lc(CE.user.email), klas: normKlas(klas), t: serverTimestamp() };
    try { await setDoc(doc(db, 'users', CE.user.uid), data, { merge: true }); CE.profile = { ...CE.profile, ...data }; emit(); return true; }
    catch (e) { console.warn(e); toast('Je klas opslaan lukte niet. Probeer het later nog eens.'); return false; }
  },
  /* één document per poging: wordt na elk afgerond deel bijgewerkt */
  async saveAttempt(id, data) {
    if (!CE.user || CE.isTeacher) return false;
    try {
      await setDoc(doc(db, 'results', CE.user.uid + '_' + id), {
        ...data, uid: CE.user.uid, naam: CE.naam, email: lc(CE.user.email), klas: CE.profile?.klas || '', t: serverTimestamp()
      }, { merge: true });
      return true;
    } catch (e) { console.warn('Opslaan lukte niet', e); return false; }
  },
  async myResults() {
    if (!CE.user) return [];
    const s = await getDocs(query(collection(db, 'results'), where('uid', '==', CE.user.uid)));
    return s.docs.map(d => ({ id: d.id, ...d.data(), t: d.data().t?.toDate?.() || null })).sort((a, b) => (b.t || 0) - (a.t || 0));
  },
  async allResults() {
    const s = await getDocs(collection(db, 'results'));
    return s.docs.map(d => ({ id: d.id, ...d.data(), t: d.data().t?.toDate?.() || null }));
  }
};
window.CE = CE;
const emit = () => { ui(); window.dispatchEvent(new CustomEvent('ce-change', { detail: CE })); };

onAuthStateChanged(auth, async user => {
  CE.user = null; CE.profile = null; CE.isTeacher = false;
  if (user) {
    const mail = lc(user.email), teacher = DOCENTEN.map(lc).includes(mail);
    if (!teacher && !mail.endsWith('@' + DOMEIN)) {
      await signOut(auth);
      toast('Log in met je account van school (@' + DOMEIN + ').');
    } else {
      CE.user = user; CE.isTeacher = teacher;
      try { const d = await getDoc(doc(db, 'users', user.uid)); CE.profile = d.exists() ? d.data() : null; } catch (e) { CE.profile = null; }
    }
  }
  CE.loaded = true; emit();
  if (CE.user && !CE.isTeacher && !CE.profile?.klas) askKlas();
});

/* ---------- knoppen in de kop, klas-venster, meldingen ---------- */
const css = `.ce-login{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ce-login .who{font:600 14px Lexend,sans-serif;color:#fff;white-space:nowrap}
.ce-btn{font:600 14px Lexend,sans-serif;border:0;border-radius:99px;min-height:40px;padding:8px 14px;background:#fff;color:#1f4fd8;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.ce-btn.ghost{background:rgba(255,255,255,.15);color:#fff}
.ce-login .ce-btn{color:#1f4fd8}.ce-login .ce-btn.ghost{color:#fff}
.ce-dlg input::placeholder{text-transform:none}
.ce-btn:focus-visible{outline:3px solid #ffc93c;outline-offset:2px}
.ce-dlg{position:fixed;inset:0;background:rgba(15,19,32,.55);display:grid;place-items:center;z-index:50;padding:16px}
.ce-dlg form{background:#fff;color:#151826;border-radius:20px;padding:24px;max-width:420px;width:100%;font:16px/1.5 Lexend,sans-serif}
.ce-dlg h2{margin:0 0 6px;font-size:24px}.ce-dlg p{margin:0 0 14px;color:#596079}
.ce-dlg input{font:20px Lexend,sans-serif;width:100%;padding:10px 12px;border:2px solid #dde2ee;border-radius:12px;text-transform:uppercase;margin-bottom:14px}
.ce-dlg button{font:600 17px Lexend,sans-serif;border:0;border-radius:12px;padding:12px 22px;background:#1f4fd8;color:#fff;cursor:pointer;min-height:48px}
.ce-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#151826;color:#fff;border-radius:14px;padding:12px 18px;font:15px Lexend,sans-serif;z-index:60;max-width:min(92vw,520px)}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

function ui() {
  const host = document.querySelector('.top .in, .head .in'); if (!host) return;
  let box = document.getElementById('ce-login');
  if (!box) { box = document.createElement('div'); box.id = 'ce-login'; box.className = 'ce-login'; host.appendChild(box); }
  if (!CE.user) { box.innerHTML = `<button class="ce-btn" data-ce="in">Inloggen met Google</button>`; return; }
  box.innerHTML = `<span class="who">${esc(CE.voornaam)}${CE.profile?.klas ? ' · ' + esc(CE.profile.klas) : ''}</span>` +
    (CE.isTeacher && !location.pathname.startsWith('/docent') ? `<a class="ce-btn" href="/docent/">Docentenpagina</a>` : '') +
    `<button class="ce-btn ghost" data-ce="out">Uitloggen</button>`;
}
function askKlas() {
  if (document.querySelector('.ce-dlg')) return;
  const d = document.createElement('div'); d.className = 'ce-dlg';
  d.innerHTML = `<form><h2>In welke klas zit je?</h2><p>Dan kan je docent je resultaten bij de goede klas zien. Je hoeft dit maar één keer in te vullen.</p>
<label for="ce-klas" style="font-weight:600;display:block;margin-bottom:6px">Klas</label><input id="ce-klas" autocomplete="off" placeholder="Bijvoorbeeld 2K3" maxlength="8" required><button>Opslaan</button></form>`;
  document.body.appendChild(d);
  const inp = d.querySelector('input'); setTimeout(() => inp.focus(), 50);
  d.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault(); const k = normKlas(inp.value);
    if (k.length < 2) { inp.focus(); return; }
    if (await CE.setKlas(k)) d.remove();
  });
}
function toast(msg) {
  const t = document.createElement('div'); t.className = 'ce-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 6000);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ce]'); if (!b) return;
  if (b.dataset.ce === 'in') CE.signIn();
  if (b.dataset.ce === 'out') CE.signOut();
  if (b.dataset.ce === 'klas') askKlas();
});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else ui();
