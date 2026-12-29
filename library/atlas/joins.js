// Selected examples only. A publication date dates the evidence for the
// relationship, never the scan, physical opening, inventory or donation.
const chartes = 'https://www.chartes.it/index.php?r=';
const rolls = chartes + 'rotolo/index';
const record = n => chartes + 'document/view&id=' + n;
const thv = 'https://holgeressler.github.io/thv';
const vc = 'https://scrollprize.substack.com/p/';
// Chartes record IDs differ from inventory numbers. The shared 1074/1081
// record and the roll index preserve the distinction between a and b.
const records = {
  993: 1017, 1149: 1018, '1074a': 1100, '1074b': 1100, '1081a': 1100, '1081b': 1100,
  454: 474, 1056: 1445, 1420: 1445, 419: 439, 697: 720, 1634: 1658,
  '228 ?': 243, 403: 423, 407: 427, 1425: 1450, 1581: 1605
};

export function connectionDates(t, id) {
  return cases(t).filter(c => c.date && (!id || c.parts?.some(([, key]) => key === id)))
    .map(c => [c.date, c.label, c.title]);
}

function cases(t) {
  const top = t('Góra', 'Upper part'), bottom = t('Dół', 'Lower part');
  const high = t('Mocne dowody', 'Strong evidence');
  const group = t('Przypisanie katalogowe', 'Catalogue attribution');
  const books = t('Filodemos · O poezji', 'Philodemus · On Poems');
  const nature = t('Epikur · O naturze', 'Epicurus · On Nature');
  const list = ['Chartes · Rotoli Ricongiunti', rolls];
  const text = ['THV · Thesaurus Herculanensium Voluminum', thv];
  const card = (number, n) => ['Chartes · ' + number, record(n)];
  const source = slug => ['Vesuvius Challenge', vc + slug];
  return [
    {
      date: '2026-11-24', label: 'PHerc. 846', key: '846', level: high,
      title: t('Która połowa była u góry?', 'Which half was at the top?'),
      hint: t('Dwie części jednego zwoju', 'Two parts of one roll'),
      parts: [[top, 'PHerc0846B', '846B'], [bottom, 'PHerc0846A', '846A']],
      why: t('Podczas skanowania części oznaczono literami A i B. Dopiero kierunek pisma pozwolił ustawić B nad A. Za wspólnym pochodzeniem obu części przemawiają też kształty fragmentów, wspólna sygnatura i podobne formy liter.',
             'The scan team assigned A and B as labels. The direction of the writing later placed B above A. The shapes of the pieces, their shared inventory number and similar letterforms also point to a single roll.'),
      limit: t('Znamy układ w pionie. Dokładne dopasowanie krawędzi i ciągłość poszczególnych wierszy wymagają osobnego sprawdzenia.',
               'The vertical order is known. An exact match of the edges or continuity of individual lines would need separate evidence.'),
      sources: [source('both-halves-of-pherc-846-give-up'), card('0846', 869)]
    },
    {
      date: '2026-11-02', label: 'PHerc. 306', key: '306', level: high,
      title: t('Jak umieścić mniejszą część?', 'Where does the smaller piece fit?'),
      hint: t('Orientacja z pisma na B', 'Orientation from the script on B'),
      parts: [[top, 'PHerc0306B', '306B'], [bottom, 'PHerc0306A', '306A']],
      why: t('Kierunek pisma na części B wskazał, że pochodzi ona z góry zwoju. Według zespołu Vesuvius Challenge mniejsza część A zajmowała dół.',
             'The orientation of the script on B placed it at the top of the roll. The Vesuvius Challenge team identified the smaller piece A as the lower part.'),
      limit: t('W źródle odczytano pismo na B. Położenie A nie przesądza, jaki tekst się na niej zachował.',
               'The reported reading comes from B. Locating A does not tell us what text survives there.'),
      sources: [source('writing-seen-in-pherc-306b-for-the'), card('0306', 326)]
    },
    {
      key: '993', label: 'PHerc. 993 / 1149', level: high,
      title: t('Dwa numery, jeden papirus', 'Two numbers, one papyrus'),
      hint: t('Dar dla księcia Walii', 'A gift to the Prince of Wales'),
      groups: [[['993', '1149'], nature + ' II']],
      why: t('Chartes opisuje obie części jako jeden papirus. W 1816 roku część PHerc. 1149, w tym kolumny I–XI i tytuł końcowy, podarowano księciu Walii. THV łączy oba numery w drugiej księdze dzieła Epikura.',
             'Chartes identifies both pieces as part of one papyrus. In 1816, part of PHerc. 1149, including columns I–XI and the end title, went to the Prince of Wales. THV lists both numbers under Book II of Epicurus’ work.'),
      limit: t('Rok 1816 to data darowizny. Nie wiadomo z tej noty, kiedy rozpoznano związek części.',
               '1816 dates the gift. The note does not say when scholars recognised the connection.'),
      sources: [card('0993/1149', 1017), text]
    },
    {
      key: '1074', label: 'PHerc. 1074 / 1081', level: group,
      title: t('O przypisaniu decyduje mała litera', 'The suffix changes the book'),
      hint: t('Dwie księgi o poezji', 'Two books on poetry'),
      groups: [[['1074a', '1081a'], books + ' I'], [['1074b', '1081b'], books + ' II']],
      why: t('W zestawieniu Chartes i w THV fragmenty 1074a i 1081a należą do księgi I. Fragmenty z tych samych numerów z literą b przypisano do księgi II.',
             'Both Chartes and THV assign 1074a and 1081a to Book I. The pieces marked b under the same numbers belong to Book II.'),
      limit: t('Wyszukiwanie po samym numerze 1074 albo 1081 połączyłoby świadectwa dwóch różnych ksiąg. Zachowaj oznaczenie części.',
               'A search by 1074 or 1081 alone mixes evidence for two different books. Keep the letter when citing a piece.'),
      sources: [card('1074/1081', 1100), list, text]
    },
    {
      key: '1691', label: 'PHerc. 1691', level: group,
      title: t('Sześć fragmentów z czterech papirusów', 'Six pieces from four papyri'),
      hint: t('Jedna sygnatura, różni autorzy', 'One number, different authors'),
      groups: [[[t('Części 3 i 4', 'Pieces 3 and 4')], nature + ' II'], [[t('Części 5 i 6', 'Pieces 5 and 6')], t('Filodemos · O bogach', 'Philodemus · On Gods')]],
      why: t('Chartes rozróżnia pod numerem 1691 sześć części z czterech papirusów. Wskazuje dwa konkretne przypisania. THV wymienia przy dziele Epikura także sygnatury 1010 i 1783.',
             'Chartes distinguishes six pieces from four papyri under number 1691. It identifies two groups by name. THV also lists 1010 and 1783 for the Epicurean text.'),
      limit: t('Schemat obejmuje cztery fragmenty. Dla części 1 i 2 w przywołanej nocie nie podano tytułu.',
               'The diagram accounts for four pieces. The cited note gives no work title for pieces 1 and 2.'),
      sources: [card('1691', 1715), list, text]
    },
    {
      key: '1056', label: 'PHerc. 454 / 1056 / 1420', level: group,
      title: t('Ta sama księga w dwóch grupach', 'Two groups for the same book'),
      hint: t('Dwie grupy fragmentów', 'Two groups of fragments'),
      groups: [[['454', '1056', '1420'], nature + ' XXV'], [['419', '697', '1634'], nature + ' XXV']],
      why: t('Chartes bezpośrednio łączy 1420 z 1056. Razem z 454 tworzą grupę wymienioną także w THV. W osobnym wierszu Chartes do tej samej księgi przypisuje 419, 697 i 1634.',
             'Chartes explicitly connects 1420 with 1056. Together with 454 they form a group also listed by THV. In a separate entry Chartes assigns 419, 697 and 1634 to the same book.'),
      limit: t('Identyczny tytuł i numer księgi nie wystarczą, aby złączyć obie grupy w jeden fizyczny zwój.',
               'Sharing a title and book number is insufficient evidence to join both groups into one physical roll.'),
      sources: [card('1420/1056', 1445), card('0454', 474), list, text]
    },
    {
      key: '228', label: 'PHerc. 228', level: t('Hipoteza', 'Tentative'), tentative: true,
      title: t('Dlaczego przy 228 stoi pytajnik?', 'Why is 228 marked with a question?'),
      hint: t('Niepewne przypisanie', 'A tentative attribution'),
      groups: [[['228 ?'], books + ' V · A'], [['403', '407', '1425', '1581'], books + ' V · A']],
      why: t('THV wymienia pięć sygnatur przy księdze V. W wykazie zrekonstruowanych zwojów Chartes przy egzemplarzu A dopisano znak zapytania właśnie do PHerc. 228.',
             'THV lists five numbers under Book V. In the Chartes list of reconstructed rolls, the note on copy A singles out PHerc. 228 with a question mark.'),
      limit: t('Przerywana linia wskazuje niepewność co do przynależności 228. Pozostałe cztery numery nie mają takiego zastrzeżenia w tym wpisie.',
               'The dashed line marks uncertainty about 228. The other four numbers carry no such qualification in this entry.'),
      sources: [list, card('0228', 243), text]
    }
  ];
}

