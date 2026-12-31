/* שכבת הנתונים. המסכים מכירים רק את הפונקציות האלה: all / save / remove / undo.
   בהדגמה הנתונים בדפדפן. בגרסה האמיתית מחליפים את הקובץ הזה בחיבור ל-Firestore, והמסכים לא משתנים. */
let Store = (() => {
  const KEY = 'mevoot_sheli_demo_v1'; let data, prev = null;
  const put = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} };
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!data || !data.staff) data = seed();
  const mark = () => { prev = JSON.stringify(data); };
  return {
    live: false, uid: null, person: null, can: () => true,
    all: c => data[c] || [],
    get: (c, id) => (data[c] || []).find(r => r.id === id),
    save(c, r) { mark(); const i = data[c].findIndex(x => x.id === r.id); if (i < 0) data[c].push({ ...r, id: 'n' + Date.now().toString(36) }); else data[c][i] = { ...data[c][i], ...r }; put(); },
    remove(c, id) { mark(); data[c] = data[c].filter(r => r.id !== id); put(); },
    undo() { if (prev) { data = JSON.parse(prev); prev = null; put(); } },
    reset() { mark(); data = seed(); put(); }
  };
})();
