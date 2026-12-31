/* שכבת הנתונים האמיתית: כניסה במייל וסיסמה (אותו חשבון כמו בשאר המערכות) ושמירה ב-Firestore. אותן פונקציות כמו בהדגמה.
   כל אוסף נטען רק כשמסך מבקש אותו, כדי להישאר במכסה החינמית. */
import * as F from './vendor/firebase.js';
export function start({ render, fail }) {
  const app = F.initializeApp(FIREBASE), auth = F.getAuth(app), db = F.getFirestore(app);
  if (FIREBASE.emulator) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8085);
 }
  const shell = document.querySelector('#shell'), nav = document.querySelector('#nav'), main = document.querySelector('#main'), bar = document.querySelector('#demo'), q = document.querySelector('#q');
  let subs = {}, cache = {}, last = null, stopMe = null, wait = 0;
  const later = () => { clearTimeout(wait); wait = setTimeout(() => Store.person && render(), 30); };
  const clear = () => { clearTimeout(wait); Object.values(subs).forEach(f => f()); subs = {}; cache = {}; last = null; Store.person = null; document.querySelector('#dlg').close(); };
  const gate = (text, btn) => { nav.hidden = q.hidden = bar.hidden = true; main.className = 'gate'; main.replaceChildren(); const h = document.createElement('h1'), p = document.createElement('p'); h.textContent = 'מבואות שלי'; p.textContent = text; main.append(h, p);
    if (btn) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = btn[0]; b.onclick = btn[1]; main.append(b); } };
  const err = c => /network/.test(c) ? 'אין חיבור כרגע. בדקו את האינטרנט ונסו שוב.' : /too-many/.test(c) ? 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.' : /code/.test(c) ? 'הקוד לא נכון. נסו שוב.' : 'המייל או הסיסמה לא נכונים.';
  const login = msg => { gate('הכניסה למורשים בלבד, עם המייל והסיסמה הרגילים.'); let rs = null;
    const f = document.createElement('form'); f.className = 'login'; f.innerHTML = '<label>מייל<input id="lm" type="email" autocomplete="username" required></label><label>סיסמה<input id="lp" type="password" autocomplete="current-password" required></label><label hidden>הקוד מהאפליקציה בטלפון (6 ספרות)<input id="lc" inputmode="numeric" autocomplete="one-time-code"></label><p id="lerr" class="late" role="alert"></p><button class="btn">כניסה</button> <button type="button" class="btn s" id="lr">כניסה ראשונה או שכחתי סיסמה</button>';
    main.append(f); const $ = s => f.querySelector(s), say = t => { $('#lerr').textContent = t; }; if (msg) say(msg);
    f.addEventListener('submit', async e => { e.preventDefault(); e.stopPropagation(); say('');
      try { if (rs) await rs.resolveSignIn(F.TotpMultiFactorGenerator.assertionForSignIn(rs.hints[0].uid, $('#lc').value.replace(/\D/g, ''))); else { await F.setPersistence(auth, F.browserLocalPersistence); await F.signInWithEmailAndPassword(auth, $('#lm').value.trim(), $('#lp').value); } }
      catch (x) { if (x.code === 'auth/multi-factor-auth-required') { rs = F.getMultiFactorResolver(auth, x); $('#lc').parentElement.hidden = false; $('#lc').focus(); } else say(err(x.code || '')); } });
    $('#lr').onclick = async () => { const m = $('#lm').value.trim(); if (!m) return say('כתבו קודם את המייל למעלה.'); auth.languageCode = 'he'; try { await F.sendPasswordResetEmail(auth, m); } catch (x) { if (/network|too-many/.test(x.code)) return say(err(x.code)); } say('אם המייל רשום אצלנו, נשלח אליו קישור לבחירת סיסמה. כדאי לבדוק גם בספאם.'); }; };
  const out = () => { stopMe?.(); stopMe = null; clear(); return F.signOut(auth); };
  const can = c => { const p = Store.person; return !!p && (p.role === 'director' || (c === 'staff' ? p.units.length > 0 : c === 'cands' ? p.role === 'intake' : c !== 'people')); };
  const watch = c => { const p = Store.person, col = F.collection(db, c); subs[c] = F.onSnapshot(c === 'staff' && p.role !== 'director' ? F.query(col, F.where('unit', 'in', p.units)) : col, s => { cache[c] = s.docs.map(d => ({ ...d.data(), id: d.id })); later(); }, () => { cache[c] = []; later(); }); };
  const write = (c, id, data) => { const b = F.writeBatch(db), ref = F.doc(db, c, id); if (data) { const { id: _, ...v } = data; for (const k in v) if (v[k] === undefined) delete v[k]; b.set(ref, v); } else b.delete(ref);
    b.set(F.doc(F.collection(db, 'log')), { by: Store.uid, at: F.serverTimestamp(), what: `${data ? 'save' : 'delete'} ${c}/${id}` }); b.commit().catch(() => { last = null; fail(); }); };
  Store = { live: true, uid: null, person: null, can,
    all(c) { if (!can(c)) return []; if (!subs[c]) watch(c); const r = cache[c] || []; return c === 'stats' ? ['bog', 'tze', 'aca'].map(u => r.find(x => x.id === u) || { id: u, unit: u, cnt: 0, cap: 0, att: 0, risk: 0, note: 'עוד לא הוזנו נתונים.', upd: '' }) : r; },
    get(c, id) { return this.all(c).find(r => r.id === id); },
    save(c, r) { const old = r.id && this.get(c, r.id), id = r.id || F.doc(F.collection(db, c)).id; last = { c, id, old: old && { ...old } }; write(c, id, { ...old, ...r }); },
    remove(c, id) { last = { c, id, old: this.get(c, id) }; write(c, id, null); },
    undo() { if (last) { const l = last; last = null; if (l.old || !['stats', 'people'].includes(l.c)) write(l.c, l.id, l.old || null); } }, reset() {} };
  F.onAuthStateChanged(auth, u => { stopMe?.(); stopMe = null; clear(); if (!u) return login();
    if (!u.emailVerified) return gate('צריך לאמת את המייל פעם אחת. שולחים קישור לבחירת סיסמה, בוחרים סיסמה ונכנסים שוב.', ['שליחת קישור למייל', async () => { await F.sendPasswordResetEmail(auth, u.email).catch(() => {}); await out(); login('שלחנו קישור למייל. כדאי לבדוק גם בספאם.'); }]);
    gate('בודק הרשאה.'); Store.uid = u.email.toLowerCase();
    stopMe = F.onSnapshot(F.doc(db, 'people', Store.uid), s => { const p = s.data(); if (!p?.active || !ROLES[p.role]) { clear(); return gate(`לחשבון ${u.email} אין הרשאה. פנו למי שמנהל/ת את המערכת.`, ['כניסה עם חשבון אחר', out]); }
      if (Store.person && (Store.person.role !== p.role || String(Store.person.units) !== String(p.units))) clear(); Store.person = { ...p, units: p.units || [] }; nav.hidden = q.hidden = bar.hidden = false; main.className = '';
      bar.textContent = `${p.name || u.email}, ${ROLES[p.role].n}. שלב ניסיון: לא מכניסים עדיין נתוני אמת. `; const b = document.createElement('button'); b.textContent = 'יציאה מכל המערכות'; b.onclick = out; bar.append(b); render(); }, () => gate('לא הצלחנו לבדוק את ההרשאה. רעננו את הדף.', ['יציאה', out])); });
  // יציאה אחרי 4 שעות בלי פעילות. הסימון משותף לכל המערכות, כדי שלא נוציא אנשים באמצע עבודה במערכת אחרת
  const KEY = 'bogeret_last_act'; let seen = 0; const act = () => { const n = Date.now(); if (auth.currentUser && n - seen > 15e3) { seen = n; try { localStorage.setItem(KEY, String(n)); } catch (e) {} } };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, act, { passive: true, capture: true }));
  setInterval(() => { const l = +localStorage.getItem(KEY); if (auth.currentUser && l && Date.now() - l > 4 * 36e5) out(); }, 30e3);
}
