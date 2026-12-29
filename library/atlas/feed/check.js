// Public metadata only. Both source URLs are also pinned in the host document's CSP.
export const sources = Object.freeze({
  posts: 'https://scrollprize.org/data/latestPosts.json',
  catalog: 'https://scrollprize.org/data_browser/index.json'
});
const postPrefix = 'https://scrollprize.substack.com/p/';
const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const safeId = /^(?:PHerc[A-Za-z0-9]{1,28}|cass94snumero)$/;
function check(ok) { if (!ok) throw new Error('Unexpected public metadata'); }
export function announcement(slug) {
  check(typeof slug === 'string' && slug.length <= 180 && safeSlug.test(slug));
  return postPrefix + slug;
}
function natural(n) {
  check(Number.isSafeInteger(n) && n >= 0);
  return n;
}
export function normalizeCatalog(json) {
  check(Array.isArray(json?.scrolls) && json.scrolls.length > 0);
  const rows = new Map();
  for (const item of json.scrolls) {
    const {id, ctVolumes, progress, n_scans, n_segments, n_inkSegments} = item;
    check(typeof id === 'string' && safeId.test(id) && !rows.has(id));
    check(Array.isArray(ctVolumes) && ctVolumes.length === natural(item.n_volumes));
    const volumes = ctVolumes.map(v => {
      check(typeof v.id === 'string' && /^\d{14}$/.test(v.id));
      return v.id;
    });
    check(new Set(volumes).size === volumes.length && Object.hasOwn(item, 'progress'));
    const stage = progress === null ? null : progress.textFound;
    check(stage === null || (typeof stage === 'string' && stage.length < 80));
    rows.set(id, [natural(n_scans), volumes.sort(), natural(n_segments), natural(n_inkSegments), stage]);
  }
  return Object.fromEntries([...rows].sort(([a],[b]) => a < b ? -1 : 1));
}
export async function normalizePosts(json) {
  check(!json?.error && Array.isArray(json?.posts) && json.posts.length && json.posts.length <= 100);
  const seen = new Set();
  return Promise.all(json.posts.map(async ({link, pubDate, title}) => {
    check(typeof link === 'string' && link.startsWith(postPrefix));
    const slug = link.slice(postPrefix.length);
    check(link === announcement(slug) && !seen.has(slug));
    seen.add(slug);
    const date = new Date(pubDate);
    check(typeof pubDate === 'string' && Number.isFinite(date.valueOf()) && date.toUTCString() === pubDate);
    check(typeof title === 'string' && title.trim().length && title.length <= 320 && !/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(title));
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(title.trim()));
    const fingerprint = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
    return {slug, timestamp:date.toISOString(), fingerprint, title};
  }));
}

export async function loadSource(name, lifecycle) {
  check(Object.hasOwn(sources, name));
  const timeout = new AbortController();
  const abort = () => timeout.abort();
  lifecycle?.addEventListener('abort', abort, {once:true});
  const timer = setTimeout(abort, 12000);
  try {
    const response = await fetch(sources[name], {
      credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
      signal:timeout.signal, cache:'no-cache', mode:'cors'
    });
    check(response.ok && /^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || ''));
    // Bound the *decoded* stream as Content-Length may refer to a compressed response.
    const limit = name === 'catalog' ? 4 * 1024 * 1024 : 128 * 1024;
    const reader = response.body.getReader(), decoder = new TextDecoder('utf-8', {fatal:true});
    let text = '', size = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { timeout.abort(); throw new Error('Oversize response'); }
      text += decoder.decode(value, {stream:true});
    }
    const json = JSON.parse(text + decoder.decode());
    return name === 'catalog' ? normalizeCatalog(json) : await normalizePosts(json);
  } finally {
    clearTimeout(timer);
    lifecycle?.removeEventListener('abort', abort);
  }
}

// The news list rotates. A post disappearing from its window is not a retraction.
export function comparePosts(local, remote) {
  const known = new Map(local.map(([slug, timestamp, fingerprint]) => [slug, {timestamp, fingerprint}]));
  const newest = local.reduce((max,[,date]) => date > max ? date : max, '');
  check(remote.some(p => p.timestamp >= newest || known.get(p.slug)?.timestamp === newest));
  return remote.flatMap(p => {
    const prev = known.get(p.slug);
    if (!prev) return [{...p, kind:'new'}];
    return prev.timestamp !== p.timestamp || prev.fingerprint !== p.fingerprint ? [{...p,kind:'changed'}] : [];
  }).sort((a,b) => b.timestamp.localeCompare(a.timestamp));
}
export function compareCatalog(local, remote) {
  // A truncated or superseded index must not generate a wall of apparent removals.
  const before = Object.keys(local);
  check(before.filter(id => Object.hasOwn(remote,id)).length >= before.length * 0.9);
  const changes = [];
  for (const [id,row] of Object.entries(remote)) {
    if (!Object.hasOwn(local,id)) { changes.push({id,kind:'new'}); continue; }
    const old = local[id];
    const fields = ['scans','volumes','segments','ink','stage'].filter((_,i) =>
      i === 1 ? row[i].join(',') !== old[i].join(',') : row[i] !== old[i]);
    if (fields.length) changes.push({id,kind:'changed',fields,old,row});
  }
  for (const id of before) if (!Object.hasOwn(remote,id)) changes.push({id,kind:'missing'});
  return changes;
}
