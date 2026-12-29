import {announcement, comparePosts, compareCatalog, loadSource} from './feed/check.js';
import {catalog, checked, posts} from './feed/reference.js';

// Short editorial descriptions. Live changes never enter this list or the catalogue.
const notes = new Map([
  ['santa-brought-letters-first-letters', [
    'read','Pierwsze litery na czterech kolejnych zwojach','First letters on four more scrolls',
    ['0125','0257','1218','1545'],'pherc0125-stewart.webp']],
  ['first-letters-discovered-in-pherc', [
    'read','Cztery wiersze greki na PHerc. 358','Four lines of Greek on PHerc. 358',
    ['0358'],'pherc0358-greek-library.webp']],
  ['ink-in-3d-a-150k-prize-for-the-holiday', [
    'prize','Nowa nagroda za wykrywanie atramentu bezpośrednio w tomografii 3D','New prize for detecting ink directly in 3D CT scans']],
  ['both-halves-of-pherc-846-give-up', [
    'read','Pierwsze odczyty obu części PHerc. 846','First readings from both halves of PHerc. 846',
    ['0846A','0846B'],'pherc0846a-chen.webp']],
  ['first-letters-emerge-from-pherc-211', [
    'read','Pierwszy odczyt na PHerc. 211','The first reading on PHerc. 211',['0211'],'pherc0211-priyank.webp']],
  ['writing-seen-in-pherc-306b-for-the', [
    'read','Ślady greckiego tekstu w górnej części PHerc. 306','Traces of Greek text on the upper part of PHerc. 306',
    ['0306B'],'pherc0306b-warner-bodill.webp']],
  ['50k-first-letters-prize-awarded-for', [
    'read','Pierwsze litery w głębi PHerc. 343','First letters deep inside PHerc. 343',
    ['0343'],'pherc0343-nieuwlaar.webp']],
  ['from-ct-scan-to-ancient-text-a-first', [
    'method','Jak przejść od tomografii do mapy atramentu','How to turn a CT scan into an ink map']],
  ['335k-awarded-in-july', [
    'prize','Nagrody Progress za lipiec','July Progress Prizes']],
  ['a-new-1m-grand-prize-for-2027', [
    'prize','Grand Prize 2027 za odczyt całego zwoju','The 2027 Grand Prize for reading a complete scroll']]
]);

function node(tag, name, text) {
  const item = document.createElement(tag);
  if (name) item.className = name;
  if (text != null) item.textContent = text;
  return item;
}
function link(text, href, name) {
  const el = node('a', name, text);
  el.href = href;
  if (href.startsWith('https://')) {
    el.rel = 'noopener noreferrer';
    el.target = '_blank';
  }
  return el;
}
function button(text, name) {
  const el = node('button', name, text);
  el.type = 'button';
  return el;
}

