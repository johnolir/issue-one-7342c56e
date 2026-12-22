const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const KEY = 'masha-choices', WEEKS_SHOWN = 52;
const byId = Object.fromEntries(IDEAS.map(i => [i.id, i]));
const LISTS = { small: SMALL, life: LIFE };
const FILTERS = [['', 'Everything'], ['fast', 'Quickest money'], ['cheap', 'Under €50 to start'], ['noface', 'Without my face'], ['people', 'With people'], ['alone', 'Alone'], ['travel', 'Travel']];

const fits = (i, f) => !f || (f === 'fast' ? i.weeks[0] <= 2 : i.tags.includes(f));
const euro = n => '€' + n.toLocaleString('en-US');
const total = idea => idea.month.reduce((sum, [n, , each]) => sum + n * each, 0);
const when = ([a, b]) => b <= 10 ? `${a} to ${b} weeks` : `${Math.round(a / 4.3)} to ${Math.round(b / 4.3)} months`;
const ink = hex => { // black or white text, whichever reads better on this colour
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b > .179 ? '#000' : '#fff';
};
const paint = i => `--c:${i.color};--ink:${ink(i.color)}`;

/* what she chose, kept in this browser only */
const clean = raw => ({
  ideas: (raw?.ideas || []).filter(id => byId[id]),
  small: (raw?.small || []).filter(id => SMALL.some(x => x[0] === id)),
  life: (raw?.life || []).filter(id => LIFE.some(x => x[0] === id)),
  note: String(raw?.note || '').slice(0, 600),
});
let mine;
try { mine = clean(JSON.parse(localStorage.getItem(KEY))); } catch { mine = clean(); }
const save = next => { mine = next; try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* private window: choices last until the tab closes */ } sync(); };
const toggle = (list, id) => save({ ...mine, [list]: mine[list].includes(id) ? mine[list].filter(x => x !== id) : [...mine[list], id] });

/* pieces */
const photo = (i, lazy = 'loading="lazy"') => `<div class="photo"><img class="bw" src="img/${i.id}.webp" alt="" ${lazy}><img class="col" src="img/${i.id}.webp" alt="" ${lazy}></div>`;
const SAMPLES = {
  time: rows => `<div class="tl">${rows.map(([w, t, text]) => `<div style="flex-grow:${w}"><b>${t}</b><span>${text}</span></div>`).join('')}</div>`,
  sheet: rows => `<dl class="sheet">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`,
  cards: rows => `<ul class="deck">${rows.map(t => `<li>${t}</li>`).join('')}</ul>`,
  swatches: rows => `<div class="sw">${rows.map(([n, cs]) => `<figure><div>${cs.map(c => `<i style="background:${c}"></i>`).join('')}</div><figcaption>${n}</figcaption></figure>`).join('')}</div>`,
};
const monthHtml = i => `<p class="sum">${i.month.map(([n, what, each]) => `<span><b>${n}</b> ${what}</span><i>×</i><span><b>${euro(each)}</b></span>`).join('<i>+</i>')}<i>=</i><span class="tot"><b>${euro(total(i))}</b></span></p><p class="soft">Before costs and tax, unless it says “after costs” or “your part”.</p>`;

function ideaPage(i) {
  const at = IDEAS.indexOf(i), next = IDEAS[(at + 1) % IDEAS.length];
  return `<article style="${paint(i)}" data-idea="${i.id}">
    <a class="back" href="#ideas">All ideas</a>
    <div class="spread">
      ${photo(i, '')}
      <div class="open">
        <h1 tabindex="-1">${i.title}</h1>
        <p class="lede">${i.line}</p>
        <p class="why">You wrote: “${i.why}”.</p>
        <dl class="facts"><div><dt>Price</dt><dd>${i.price}</dd></div><div><dt>To start</dt><dd>${i.start}</dd></div><div><dt>First money</dt><dd>${when(i.weeks)}</dd></div></dl>
        <button class="big" data-pick="${i.id}"></button>
      </div>
    </div>
    <section><h2>How the money comes</h2><ol class="flow">${i.flow.map(f => `<li>${f}</li>`).join('')}</ol></section>
    <section class="two"><div><h2>From A to Z</h2><ol class="steps">${i.steps.map(s => `<li>${s}</li>`).join('')}</ol></div>
      <div class="side"><div class="now"><h3>Your first hour</h3><p>${i.hour}</p></div><div><h3>Be careful</h3><p>${i.trap}</p></div></div></section>
    <section><h2>${i.sample.title}</h2>${SAMPLES[i.sample.type](i.sample.rows)}</section>
    ${i.message ? `<section><h2>What to write</h2><blockquote id="msg">${i.message}</blockquote><button class="plain" data-copy="#msg">Copy this message</button></section>` : ''}
    <section class="two"><div><h2>One example month</h2>${monthHtml(i)}</div>
      <div class="side"><h3>In real life</h3><p>${i.proof}</p>${[i.link, i.source].filter(Boolean).map(([t, u]) => `<p><a href="${u}" target="_blank" rel="noopener">${t}</a></p>`).join('')}</div></section>
    <a class="next" href="#${next.id}">Next: ${next.title}</a>
  </article>`;
}

