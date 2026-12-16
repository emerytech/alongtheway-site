// Browser adaptation of the app’s local Willow topic matcher.
const ignore = new Set(('a an the how what if where which who when why does do did i my we our your can you ' +
  'me could should would want need will is are am it in of on off to for get another please with ' +
  'this that there at along way atw help find use using about from and by into').split(' '));
const synonym = new Map();
for (const group of [
  'child children kids kid student students daughter son sibling siblings', 'add create new make',
  'edit change update correct fix', 'photo pictures picture photos images image pics pic',
  'login signin', 'logout signout', 'lesson lessons', 'task tasks', 'records record', 'cards card',
  'report reports', 'hours hour hrs', 'grades grade grading', 'subject subjects', 'plan planner planning',
  'payment payments charge charges charged billing billed', 'yearly annual', 'day days', 'calendar calendars',
  'hide disable', 'enable turn show', 'cancel stop cancellation', 'read reading', 'voice voices narration narrator',
  'price prices pricing cost costs', 'delete remove', 'book books', 'track tracking', 'state states',
  'referral referrals refer', 'logs log', 'signups signup register registration', 'teacher parent guardian parents', 'email emails',
]) {
  const words = group.split(' ');
  for (const word of words) synonym.set(word, words[0]);
}

function words(text) {
  return [...new Set(text.toLowerCase().replace(/['’]s\b/g, '').replace(/\bsign[ -]?up\b/g, 'signup').replace(/\b(sign|signed|log|logged)[ -]?in\b/g, 'login')
    .split(/[^a-z0-9]+/).filter(w => w && !ignore.has(w)).map(w => synonym.get(w) ?? w))];
}

// One insertion, removal, substitution or neighboring transposition. Don't
// guess short words like "log", "leg", "art" or "app".
function close(a, b) {
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  if (a.length < b.length) return close(b, a);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

export function indexTopics(topics) {
  const index = topics.map(topic => ({ topic, phrases: topic.questions.map(words) }));
  const frequency = new Map();
  for (const row of index) {
    for (const w of new Set(row.phrases.flat())) frequency.set(w, 1 + (frequency.get(w) ?? 0));
  }
  const dictionary = Array.from(frequency.keys());
  const weight = (w) => 1 + Math.log(topics.length / (frequency.get(w) ?? 3));

  return function search(text) {
    // Preserve the product name in a general introduction, but ignore it in specific questions.
    const normalized = text.slice(0, 240).toLowerCase().trim();
    if (/^what (?:is|does) (?:along the way|atw)(?: do)?[?.! ]*$/.test(normalized)) {
      return { confident: true, results: topics.filter(t => t.id === 'features') };
    }
    if (/^(?:how (?:can|do) i get help|help|what can you do|who are you)[?.! ]*$/.test(normalized)) {
      return { confident: false, results: ['willow', 'features', 'support'].map(id => topics.find(t => t.id === id)) };
    }
    const query = words(normalized).map(w => {
      if (frequency.has(w)) return w;
      const near = dictionary.filter(v => close(w, v));
      return near.length === 1 ? near[0] : w;
    });
    const total = query.reduce((n, w) => n + weight(w), 0);
    const ranked = index.map(({ topic, phrases }) => {
      let score = 0;
      for (const phrase of phrases) {
        const hits = phrase.filter(w => query.includes(w));
        if (!hits.length) continue;
        const match = hits.reduce((n, w) => n + weight(w), 0);
        // Reward both coverage of the question and specificity of the match.
        const ratio = match / total;
        const precision = hits.length / phrase.length;
        score = Math.max(score, ratio * (0.65 + 0.35 * precision));
      }
      return { topic, score };
    }).filter(hit => hit.score >= 0.26).sort((a, b) => b.score - a.score);
    const top = ranked[0]?.score ?? 0;
    const confident = top >= 0.68 && top - (ranked[1]?.score ?? 0) > 0.085;
    return { confident, results: ranked.slice(0, 4).map(hit => hit.topic) };
  };
}
