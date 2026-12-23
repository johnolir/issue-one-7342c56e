// The first minutes on the site: the cover, the plus she can try, and four questions that lead to three ideas.
const QUESTIONS = [
  ['kind', 'You have a free afternoon. What sounds best?', [['makeup', 'Doing makeup'], ['dance', 'Music on, moving'], ['film', 'Filming or taking photos'], ['words', 'Writing or explaining something'], ['style', 'Looking for beautiful clothes'], ['help', 'Telling a shop what looks wrong'], ['play', 'Planning a trip, or something strange']]],
  ['face', 'Can people see your face?', [['yes', 'Yes'], ['no', 'No. Hands, voice or words'], ['', 'I do not mind']]],
  ['with', 'With people, or alone?', [['people', 'With people'], ['alone', 'Alone'], ['', 'Both are fine']]],
  ['when', 'When do you want the first money?', [['soon', 'As soon as possible'], ['later', 'I can wait, if it is really mine'], ['', 'I only want to try something']]],
];
const score = (i, a) => (i.kind === a.kind ? 6 : 0)
  + (a.face === 'no' ? (i.tags.includes('noface') ? 3 : -6) : a.face === 'yes' && !i.tags.includes('noface') ? 1 : 0)
  + (a.with ? (i.tags.includes(a.with) ? 3 : -3) : 0)
  + (a.when === 'soon' ? 3 - i.weeks[0] / 2 : a.when === 'later' ? Math.min(i.weeks[0], 16) / 5 : i.tags.includes('cheap') ? 1 : 0);
// the two best answers, and one surprise from another group
function match(a) {
  const best = [...IDEAS].filter(i => i.id !== 'lipkit').sort((x, y) => score(y, a) - score(x, a));
  const two = best.filter(i => i.kind === a.kind).slice(0, 2);
  return [...two, best.find(i => i.kind !== a.kind)];
}
const reason = i => [i.tags.includes('noface') ? 'You do not have to show your face.' : '', i.tags.includes('people') ? 'You work with people.' : 'You work alone.', `First money in ${when(i.weeks)}.`].join(' ').trim();

let answers = [];
function quiz(move = '') { // move: the side the question comes from
  const at = answers.length, box = $('#quiz');
  if (at < QUESTIONS.length) {
    const [, q, options] = QUESTIONS[at];
    box.innerHTML = `<div class="q ${move}"><p class="soft">Question ${at + 1} of ${QUESTIONS.length}</p><h3 tabindex="-1">${q}</h3><ul>${options.map(([v, t]) => `<li><button data-answer="${v}">${t}</button></li>`).join('')}</ul>${at ? '<button class="plain" data-undo>One question back</button>' : ''}</div>`;
  } else {
    const a = Object.fromEntries(QUESTIONS.map(([k], n) => [k, answers[n]]));
    box.innerHTML = `<div class="q ${move}"><h3 tabindex="-1">Read these three first</h3><ul class="wall three">${match(a).map((i, n) => card(i).replace('</a>', `<p class="because">${n === 2 ? 'A surprise from another group. ' : ''}${reason(i)}</p></a>`)).join('')}</ul><button class="plain" data-again>Answer again</button></div>`;
    sync();
  }
}
$('#quiz').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.dataset.pick) return;
  const back = !('answer' in b.dataset);
  answers = 'again' in b.dataset ? [] : back ? answers.slice(0, -1) : [...answers, b.dataset.answer];
  quiz(back ? 'from-left' : 'from-right');
  $('#quiz h3').focus({ preventScroll: true });
  if ($('#match').getBoundingClientRect().top < 0) $('#match').scrollIntoView();
});
quiz();

/* the plus she can try without choosing anything */
$('#try').onclick = () => {
  const on = $('#demo').classList.toggle('on');
  $('#demo').classList.add('used');
  $('#try').setAttribute('aria-pressed', on);
  $('#try-text').textContent = on ? 'Yes, like this. Chosen ideas stay in colour everywhere.' : 'Now it is not chosen any more. Try again.';
};

/* cover: one entrance per visit, then a circle of colour follows the mouse */
const cover = $('.cover');
if (!calm.matches && !location.hash) {
  cover.classList.add('intro');
  const end = () => cover.classList.remove('intro');
  setTimeout(end, 2600);
  addEventListener('hashchange', end, { once: true });
}
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  cover.addEventListener('pointermove', e => {
    const r = $('.cover-photo').getBoundingClientRect();
    cover.classList.add('peek');
    cover.style.setProperty('--x', `${e.clientX - r.left}px`);
    cover.style.setProperty('--y', `${e.clientY - r.top}px`);
  });
  cover.addEventListener('pointerleave', () => cover.classList.remove('peek'));
}
playWhenSeen($('#chart'));

console.assert(QUESTIONS[0][2].every(([kind]) => ['yes', 'no', ''].every(face => ['people', 'alone', ''].every(w => ['soon', 'later', ''].every(t => new Set(match({ kind, face, with: w, when: t })).size === 3)))), 'some answers do not give three ideas');