/* first render */
$$('[data-count]').forEach(e => e.textContent = IDEAS.length);
$('.filters').innerHTML = FILTERS.map(([k, t], n) => `<button data-filter="${k}" aria-pressed="${!n}">${t}</button>`).join('');
$('#wall').innerHTML = IDEAS.map(i => `<li data-idea="${i.id}" style="${paint(i)}"><a href="#${i.id}">${photo(i)}<h3>${i.title}</h3><p>${i.price}</p></a><button class="plus" data-pick="${i.id}" data-short></button></li>`).join('');
$('#chart').innerHTML = `<div class="axis" aria-hidden="true"><span></span><div>${[0, 3, 6, 9].map(m => `<i style="left:${m * 4.33 / WEEKS_SHOWN * 100}%">${m || 'now'}${m ? ' months' : ''}</i>`).join('')}</div><span></span></div>`
  + [...IDEAS].sort((a, b) => a.weeks[0] - b.weeks[0] || a.weeks[1] - b.weeks[1]).map(i => `<a href="#${i.id}" data-idea="${i.id}" style="${paint(i)}"><span>${i.title}</span><div><i style="left:${i.weeks[0] / WEEKS_SHOWN * 100}%;width:${(i.weeks[1] - i.weeks[0]) / WEEKS_SHOWN * 100}%"></i></div><b><span class="sr">First money in ${when(i.weeks)}. Example month: </span>${euro(total(i))}</b></a>`).join('');
$$('[data-list]').forEach(ul => ul.innerHTML = LISTS[ul.dataset.list].map(([id, t, how]) => `<li><label><input type="checkbox" value="${id}"><span><b>${t}</b>${how}</span></label></li>`).join(''));
$('#credits').textContent = [...new Set([...IDEAS.map(i => i.by), 'pixelatelier', 'svsokolov'])].map(n => '@' + n).join(', ');
$('#note').value = mine.note;

/* everything that depends on her choices */
function sync() {
  const picked = mine.ideas.map(id => byId[id]);
  $$('[data-idea]').forEach(e => e.classList.toggle('on', mine.ideas.includes(e.dataset.idea)));
  $$('[data-pick]').forEach(b => {
    const on = mine.ideas.includes(b.dataset.pick), name = byId[b.dataset.pick].title;
    b.setAttribute('aria-pressed', on);
    if ('short' in b.dataset) b.setAttribute('aria-label', `Choose: ${name}`);
    else b.textContent = on ? 'Chosen. Take it back?' : 'I want to try this';
  });
  $$('[data-list]').forEach(ul => $$('input', ul).forEach(x => x.checked = mine[ul.dataset.list].includes(x.value)));
  $('.cover').classList.toggle('on', picked.length > 0);
  $('.life').classList.toggle('on', mine.life.length > 0);
  const n = picked.length + mine.small.length + mine.life.length;
  $('#sent').textContent = '';
  $('#bar').hidden = !n;
  $('#bar').textContent = `${n} chosen. See my choices`;
  choices(picked, n);
}
function choices(picked, n) {
  $('#choices-intro').textContent = picked.length ? 'Start with the first hour of the first one. That is enough for today.' : n ? 'One is enough to start.' : 'Nothing yet. Go back up and press the plus on one thing that makes you curious.';
  $('#send').disabled = $('#copy').disabled = !n;
  const order = [...picked].sort((a, b) => a.weeks[0] - b.weeks[0]), sum = order.reduce((s, i) => s + total(i), 0);
  $('#choices-body').innerHTML = (order.length ? `<ol class="order">${order.map(i => `<li class="on" style="${paint(i)}"><a href="#${i.id}">${photo(i)}<div><h3>${i.title}</h3><p>First money in ${when(i.weeks)}. First hour: ${i.hour}</p></div></a></li>`).join('')}</ol>` : '')
    + (sum ? `<h3>One example month each, added up</h3><div class="stack">${order.map(i => `<i style="${paint(i)};flex-grow:${total(i)}" title="${i.title}">${euro(total(i))}</i>`).join('')}</div><p class="stack-text"><b>${euro(sum)}</b> An estimate, not a plan.</p>` : '')
    + ['small', 'life'].map(k => mine[k].length ? `<h3>${k === 'small' ? 'Small ones' : 'For your life'}</h3><p>${LISTS[k].filter(x => mine[k].includes(x[0])).map(x => x[1]).join(', ')}.</p>` : '').join('');
}
function message() {
  const list = (title, items) => items.length ? `\n\n${title}\n${items.map(t => '• ' + t).join('\n')}` : '';
  const names = k => LISTS[k].filter(x => mine[k].includes(x[0])).map(x => x[1]);
  return 'I read my magazine. I choose:' + list('To make money', mine.ideas.map(id => byId[id].title)) + list('Small ones', names('small')) + list('For my life', names('life')) + (mine.note.trim() ? `\n\n${mine.note.trim()}` : '');
}
const copy = async (text, say) => { try { await navigator.clipboard.writeText(text); say('Copied.'); } catch { say('Could not copy. Select the text and copy it by hand.'); } };