function el(tag, name, label) {
  const element = document.createElement(tag);
  if (name) element.className = 'cmj-' + name;
  if (label != null) element.textContent = label;
  return element;
}

function sourceLink([name, url]) {
  const link = el('a', 'source', name + ' ↗');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function diagram(entry, cards, t, id) {
  const figure = el('figure', 'diagram');
  if (entry.parts) {
    const body = el('div', 'stack');
    for (const [position, partId, number] of entry.parts) {
      const card = cards.find(c => c.id === partId);
      const node = el(card ? 'a' : 'div', 'part');
      const model = card?.photos?.find(p => p.f === partId + '-model.webp');
      if (card) node.href = '#obiekt/' + partId;
      if (id === partId) node.dataset.current = 'true';
      const label = el('div', 'identity');
      label.append(el('span', 'position', position), el('strong', null, card?.label || 'PHerc. ' + number));
      node.append(label);
      if (model) {
        const img = el('img', 'model');
        img.alt = '';
        img.src = 'media/' + model.f;
        node.append(img);
      }
      if (card) node.append(el('span', 'arrow', '↗'));
      else node.append(el('span', 'missing', t('Brak osobnej karty w tym atlasie', 'No separate record in this atlas')));
      body.append(node);
    }
    figure.append(body, el('figcaption', null, t('Kolejność od góry do dołu. Każdy model pokazano w osobnej skali i orientacji.',
      'Order from top to bottom. Each model has its own scale and orientation.')));
  } else {
    for (const [i, [parts, work]] of entry.groups.entries()) {
      const row = el('div', 'relation');
      if (entry.tentative && i === 0) row.dataset.uncertain = 'true';
      const nodes = el('div', 'pieces');
      for (const part of parts) {
        const key = records[part] ?? (entry.key === '1691' ? 1715 : null);
        const piece = el(key ? 'a' : 'span', 'number', part);
        if (key) {
          piece.href = record(key);
          piece.target = '_blank';
          piece.rel = 'noopener noreferrer';
          piece.title = 'Chartes · PHerc. ' + (entry.key === '1691' ? '1691 · ' : '') + part;
          piece.setAttribute('aria-label', piece.title + t(' (nowa karta)', ' (new tab)'));
        }
        nodes.append(piece);
      }
      const line = el('span', 'line');
      line.setAttribute('aria-hidden', 'true');
      row.append(nodes, line, el('strong', 'work', work));
      figure.append(row);
    }
    figure.append(el('figcaption', null, t('Wybierz numer, by otworzyć Chartes. Linie pokazują przypisanie do dzieła. Układ numerów nie wyznacza położenia na papirusie.',
      'Select a number to open Chartes. Lines connect pieces to a work. Number order does not indicate physical placement.')));
  }
  return figure;
}

export function mountJoins(root, cards, {en = false, id = '', date = '', sub = '', setSub, go} = {}) {
  const t = (pl, english) => en ? english : pl;
  const format = iso => new Intl.DateTimeFormat(CM.locale,
    {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'}).format(new Date(iso));
  const visible = cases(t).filter(c => !date || !c.date || c.date <= date);
  const matches = c => c.parts?.some(([, key]) => key === id);
  const selected = id ? visible.find(matches) : visible.find(entry => entry.key === sub) || visible[0];
  const wrap = el('section', 'shell');
  wrap.lang = en ? 'en' : 'pl';
  wrap.append(el('h2', 'heading', t('Powiązania fragmentów', 'Fragment connections')));
  root.replaceChildren(wrap);
  if (!selected) {
    const prompt = el('div', 'empty');
    const browse = el('button', 'browse', t('Zobacz inne przykłady', 'Explore other examples'));
    browse.type = 'button';
    browse.onclick = () => {
      if (go) location.hash = go('joins', 'all', date);
      else mountJoins(root, cards, {en, date, setSub});
    };
    prompt.append(el('p', null, t('Brak udokumentowanego połączenia dla tej karty w wybranym okresie.',
      'No connection documented for this record in the selected period.')), browse);
    if (go && id) {
      const note = CM.pick('Tutaj sprawdzisz, czy rozdzielone części należały do jednego zwoju. Ślady pisma znajdziesz na mapie atramentu.', 'This view connects separated pieces of a scroll. See the ink map for traces of writing.', 'Qui si collegano parti separate di un rotolo. Per le tracce di scrittura apri la mappa dell’inchiostro.', 'Cette vue relie les parties séparées d’un rouleau. La carte de l’encre montre les traces d’écriture.', 'Hier geht es um zusammengehörige Teile einer Rolle. Schriftspuren zeigt die Tintenkarte.', 'Εδώ φαίνεται ποια χωριστά τμήματα ανήκαν στον ίδιο κύλινδρο. Για ίχνη γραφής δείτε τον χάρτη μελανιού.');
      const link = el('a', 'browse', t('Mapa atramentu','Ink map')+' →');
      link.href=go('ink',id,date);
      prompt.insertBefore(el('p',null,note),browse);
      prompt.insertBefore(link,browse);
    }
    wrap.append(prompt);
    return;
  }
  wrap.append(el('p', 'intro', t('Co pozwala połączyć dwa fragmenty? Porównaj kierunek pisma, oznaczenia części i opisy w katalogach.',
    'What connects two fragments? Compare the direction of writing, the labels on individual pieces and the catalogue evidence.')));
  const board = el('div', 'board');
  const controls = el('div', 'picker');
  const compact = el('select', 'select');
  compact.setAttribute('aria-label', t('Wybierz przykład', 'Choose an example'));
  const detail = el('article', 'entry');
  detail.setAttribute('aria-live', 'polite');
  detail.setAttribute('aria-atomic', 'true');
  const buttons = new Map();
  function choose(entry, fromPicker = false) {
    if (!entry) return;
    // Keep the Atlas object filter and “Copy view link” consistent when
    // switching from a specific object to a different historical example.
    if (fromPicker && id && !matches(entry) && go) {
      location.hash = go('joins', 'all', date, entry.key);
      return;
    }
    if (fromPicker && !id) setSub?.(entry.key);
    compact.value = entry.key;
    compact.dispatchEvent(new Event('cm-sync'));
    for (const [item, button] of buttons) button.setAttribute('aria-pressed', String(entry === item));
    const status = el('div', 'status');
    const badge = el('span', 'level', entry.level);
    if (entry.tentative) badge.dataset.uncertain = 'true';
    status.append(badge);
    if (entry.date) {
      const time = el('time', null, t('Ogłoszono ', 'Announced ') + format(entry.date));
      time.dateTime = entry.date;
      status.append(time);
    } else {
      status.append(el('span', null, t('Data przypisania nieustalona · poza osią czasu',
        'Attribution date unknown · outside the timeline')));
    }
    const refs = el('div', 'refs');
    refs.append(el('span', 'reference', t('Źródła', 'Sources')), ...entry.sources.map(sourceLink));
    const note = el('p', 'limit', entry.limit);
    detail.replaceChildren(status, el('h3', 'title', entry.title), diagram(entry, cards, t, id),
      el('p', 'reason', entry.why), note, refs);
  }
  for (const dated of [true, false]) {
    const entries = visible.filter(c => Boolean(c.date) === dated);
    if (!entries.length) continue;
    const label = dated ? t('Datowane ogłoszenia', 'Dated announcements') : t('Poza osią czasu', 'Outside the timeline');
    const group = el('div', 'collection');
    group.append(el('p', 'eyebrow', label));
    const mobile = el('optgroup');
    mobile.label = label;
    for (const entry of entries) {
      const b = el('button', 'pick');
      b.type = 'button';
      b.append(el('strong', null, entry.label), el('span', null, entry.hint));
      b.onclick = () => choose(entry, true);
      buttons.set(entry, b);
      group.append(b);
      const option = el('option', null, entry.label);
      option.value = entry.key;
      mobile.append(option);
    }
    compact.append(mobile);
    controls.append(group);
  }
  if (!visible.some(c => c.date)) {
    wrap.append(el('p', 'date-note', t('Do tej daty nie ma w tym wyborze ogłoszeń. Przykłady katalogowe nie mają ustalonej daty przypisania.',
      'No dated announcements in this selection by the cutoff. The catalogue examples have no known attribution date.')));
  }
  compact.onchange = () => choose(visible.find(c => c.key === compact.value), true);
  board.append(controls, compact, detail);
  wrap.append(board);
  choose(selected);
}
