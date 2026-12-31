{
const $ = s => document.querySelector(s), e = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TODAY = () => iso(new Date()), dt = s => s ? s.split('-').reverse().slice(0,2).map(Number).join('.') + (s.slice(0,4) !== TODAY().slice(0,4) ? '.' + s.slice(2,4) : '') : '';
const diff = (a, b) => Math.round((new Date(a + 'T12:00') - new Date(b + 'T12:00')) / 864e5);
let role = 'director', sub = {}, month = 0, shown = '', q = '', open = null;
try { role = localStorage.getItem('mevoot_sheli_role') || role; } catch (x) {} if (!ROLES[role]) role = 'director';
const me = () => Store.person ? { ...ROLES[role], units: Store.person.units } : ROLES[role], uid = () => Store.uid || role, rn = k => ROLES[k]?.n || k, can = t => ['forum','calendar'].includes(t) || me().edit.includes(t), sees = u => role === 'director' || me().units.includes(u);
const own = u => role === 'director' || u === 'all' || me().units.includes(u);
const A = c => Store.all(c), by = k => (a, b) => a[k] < b[k] ? -1 : 1;
const late = t => t.st !== 'done' && t.due < TODAY();
const mayDel = (k, r) => k !== 'stats' && k !== 'people' && (role === 'director' || !['tasks','posts'].includes(k) || r.by === uid());
const mayTask = t => role === 'director' || t.who === role || t.by === uid() || me().units.includes(t.unit);
const head = (t, p, btn) => `<div class="head"><div><h1>${t}</h1><p>${p}</p></div><div>${btn || ''}</div></div>`;
const add = (k, t) => `<button class="btn" data-a="form" data-k="${k}">${t}</button>`;
const edit = (k, id) => `<button class="ic" data-a="form" data-k="${k}" data-id="${e(id)}">עריכה</button>`;
const tabs = (v, list) => `<div class="tabs">${list.map(([k, t]) => `<button data-a="sub" data-v="${v}" data-k="${k}" aria-pressed="${sub[v] === k}">${t}</button>`).join('')}</div>`;
const meter = (t, v, pct) => `<div class="m"><span>${t}</span><b>${v}</b><div class="bar"><i style="width:${Math.min(100, pct || 0)}%"></i></div></div>`;
const list = (a, f, none) => a.length ? `<ul class="list">${a.map(f).join('')}</ul>` : `<p class="empty">${none}</p>`;
const taskRow = t => `<li class="${t.st === 'done' ? 'done' : ''}"><input type="checkbox" data-a="tick" data-id="${e(t.id)}" aria-label="בוצע: ${e(t.t)}" ${t.st === 'done' ? 'checked' : ''} ${mayTask(t) ? '' : 'disabled'}><div><b>${e(t.t)}</b><br><small>${e(rn(t.who))}, ${UNITS[t.unit]}, <span class="${late(t) ? 'late' : ''}">${late(t) ? 'באיחור, ' : 'עד '}${dt(t.due)}</span></small></div>${mayTask(t) ? edit('tasks', t.id) : ''}</li>`;

const alerts = () => [
  ...A('tasks').filter(late).map(t => ['משימה באיחור', t.t, UNITS[t.unit], 'forum']),
  ...A('stats').filter(s => diff(TODAY(), s.upd) > 4).map(s => ['נתונים לא עדכניים', `לא עודכן ${diff(TODAY(), s.upd)} ימים`, UNITS[s.unit], 'overview']),
  ...A('staff').filter(s => sees(s.unit)).flatMap(s => [diff(TODAY(), s.talk) > 60 && ['שיחה אישית', `${s.n}: ${diff(TODAY(), s.talk)} ימים מהשיחה האחרונה`, UNITS[s.unit], 'staff'], s.aid && diff(s.aid, TODAY()) < 30 && ['עזרה ראשונה', `${s.n}: ${s.aid < TODAY() ? 'פג' : 'יפוג'} ב-${dt(s.aid)}`, UNITS[s.unit], 'staff']].filter(Boolean)),
  ...A('intake').filter(i => i.date >= TODAY() && i.reg / i.cap >= .9).map(i => ['קליטה', `${i.t} כמעט מלא: ${i.reg} מתוך ${i.cap}`, dt(i.date), 'intake'])];

const V = {
  overview() { const al = alerts(), ev = A('events').filter(x => x.to >= TODAY()).sort(by('from')).slice(0, 5);
    return head('סקירה', 'תמונת מצב משלוש השכבות. כל שכבה מעבירה לכאן מספרים מסכמים בלבד.') +
    `<div class="units">${A('stats').map(s => `<div><h2>${UNITS[s.unit]}</h2><span class="num">${s.cnt}</span> חניכים מתוך ${s.cap} מקומות
      ${meter('נוכחות השבוע', s.att + '%', s.att)}${meter('במעקב מוגבר', s.risk, s.risk / s.cnt * 100)}<p style="margin-top:12px">${e(s.note)}</p><small class="mut">עודכן ${dt(s.upd)}</small> ${can('overview') && sees(s.unit) ? edit('stats', s.id) : ''}</div>`).join('')}</div>
    <div class="cols"><section><h2>דורש טיפול (${al.length})</h2>${list(al, a => `<li><div><b>${e(a[1])}</b><br><small>${a[0]}, ${e(a[2])}</small></div><a class="ic" style="display:grid;place-items:center;text-decoration:none" href="#${a[3]}" ${a[3] === 'forum' ? 'data-a="sub" data-v="forum" data-k="tasks"' : ''}>מעבר</a></li>`, 'אין כרגע דבר שדורש טיפול.')}</section>
    <section><h2>האירועים הקרובים</h2>${list(ev, evRow, 'אין אירועים קרובים.')}</section></div>`; },
  forum() { sub.forum ??= 'proto'; const s = sub.forum, aud = { staff: 'צוות', kids: 'חניכים', parents: 'הורים' }[s];
    const btn = s === 'tasks' ? add('tasks', 'משימה חדשה') : LINKS[s] ? '' : add('posts', 'הודעה חדשה');
    return head('פורום מוביל', 'פרוטוקול, תעודות, משימות וקשר עם הצוות, החניכים וההורים.', btn) + tabs('forum', [['proto','פרוטוקול'],['certs','תעודות'],['tasks','משימות'],['staff','קשר עם הצוות'],['kids','קשר עם החניכים'],['parents','קשר עם ההורים']]) +
    (LINKS[s] ? linked(s) : s === 'tasks' ? list([...A('tasks')].sort((a, b) => (a.st === 'done') - (b.st === 'done') || by('due')(a, b)), taskRow, 'אין משימות. אפשר להוסיף את הראשונה.')
    : list(A('posts').filter(p => p.aud === aud).sort(by('date')).reverse(), p => `<li><div><b>${e(p.t)}</b><br><small>${e(p.byName || rn(p.by))}, ${UNITS[p.unit]}, ${dt(p.date)}${p.need ? ', נדרש: ' + e(p.need) : ''}</small></div>${p.by === uid() || role === 'director' ? edit('posts', p.id) : ''}</li>`, 'אין הודעות.') +
      `<p class="note">בהדגמה ההודעה נרשמת ולא נשלחת לאיש. ${s === 'staff' ? '' : 'מעקב אישי אחרי חניך או משפחה נשאר בפורטל של השכבה, ולא כאן.'}</p>`); },
  intake() { const ed = can('intake'), open = ed;
    return head('קליטה', 'מהפנייה הראשונה ועד מחנה ההכנה.', ed ? add('intake', 'מועד חדש') : '') +
    `<h2>מועדים והרשמה</h2><div class="cols" style="gap:4px 40px;margin-bottom:28px">${[...A('intake')].sort(by('date')).map(i => `<div style="border-top:1px solid var(--l);padding:10px 0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div><b>${e(i.t)}</b>, ${dt(i.date)}<br><small class="mut">${e(i.place)}</small></div>${ed ? edit('intake', i.id) : ''}</div>${meter('רשומים', `${i.reg} מתוך ${i.cap}`, i.reg / i.cap * 100)}</div>`).join('')}</div>
    <div class="head" style="margin-bottom:10px"><h2 style="margin:0">מועמדים לפי שלב</h2>${open ? add('cands', 'מועמד/ת') : ''}</div>${!Store.can('cands') ? '<p class="empty">לוח המועמדים פתוח רק להנהלת הפנימייה ולצוות הקליטה.</p>' : open ? `<div class="board">${STAGES.map((s, n) => { const c = A('cands').filter(x => x.st === n); return `<div><h3><span>${s}</span><span>${c.length}</span></h3>${c.map(x => `<div class="cand"><b>${e(x.code)}</b><br>שכבה ${e(x.layer)}${n < 5 ? `<button class="ic" data-a="next" data-id="${e(x.id)}">לשלב הבא</button>` : ''}<button class="ic" data-a="form" data-k="cands" data-id="${e(x.id)}">עריכה</button></div>`).join('')}</div>`; }).join('')}</div><p class="note">מועמדים מופיעים כאן במספר ולא בשם. החיבור בין מספר לשם יישמר ברשימה נפרדת של צוות הקליטה.</p>`
      : `<div class="board">${STAGES.map((s, n) => `<div><h3>${s}</h3><span class="num">${A('cands').filter(x => x.st === n).length}</span></div>`).join('')}</div><p class="note">בתפקיד הזה רואים כמויות בלבד.</p>`}`; },
  lead() { sub.lead ??= 'מובילים'; const g = A('groups').filter(x => x.body === sub.lead);
    return head('מנהיגות צעירה', 'גוף המובילים וימאות.', can('lead') ? add('groups', 'קבוצה חדשה') : '') + tabs('lead', [['מובילים','גוף המובילים'],['ימאות','ימאות']]) +
    `<p><span class="num">${g.reduce((a, x) => a + +x.cnt, 0)}</span> משתתפים ב-${g.length} קבוצות</p>` + list(g, x => `<li><div><b>${e(x.n)}</b> <span class="tag">${x.cnt} משתתפים</span><br><small>${e(x.lead)}. הפעילות הבאה: ${e(x.act)}, ${dt(x.next)}</small></div>${can('lead') ? edit('groups', x.id) : ''}</li>`, 'אין קבוצות.'); },
  program() { sub.program ??= 'חוג'; const a = A('acts').filter(x => x.type === sub.program);
    return head('תוכנית מלווה', 'חוגים ופרויקטים, תפוסה ואחראים.', can('program') ? add('acts', 'חוג או פרויקט חדש') : '') + tabs('program', [['חוג','חוגים'],['פרויקט','פרויקטים']]) +
    list(a, x => `<li><div><b>${e(x.n)}</b> <span class="tag">${e(x.st)}</span><br><small>${e(x.dayt)}, ${e(x.lead)}</small>${meter('משתתפים', `${x.cnt} מתוך ${x.cap}`, x.cnt / x.cap * 100)}</div>${can('program') ? edit('acts', x.id) : ''}</li>`, 'אין פעילויות.'); },
  calendar() { sub.calendar ??= 'month'; const n = new Date(), f = new Date(n.getFullYear(), n.getMonth() + month, 1, 12);
    const title = f.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }), nav = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><button class="ic" data-a="mon" data-n="-1">הקודם</button><h2 style="margin:0">${title}</h2><button class="ic" data-a="mon" data-n="1">הבא</button><button class="ic" data-a="mon" data-n="0">היום</button></div>`;
    let body;
    if (sub.calendar === 'month') { const st = new Date(f); st.setDate(1 - f.getDay()); let c = ''; const inM = A('events').filter(x => x.to >= iso(f) && x.from <= iso(new Date(f.getFullYear(), f.getMonth() + 1, 0, 12))).sort(by('from'));
      for (let i = 0; i < 42; i++) { const d = new Date(st); d.setDate(st.getDate() + i); const s = iso(d); c += `<div class="${d.getMonth() !== f.getMonth() ? 'out' : ''} ${s === TODAY() ? 'now' : ''}">${d.getDate()}${A('events').filter(x => x.from <= s && x.to >= s).map(x => `<button class="ev k${x.kind}" data-a="form" data-k="events" data-id="${e(x.id)}" aria-label="${e(x.t)}">${e(x.t)}</button>`).join('')}</div>`; }
      body = nav + `<div class="cal">${['א','ב','ג','ד','ה','ו','ש'].map(x => `<div class="h">${x}</div>`).join('')}${c}</div><h2 style="margin-top:22px">אירועי החודש</h2>${list(inM, evRow, 'אין אירועים בחודש הזה.')}`;
    } else { const s0 = iso(f), end = iso(new Date(f.getFullYear(), f.getMonth() + 6, 1, 12)), tot = diff(end, s0);
      body = nav + `<div class="scroll"><div class="gantt"><div class="gr"><b></b><div class="mo">${[0,1,2,3,4,5].map(i => `<span>${new Date(f.getFullYear(), f.getMonth() + i, 1).toLocaleDateString('he-IL', { month: 'long' })}</span>`).join('')}</div></div>
      ${KINDS.map((k, n) => { const ends = []; const bars = A('events').filter(x => x.kind == n && x.to >= s0 && x.from < end).sort(by('from')).map(x => { const a = Math.max(0, diff(x.from, s0)), b = Math.min(tot, diff(x.to, s0) + 1), w = Math.max(b - a, x.t.length * 2.4); let r = ends.findIndex(z => z <= a); if (r < 0) r = ends.length; ends[r] = a + w; const o = a + w > tot ? `inset-inline-end:0` : `inset-inline-start:${a / tot * 100}%`; return `<button class="ev k${n}" style="${o};width:${w / tot * 100}%;top:${7 + r * 34}px" data-a="form" data-k="events" data-id="${e(x.id)}" title="${e(x.t)} ${dt(x.from)}">${e(x.t)}</button>`; }).join(''); return `<div class="gr"><b>${k}</b><div class="tr" style="min-height:${14 + Math.max(1, ends.length) * 34}px">${bars}</div></div>`; }).join('')}</div></div><p class="mut">אירוע קצר מוצג ברצועה רחבה מהאורך שלו, כדי שאפשר יהיה לקרוא את השם. לחיצה מציגה את התאריכים.</p>`; }
    return head('יומן פנימייה', 'יומן אחד לכל השכבות, בתצוגת חודש או גאנט.', add('events', 'אירוע חדש')) + tabs('calendar', [['month','חודש'],['gantt','גאנט חצי שנתי']]) + body; },
  staff() { sub.staff ??= 'cards'; const p = A('staff').filter(s => sees(s.unit));
    if (!p.length && role !== 'director' && !me().units.length) return head('צוות', 'כרטיסי צוות, נע"ת והכשרות.') + '<p class="empty">בתפקיד הזה אין צוות ישיר, ולכן כרטיסי הצוות לא מוצגים.</p>';
    return head('צוות', role === 'director' ? 'כל הצוות.' : `רק הצוות של ${UNITS[me().units[0]]}.`, can('staff') ? add('staff', 'איש או אשת צוות') : '') + tabs('staff', [['cards','כרטיסי צוות'],['naat','נע"ת'],['train','הכשרות ושיחות']]) +
    (sub.staff === 'cards' ? `<div class="ppl">${p.map(s => `<div><h3>${e(s.n)}</h3><p class="mut">${e(s.title)}, ${UNITS[s.unit]}</p>${s.naat ? `<span class="tag">${e(s.naat)}</span>` : ''}<p style="margin-top:8px">שיחה אחרונה: ${dt(s.talk)}</p><button class="ic" data-a="talk" data-id="${e(s.id)}">הייתה שיחה היום</button> ${edit('staff', s.id)}</div>`).join('')}</div>`
    : sub.staff === 'naat' ? `<p>נוסף על תפקיד: מי אחראי על מה מעבר לתפקיד הרגיל.</p><div class="scroll"><table><tr><th>תחום אחריות</th><th>אחראי/ת</th><th>שכבה</th></tr>${p.filter(s => s.naat).map(s => `<tr><td>${e(s.naat)}</td><td>${e(s.n)}</td><td>${UNITS[s.unit]}</td></tr>`).join('')}</table></div><p class="note">בלי נע"ת כרגע: ${p.filter(s => !s.naat).map(s => e(s.n)).join(', ') || 'אין'}</p>`
    : `<div class="scroll"><table><tr><th>שם</th><th>עזרה ראשונה</th><th>שיחה אחרונה</th></tr>${p.map(s => `<tr><td>${e(s.n)}</td><td class="${s.aid && diff(s.aid, TODAY()) < 30 ? 'late' : ''}">${s.aid ? `${s.aid < TODAY() ? 'פג ב-' : 'בתוקף עד '}${dt(s.aid)}` : 'חסר'}</td><td class="${diff(TODAY(), s.talk) > 60 ? 'late' : ''}">${dt(s.talk)}</td></tr>`).join('')}</table></div>`) + '<p class="note">בהדגמה נשמר רק תאריך השיחה. תוכן שיחות ייכנס אחרי בדיקת האבטחה ואישור הרשת.</p>'; },
  portals() { const P = [['bog','הפורטל קיים ופעיל, ובו גם המיפויים והספר הכחול. הכניסה עם המשתמש הרגיל.','https://yuvalgiat21-svg.github.io/bogeret/'],['tze','הפורטל עוד לא הוקם.'],['aca','הפורטל עוד לא הוקם.']];
    return head('פורטלים של השכבות', 'כל שכבה עובדת בפורטל שלה, וכאן נמצא השער לכולם.') + `<div class="port">${P.map(p => `<div><h2>${UNITS[p[0]]}</h2><p>${p[1]}</p>${p[2] ? `<a class="btn s" href="${p[2]}" target="_blank" rel="noopener">פתיחת הפורטל</a>` : '<b>בהקמה</b>'}</div>`).join('')}</div>
    <div class="cols"><section><h2>מה עובר מהשכבה לכאן</h2><ul><li>מספר חניכים ומקומות</li><li>אחוז נוכחות שבועי</li><li>כמה חניכים במעקב מוגבר, בלי שמות</li><li>הערה קצרה של הרכז/ת</li></ul></section><section><h2>מה נשאר בשכבה</h2><ul><li>תיקים אישיים ושיחות עם חניכים</li><li>מידע רפואי ולימודי</li><li>פרטי קשר של משפחות</li></ul></section></div><p class="note">בהדגמה הנתונים מוזנים ידנית. החיבור האוטומטי לפורטלים ייבנה בהמשך.</p>`; },
  settings() { const ppl = Store.live && role === 'director' ? `<div class="head"><h2 style="margin:0">מי יכול להיכנס</h2>${add('people', 'משתמש/ת')}</div>${list(A('people'), p => `<li><div><b>${e(p.name)}</b> <span class="tag">${p.active ? 'פעיל/ה' : 'חסום/ה'}</span><br><small>${e(rn(p.role))}, <bdi>${e(p.id)}</bdi></small></div>${edit('people', p.id)}</li>`, 'טוען.')}<br>` : ''; const Y = ['overview','intake','lead','program','staff']; return head('הרשאות והגדרות', 'מי יכול לערוך כל לשונית. כל ההנהלה עורכת את הפורום ואת היומן.') + ppl + `<div class="scroll"><table><tr><th>תפקיד</th>${Y.map(y => `<th>${NAV.find(n => n[0] === y)[1]}</th>`).join('')}</tr>${Object.values(ROLES).map(r => `<tr><td>${r.n}</td>${Y.map(y => `<td>${r.edit.includes(y) ? (r.units.length === 1 ? 'השכבה שלו/ה' : 'עריכה') : y === 'staff' ? 'אין גישה' : y === 'intake' ? 'כמויות בלבד' : 'צפייה'}</td>`).join('')}</tr>`).join('')}</table></div><p class="note">${Store.live ? 'ההרשאות נאכפות בשרת. מי שלא ברשימה לא יכול/ה להיכנס.' : 'כאן ההגבלה היא במסך בלבד, לצורך ההדגמה. במערכת האמיתית אותן הרשאות ייאכפו בשרת.'}</p>`; }
};
const linked = s => { const l = LINKS[s]; return `<h2>${l.t}</h2><p>${l.d}</p><p><a class="btn" href="${l.url}" target="_blank" rel="noopener">פתיחת ${l.t}</a> ${Store.live && shown !== s ? `<button class="btn s" data-a="embed" data-k="${s}">הצגה כאן</button>` : ''}</p>
  ${Store.live && shown === s ? `<iframe class="frame" src="${l.url}" title="${l.t}"></iframe>` : ''}<p class="note">הכניסה היא עם אותו מייל וסיסמה של המערכת הקיימת. שום דבר לא מועתק לכאן, ולכן אין צורך לעדכן פעמיים.</p>`; };
const evRow = x => `<li><span class="tag" style="min-width:74px;text-align:center">${dt(x.from)}${x.to > x.from ? '–' + dt(x.to) : ''}</span><div><b>${e(x.t)}</b><br><small>${KINDS[x.kind]}</small></div></li>`;

const U = () => Object.entries(UNITS).filter(([k]) => own(k)), who = Object.entries(ROLES).map(([k, r]) => [k, r.n]), su = () => U().filter(([k]) => k !== 'all');
const F = {
  tasks: ['משימה', () => [['t','מה צריך לעשות'],['who','אחראי/ת',who],['unit','שכבה',U()],['due','עד מתי','date']], () => ({ due: day(7), st: 'open', who: role, by: uid() })],
  posts: ['הודעה', () => [['aud','למי',[['צוות','צוות'],['חניכים','חניכים'],['הורים','הורים']]],['unit','שכבה',U()],['t','תוכן ההודעה','area'],['need','מה נדרש מהם (לא חובה)','opt']], () => ({ aud: { kids: 'חניכים', parents: 'הורים' }[sub.forum] || 'צוות', by: uid(), byName: Store.person?.name || '', date: TODAY() })],
  intake: ['מועד קליטה', () => [['t','סוג המועד'],['date','תאריך','date'],['place','מקום'],['cap','מספר מקומות','number'],['reg','רשומים','number']], () => ({ date: day(14), reg: 0, cap: 40 })],
  groups: ['קבוצה', () => [['body','גוף',[['מובילים','מובילים'],['ימאות','ימאות']]],['n','שם הקבוצה'],['lead','אחראי/ת'],['cnt','משתתפים','number'],['act','הפעילות הבאה'],['next','מתי','date']], () => ({ body: sub.lead, next: day(7), cnt: 0 })],
  acts: ['פעילות', () => [['type','סוג',[['חוג','חוג'],['פרויקט','פרויקט']]],['n','שם'],['lead','אחראי/ת'],['dayt','יום ושעה'],['cnt','משתתפים','number'],['cap','מקומות','number'],['st','מצב',['פעיל','בתכנון','מלא'].map(x => [x, x])]], () => ({ type: sub.program, cnt: 0, cap: 15 })],
  events: ['אירוע', () => [['t','שם האירוע'],['from','מתאריך','date'],['to','עד תאריך','date'],['kind','סוג',KINDS.map((k, i) => [i, k])]], () => ({ from: TODAY(), to: TODAY(), kind: 1 })],
  staff: ['איש או אשת צוות', () => [['n','שם'],['title','תפקיד'],['unit','שכבה',su()],['naat','נע"ת (לא חובה)','opt'],['talk','שיחה אחרונה','date'],['aid','תוקף עזרה ראשונה','date']], () => ({ talk: TODAY(), aid: day(365) })],
  cands: ['מועמד/ת', () => [['code','מספר מועמד/ת (לא שם)'],['layer','שכבה',['ז','ח','ט','י','יא','יב','אקדמיה'].map(x => [x, x])],['st','שלב',STAGES.map((s, i) => [i, s])]], () => ({ st: 0, code: '' })],
  people: ['משתמש/ת', () => [...(open?.id ? [] : [['mail','המייל שאיתו נכנסים','email']]),['name','שם'],['role','תפקיד',who],['active','גישה',[['1','פעיל/ה'],['','חסום/ה']]]], () => ({ active: 1 })],
  stats: ['נתוני שכבה', () => [['cnt','מספר חניכים','number'],['cap','מקומות','number'],['att','אחוז נוכחות','number'],['risk','במעקב מוגבר (מספר בלבד)','number'],['note','הערה, בלי שמות','area']], () => ({})]
};
function form(k, id, vals) { const [t, fs, def] = F[k], r = { ...(vals || (id ? Store.get(k, id) : def())) }; open = { k, id }; if (k === 'people') r.active = r.active ? '1' : '';
  const opts = (ty, v) => v !== undefined && v !== '' && !ty.some(x => String(x[0]) === String(v)) ? [[v, UNITS[v] || v], ...ty] : ty;
  $('#dlg').innerHTML = `<form id="ff"><h2>${id ? 'עריכת' : 'הוספת'} ${t}</h2>${fs().map(([n, l, ty]) => `<label for="f-${n}">${l}${Array.isArray(ty) ? `<select id="f-${n}" name="${n}">${opts(ty, r[n]).map(([v, x]) => `<option value="${e(v)}" ${String(r[n]) === String(v) ? 'selected' : ''}>${e(x)}</option>`).join('')}</select>` : ty === 'area' ? `<textarea id="f-${n}" name="${n}" rows="3" required>${e(r[n])}</textarea>` : `<input id="f-${n}" name="${n}" type="${['date','number','email'].includes(ty) ? ty : 'text'}" ${ty === 'number' ? `min="${n === 'cap' ? 1 : 0}" ${n === 'att' ? 'max="100"' : ''}` : ''} ${ty === 'opt' ? '' : 'required'} value="${e(r[n])}">`}</label>`).join('')}<p id="ferr" class="late" role="alert"></p><div class="f"><button class="btn">שמירה</button><button type="button" class="btn s" data-a="close">ביטול</button>${id && mayDel(k, r) ? '<button type="button" class="btn s" data-a="del">מחיקה</button>' : ''}</div></form>`;
  if (!$('#dlg').open) $('#dlg').showModal(); }
function toast(t) { const b = $('#toast'); b.innerHTML = `${e(t)} <button data-a="undo">ביטול הפעולה</button>`; b.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => b.hidden = true, 6000); }
const fail = () => { const b = $('#toast'); b.textContent = 'השמירה לא הצליחה. בדקו את החיבור או את ההרשאה ונסו שוב.'; b.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => b.hidden = true, 8000); render(); };
const view = () => V[location.hash.slice(1)] ? location.hash.slice(1) : 'overview';
function search() { const S = [['tasks','משימה','t','forum'],['posts','הודעה','t','forum'],['events','אירוע','t','calendar'],['intake','קליטה','t','intake'],['groups','מנהיגות','n','lead'],['acts','תוכנית מלווה','n','program'],['staff','צוות','n','staff']];
  const r = S.flatMap(([c, l, k, v]) => A(c).filter(x => (c !== 'staff' || sees(x.unit)) && Object.values(x).join(' ').includes(q)).map(x => [x[k], l, v, c === 'tasks' ? 'tasks' : { 'צוות': 'staff', 'חניכים': 'kids', 'הורים': 'parents' }[x.aud] || '']));
  return head('תוצאות חיפוש', `${r.length} תוצאות עבור "${e(q)}"`) + list(r, x => `<li><div><b>${e(x[0])}</b><br><small>${x[1]}</small></div><a class="btn s" href="#${x[2]}" data-a="clear" data-k="${x[3]}">מעבר</a></li>`, 'לא נמצאו תוצאות.'); }