/* pages: #ideaId opens an idea, every other # is a place on the front page */
let homeY = 0;
$('#bar').onclick = () => { homeY = 0; }; // from an idea, go to the choices, not to the old place
function route() {
  const i = byId[location.hash.slice(1)], wasHome = !$('#home').hidden;
  if (i && wasHome) homeY = scrollY;
  $('#home').hidden = !!i;
  $('#idea').hidden = !i;
  $('#idea').innerHTML = i ? ideaPage(i) : '';
  document.title = i ? `${i.title}, MASHA` : 'MASHA, issue one';
  sync();
  if (i) { scrollTo({ top: 0, behavior: 'instant' }); $('h1', $('#idea')).focus({ preventScroll: true }); return; }
  if (!wasHome && homeY) scrollTo({ top: homeY, behavior: 'instant' });
  else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: wasHome ? 'auto' : 'instant' });
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
addEventListener('hashchange', () => document.startViewTransition && !calm.matches ? document.startViewTransition(route) : route());

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.pick) toggle('ideas', b.dataset.pick);
  if (b.dataset.copy) copy($(b.dataset.copy).textContent, t => b.textContent = t);
  if ('filter' in b.dataset) {
    $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('#wall > li').forEach(li => li.hidden = !fits(byId[li.dataset.idea], b.dataset.filter));
  }
});
document.addEventListener('change', e => { const ul = e.target.closest('[data-list]'); if (ul) toggle(ul.dataset.list, e.target.value); });
$('#note').addEventListener('input', e => save({ ...mine, note: e.target.value }));
const copyChoices = () => copy(message(), t => $('#sent').innerText = t === 'Copied.' ? 'Copied. Paste it to Krikri.' : `${t}\n\n${message()}`);
$('#copy').onclick = copyChoices;
$('#send').onclick = async () => {
  const url = 'https://wa.me/?text=' + encodeURIComponent(message());
  if (!navigator.share) { if (!open(url, '_blank')) location.href = url; return; }
  try { await navigator.share({ text: message() }); $('#sent').textContent = 'Sent.'; }
  catch (err) { if (err.name !== 'AbortError') copyChoices(); }
};

console.assert(IDEAS.every(i => i.flow.length === 4 && i.steps.length === 7 && SAMPLES[i.sample.type] && i.weeks[0] < i.weeks[1] && i.weeks[1] <= WEEKS_SHOWN), 'an idea is incomplete');
console.assert(new Set([...IDEAS.map(i => i.id), 'cover', 'ideas', 'time', 'small', 'life', 'choices']).size === IDEAS.length + 6, 'two pages share a name');
route();
// the fonts change the page height, so go to the asked place again once they are here
document.fonts.ready.then(() => { if (location.hash && !byId[location.hash.slice(1)]) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); });