export function mountUpdates(root, {en = false} = {}) {
  const lifecycle = new AbortController();
  const L = (pl, english) => en ? english : pl;
  const format = new Intl.DateTimeFormat(en ? 'en-GB' : 'pl-PL', {
    day:'numeric', month:'short', year:'numeric', timeZone:'UTC'
  });
  const date = iso => format.format(new Date(iso));
  const when = iso => {
    const t = node('time', null, date(iso));
    t.dateTime = iso;
    return t;
  };
  const page = node('section','vc-updates');
  root.replaceChildren(page);
  const title = node('h1', null, L('Aktualności','News'));
  const intro = node('p','lead', L(
    'Komunikaty Vesuvius Challenge i zmiany w katalogu skanów. Daty przy artykułach oznaczają dzień publikacji.',
    'Vesuvius Challenge announcements and changes to the scan catalogue. Articles are dated by publication.'
  ));
  const layout = node('div','vu-layout');
  const sidebar = node('aside','vu-aside');
  const feed = node('section','vu-feed');
  page.append(node('div','kicker','Vesuvius Challenge'),title,intro,layout);
  layout.append(sidebar,feed);

  const refresh = button(L('Sprawdź ponownie','Check again'),'btn');
  const stamps = node('p','vu-stamp');
  const notices = node('div','vu-notices');
  const status = node('div','vu-status');
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  const heading = node('h2',null,L('Co się zmieniło?','What changed?'));
  const baseline = node('p','vu-baseline',L('Porównanie z wersją z ','Compared with the snapshot from '));
  baseline.append(when(checked));
  const details = node('details','vu-help');
  details.append(
    node('summary',null,L('Zakres porównania','What we check')),
    node('p',null,L(
      'Po otwarciu strony sprawdzamy ostatnie 10 komunikatów i indeks VC. Porównujemy tytuły i daty, obiekty, liczbę skanów, identyfikatory wolumenów, segmenty, mapy atramentu i statusy odczytu.',
      'On opening this page we compare the 10 latest announcements and the VC index. We check headlines, dates, objects, scan counts, volume IDs, segments, ink maps and reading status.'
    )),
    node('p',null,L(
      'Starsze wpisy mogą wypaść z listy. Zmiany w treści artykułów i plików bez zmiany metadanych mogą pozostać niewidoczne. Nowa mapa atramentu sama nie potwierdza odczytu.',
      'Older posts can leave the list. Edits to articles or files may go unnoticed if their metadata stays the same. A new ink map alone does not establish a reading.'
    )),
    link(L('Archiwum VC ↗','VC archive ↗'),'https://scrollprize.substack.com/archive'),
    link('Data Browser ↗','https://scrollprize.org/data_browser')
  );
  sidebar.append(heading,baseline,status,stamps,notices,refresh,details);

  const topics = {
    all:L('Wszystkie','All'), read:L('Odczyty','Readings'),
    method:L('Metody','Methods'), prize:L('Nagrody','Prizes')
  };
  const toolbar = node('div','vu-filters');
  toolbar.setAttribute('role','group');
  toolbar.setAttribute('aria-label',L('Tematy komunikatów','Announcement topics'));
  const list = node('ol','vu-list');
  const items = posts.filter(([slug]) => notes.has(slug));
  const caption = node('h2',null,L('Komunikaty','Announcements'));
  const count = node('span','vu-count');
  count.setAttribute('aria-live','polite');
  caption.append(count);
  feed.append(caption,toolbar,list);
  const buttons = new Map();
  function filter(topic) {
    for (const [key,btn] of buttons) btn.setAttribute('aria-pressed',String(key === topic));
    list.replaceChildren();
    for (const [slug,iso] of items) {
      const [type,pl,english,objects = [],picture] = notes.get(slug);
      if (topic !== 'all' && type !== topic) continue;
      const row = node('li','vu-item');
      const body = node('div','vu-story');
      const line = node('div','vu-meta');
      line.append(when(iso),node('span',null,topics[type]));
      const h3 = node('h3');
      h3.append(link(L(pl,english) + ' ↗',announcement(slug)));
      body.append(line,h3);
      if (objects.length) {
        const links = node('div','vu-objects');
        for (const number of objects) {
          const label = 'PHerc. ' + number.replace(/^0+/,'');
          links.append(link(label, '#obiekt/PHerc'+number));
        }
        body.append(links);
      }
      row.append(body);
      if (picture) {
        const a = link(null,'#obiekt/PHerc'+objects[0]+'/'+picture,'vu-image');
        const image = node('img');
        image.loading = 'lazy';
        image.alt = L('Zobacz odczyt','View reading') + ' · PHerc. ' + objects[0].replace(/^0+/,'');
        image.src = new URL('../media/'+picture,import.meta.url).href;
        a.append(image);
        row.append(a);
      }
      list.append(row);
    }
    count.textContent = ' (' + list.childElementCount + ')';
  }
  for (const [key,name] of Object.entries(topics)) {
    const btn = button(name);
    btn.addEventListener('click',() => filter(key));
    toolbar.append(btn);
    buttons.set(key,btn);
  }
  filter('all');

  const names = {
    scans:L('Skany','Scans'), volumes:L('Wolumeny TK','CT volumes'),
    segments:L('Segmenty','Segments'), ink:L('Segmenty z mapą atramentu','Segments with ink maps'),
    stage:L('Zmieniono status odczytu','Reading status changed')
  };
  function signalList(news,changes) {
    const ul = node('ul','vu-changes');
    for (const {kind,title,slug,timestamp} of news) {
      const li = node('li');
      const label = kind === 'new' ? L('Nowy komunikat','New post') : L('Zmieniony komunikat','Updated post');
      const a = link(title + ' ↗',announcement(slug));
      a.lang = 'en';
      li.append(node('small',null,label+' · '+date(timestamp)),a);
      ul.append(li);
    }
    for (const {id,kind,fields,old,row} of changes) {
      const li = node('li');
      const url = kind === 'missing' ? 'https://scrollprize.org/data_browser' : 'https://scrollprize.org/data_browser/'+id;
      li.append(link(id+' ↗',url));
      if (kind !== 'changed') {
        li.append(node('p',null,kind === 'new' ? L('Nowa pozycja w indeksie','New index entry') :
          L('Brak w aktualnym indeksie','Missing from the current index')));
      } else {
        for (const field of fields) {
          if (field === 'volumes') {
            const diff = (from,to,sign) => from.filter(v => !to.includes(v)).map(v => sign + v);
            const ids = [...diff(row[1],old[1],'+'),...diff(old[1],row[1],'−')];
            li.append(node('p',null,names.volumes),node('code',null,ids.join(' ')));
          } else {
            const i = ['scans','volumes','segments','ink'].indexOf(field);
            li.append(node('p',null,names[field] + (i < 0 ? '' : ' · '+old[i]+' → '+row[i])));
          }
        }
      }
      ul.append(li);
    }
    return ul;
  }
  async function check() {
    if (refresh.disabled) return;
    refresh.disabled = true;
    status.textContent = L('Sprawdzam dwa źródła VC…','Checking two VC sources…');
    stamps.replaceChildren();
    notices.replaceChildren();
    const [feedResult,indexResult] = await Promise.allSettled([
      loadSource('posts',lifecycle.signal).then(remote => comparePosts(posts,remote)),
      loadSource('catalog',lifecycle.signal).then(remote => compareCatalog(catalog,remote))
    ]);
    if (lifecycle.signal.aborted || !root.contains(page)) return;
    const news = feedResult.value || [], changes = indexResult.value || [];
    const missed = [];
    if (!feedResult.value) missed.push(L('komunikaty','announcements'));
    if (!indexResult.value) missed.push(L('katalog','catalogue'));
    if (news.length || changes.length) {
      status.textContent = L('Do weryfikacji','For review')+' · '+(news.length+changes.length);
      notices.append(node('p',null,L('Sygnały oczekują na sprawdzenie. Karty biblioteki pozostają bez zmian.',
        'These changes await review. Library records remain unchanged.')),signalList(news,changes));
    } else if (missed.length === 2) {
      status.textContent = L('Widok lokalny','Local snapshot');
    } else {
      status.textContent = missed.length ? L('Porównanie częściowe','Partial comparison') :
        L('Brak zmian w sprawdzanych polach','No changes in the fields checked');
    }
    if (missed.length) {
      notices.append(node('p','vu-warn',L('Nie udało się potwierdzić danych','Could not verify data')+' · '+missed.join(', ')+'. '+
        L('Dostępna jest lokalna lista komunikatów.','The local list of announcements is available.')));
    }
    if (missed.length < 2) {
      const clock = new Intl.DateTimeFormat(en?'en-GB':'pl-PL',{hour:'2-digit',minute:'2-digit',timeZone:'UTC'});
      const now = new Date();
      stamps.textContent = L('Sprawdzono','Checked')+' '+date(now)+' · '+clock.format(now)+' UTC';
    }
    refresh.disabled = false;
  }
  refresh.addEventListener('click',check,{signal:lifecycle.signal});
  check();
  return () => lifecycle.abort();
}
