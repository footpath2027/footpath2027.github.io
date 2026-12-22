/* 日本語の行を文節の切れ目だけで折る（Safari は word-break:auto-phrase が効かないため）。
   切れ目に <wbr> を置くだけで、文字は変えない。対応しない端末では普通の折り返しのまま。 */
(() => {
  if (!window.Intl || !Intl.Segmenter) return;
  const seg = new Intl.Segmenter('ja', { granularity: 'word' });
  const hira = /^[ぁ-んー]+$/, kanji = /^[一-龠々]+$/, kata = /^[ァ-ヴー]+$/;
  const tail = new Set('から まで より ので など ます です ました ません でした ください できます なります かかり られる られ れる ながら けれど について による として'.split(' '));
  /* 前の句から離すと読みにくい語（参加する／方・決まり／しだい・この／ページ・大／ホール） */
  const cling = new Set('方 中 後 前 上 とき ごろ しだい ため こと'.split(' ')), lead = new Set('この その あの 大'.split(' ')), joshi = new Set('に を は が で と も の へ'.split(' '));
  function phrases(text) {
    const out = [];
    let cur = '', last = '', hold = false;
    for (const { segment: w } of seg.segment(text)) {
      let join = !cur || hold;
      if (!join) {
        const size = cur.length + w.length;
        if (/^[\s、。，．,.:：）)」』】〉！？!?・〜～%％→-]/.test(w)) join = true;
        else if (/[、。！？!?・\s→]$/.test(last)) join = false;
        else if (/^[このそのあの]{2}$/.test(w) && lead.has(w)) join = false;
        else if (last === 'の' && w.length === 1 && kanji.test(w)) join = size <= 8;
        else if (hira.test(w) && (w.length < 3 || tail.has(w))) join = true;
        else if (/[0-9０-９.,:：\/-]$/.test(last)) join = true;
        else if (cling.has(w) && /[ぁ-ん0-9]$/.test(last) && size <= 12) join = true;
        else if (lead.has(last) && size <= 9) join = true;
        else if (kanji.test(w) && kanji.test(last)) join = size <= 7;
        else if (kata.test(w) && kata.test(last)) join = size <= 11;
      }
      if (join) cur += w; else { out.push(cur); cur = w; }
      hold = /^[（(「『【〈]$/.test(w) || ((w === 'お' || w === 'ご') && (!hira.test(last) || joshi.has(last)));
      last = w;
    }
    if (cur) out.push(cur);
    return out;
  }
  const nodes = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walk.nextNode())) {
    const el = n.parentElement;
    if (!/[ぁ-んァ-ヴ一-龠]/.test(n.data) || !el.closest('p,li,dd,summary,small,td,.note,.caution')) continue;
    if (el.closest('svg,script,style,thead,button,.hd,.phone,.jump')) continue;
    const st = getComputedStyle(el);
    if (st.whiteSpace === 'nowrap' || /flex|grid/.test(st.display)) continue;
    nodes.push(n);
  }
  for (const t of nodes) {
    const el = t.parentElement, f = document.createDocumentFragment();
    phrases(t.data).forEach((s, i) => {
      if (i) f.append(document.createElement('wbr'));
      /* Safari は keep-all でも括弧と桁のコンマのあとで折るので、その短い句はまとめる（span は CSS に拾われるので使わない） */
      const word = s.trimEnd();
      if (/^[（(「『【〈]|[0-9],[0-9]|[）)」』】〉]./.test(word) && word.length <= 12) {
        const k = document.createElement('j-b'); k.textContent = word;
        f.append(k, s.slice(word.length));
      } else f.append(s);
    });
    t.replaceWith(f);
    el.classList.add('jb');
  }
})();