function render() { const v = view(); $('#nav').innerHTML = NAV.map(([k, t]) => `<a href="#${k}" ${!q && k === v ? 'aria-current="page"' : ''}>${t}</a>`).join(''); $('#main').innerHTML = q ? search() : V[v](); }
$('#role').innerHTML = Object.entries(ROLES).map(([k, r]) => `<option value="${k}" ${k === role ? 'selected' : ''}>${r.n}</option>`).join('');
$('#role').onchange = x => { role = x.target.value; try { localStorage.setItem('mevoot_sheli_role', role); } catch (y) {} render(); };
$('#q').oninput = x => { q = x.target.value.trim(); render(); };
addEventListener('hashchange', () => { q = ''; $('#q').value = ''; render(); $('#nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); scrollTo(0, 0); });
document.addEventListener('click', x => { const b = x.target.closest('[data-a]'); if (!b) return; const { a, k, id, v, n } = b.dataset;
  if (a === 'form') { if (k === 'events' && id && !Store.get(k, id)) return; form(k, id); }
  if (a === 'sub') { sub[v] = k; render(); }
  if (a === 'mon') { month = +n ? month + +n : 0; render(); }
  if (a === 'close') $('#dlg').close();
  if (a === 'del') { Store.remove(open.k, open.id); $('#dlg').close(); render(); toast('נמחק.'); }
  if (a === 'tick') { const t = Store.get('tasks', id); Store.save('tasks', { id, st: t.st === 'done' ? 'open' : 'done' }); render(); toast(t.st === 'done' ? 'המשימה נפתחה מחדש.' : 'סומן כבוצע.'); }
  if (a === 'next') { const c = Store.get('cands', id); Store.save('cands', { id, st: c.st + 1 }); render(); toast(`${c.code} עבר/ה ל${STAGES[c.st + 1]}.`); }
  if (a === 'talk') { Store.save('staff', { id, talk: TODAY() }); render(); toast('תאריך השיחה עודכן.'); }
  if (a === 'undo') { Store.undo(); $('#toast').hidden = true; render(); }
  if (a === 'reset') { Store.reset(); render(); toast('ההדגמה אופסה.'); }
  if (a === 'embed') { shown = k; render(); }
  if (a === 'clear') { if (k) sub.forum = k; q = ''; $('#q').value = ''; if (b.hash === location.hash) render(); } });
document.addEventListener('submit', x => { x.preventDefault(); const { k, id } = open, r = Object.fromEntries(new FormData(x.target)), old = id ? Store.get(k, id) : F[k][2]();
  for (const f of ['cnt','cap','att','risk','reg','kind','st']) if (f in r) if (f !== 'st' || k === 'cands') r[f] = +r[f];
  const bad = r.to < r.from ? 'תאריך הסיום מוקדם מתאריך ההתחלה.' : (r.reg ?? r.cnt ?? 0) > r.cap ? 'מספר הרשומים גדול ממספר המקומות.' : ''; if (bad) { $('#ferr').textContent = bad; return; }
  if (k === 'stats') r.upd = TODAY(); let nid = id; if (k === 'people') { nid = id || r.mail.trim().toLowerCase(); delete r.mail; r.active = !!r.active; r.units = ROLES[r.role].units.filter(u => u !== 'all'); if (r.role === 'director') r.units = []; }
  Store.save(k, { ...old, ...r, id: nid }); $('#dlg').close(); render(); toast('נשמר.'); });
$('#dlg').addEventListener('close', () => open = null);
const boot = s => { if (s?.sub) { sub = s.sub; month = s.month; } render(); if (s?.open) form(s.open.k, s.open.id, s.vals); };
window.claude?.hot?.snapshot?.(() => ({ sub, month, open, vals: open ? Object.fromEntries(new FormData($('#ff'))) : null }));
if (FIREBASE) { $('#rolebox').hidden = true; import('./store-live.js').then(m => m.start({ render: () => { if (Store.person) role = Store.person.role; render(); }, fail })).catch(() => { $('#main').innerHTML = '<p class="empty">המערכת לא נטענה. בדקו את החיבור לאינטרנט ורעננו את הדף.</p>'; }); }
else window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
