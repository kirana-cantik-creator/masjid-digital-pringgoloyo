/* Juz 30 untuk dibaca tanpa internet. Teks diunduh sekali dari berkas statis quran-json (versi dikunci) lalu disimpan di HP. Tidak diketik atau diubah oleh aplikasi ini. */
(function(){
  const esc = MDP.esc, KEY = 'mdp:quran:juz30', PK = 'mdp:quran:prefs', MK = 'mdp:quran:mark';
  const BASE = 'https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/chapters/id/';
  const EXPECT = {78:40,79:46,80:42,81:29,82:19,83:36,84:25,85:22,86:17,87:19,88:26,89:30,90:20,91:15,92:21,93:11,94:8,95:8,96:19,97:5,98:8,99:8,100:11,101:11,102:8,103:3,104:9,105:5,106:4,107:7,108:3,109:6,110:3,111:5,112:4,113:5,114:6};
  const TOTAL = Object.keys(EXPECT).reduce((s, k) => s + EXPECT[k], 0);
  const rd = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const dig = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const ATTR = '<p class="note" style="margin-top:12px">Sumber: paket quran-json (teks Uthmani dari The Noble Qur’an Encyclopedia, terjemahan Indonesia Kemenag RI melalui QuranEnc; lisensi CC BY-SA 4.0). Aplikasi ini tidak mengubah teks. Cocokkan dengan mushaf cetak sebelum dijadikan rujukan.</p>';

  function parse(j, n){
    if (!j || typeof j !== 'object' || !Array.isArray(j.verses)) throw new Error('Format data surah ' + n + ' tidak dikenali.');
    if (j.verses.length !== EXPECT[n]) throw new Error('Jumlah ayat surah ' + n + ' tidak sesuai (' + j.verses.length + ' dari ' + EXPECT[n] + ').');
    return {n, ar:String(j.name || ''), la:String(j.transliteration || ''), mk:String(j.translation || ''), v:j.verses.map((v, i) => {
      if (!v || typeof v.text !== 'string' || !v.text.trim()) throw new Error('Teks ayat ' + n + ':' + (i + 1) + ' kosong atau tidak valid.');
      return {a:i + 1, t:v.text, i:typeof v.translation === 'string' ? v.translation : ''};
    })};
  }
  /* Berkas juz30.json di situs ini dipakai lebih dulu (tanpa pihak ketiga). Bila tidak ada atau tidak lolos pemeriksaan, jatuh ke CDN. */
  async function fromLocal(){
    let res, j; try { res = await fetch('juz30.json', {cache:'no-store'}); if (!res.ok) return null; j = await res.json(); } catch (e) { return null; }
    if (!j || !Array.isArray(j.s) || j.s.length !== Object.keys(EXPECT).length) return null;
    const out = [];
    for (const x of j.s) {
      if (!x || EXPECT[x.n] === undefined || !Array.isArray(x.v) || x.v.length !== EXPECT[x.n]) return null;
      for (let i = 0; i < x.v.length; i++) { const v = x.v[i]; if (!v || v.a !== i + 1 || typeof v.t !== 'string' || !v.t.trim() || typeof v.i !== 'string') return null; }
      out.push({n:x.n, ar:String(x.ar || ''), la:String(x.la || ''), mk:String(x.mk || ''), v:x.v.map(v => ({a:v.a, t:v.t, i:v.i}))});
    }
    out.sort((p, q2) => p.n - q2.n);
    if (new Set(out.map(x => x.n)).size !== out.length || out.reduce((t, x) => t + x.v.length, 0) !== TOTAL) return null;
    return out;
  }
  /* Salinan Juz 30 yang ikut dalam situs (quran-juz30.json). Bila hilang atau rusak, pakai unduhan per surah dari CDN. */
  async function fromLocal(ns){
    try {
      const res = await fetch('quran-juz30.json', {cache:'no-store'}); if (!res.ok) return null;
      const j = await res.json(); if (!Array.isArray(j)) return null;
      return ns.map(n => { const c = j.find(x => x && x.id === n); if (!c) throw new Error('hilang'); return parse(c, n); });
    } catch (e) { return null; }
  }
  async function download(onP){
    const ns0 = Object.keys(EXPECT).map(Number), loc = await fromLocal(ns0);
    if (loc) {
      if (loc.reduce((s, x) => s + x.v.length, 0) !== TOTAL) throw new Error('Jumlah seluruh ayat tidak sesuai.');
      const d0 = {versi:1, diunduh:new Date().toISOString(), s:loc}; if (!wr(KEY, d0)) throw new Error('Penyimpanan HP penuh atau dinonaktifkan.');
      onP(ns0.length, ns0.length); return d0;
    }
    const lokal = await fromLocal();
    if (lokal) { const data = {versi:1, diunduh:new Date().toISOString(), s:lokal}; if (!wr(KEY, data)) throw new Error('Penyimpanan HP penuh atau dinonaktifkan.'); onP(lokal.length, lokal.length); return data; }
    const ns = Object.keys(EXPECT).map(Number), queue = ns.slice(), out = []; let done = 0, failed = false;
    const worker = async () => {
      while (queue.length) {
        const n = queue.shift();
        try {
          let res; try { res = await fetch(BASE + n + '.json', {cache:'no-store'}); } catch (e) { throw new Error('Tidak ada koneksi internet.'); }
          if (!res.ok) throw new Error('Gagal mengunduh surah ' + n + ' (kode ' + res.status + ').');
          let j; try { j = await res.json(); } catch (e) { throw new Error('Isi data surah ' + n + ' bukan JSON yang valid.'); }
          out.push(parse(j, n)); if (!failed) onP(++done, ns.length);
        } catch (e) { failed = true; queue.length = 0; throw e; }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    out.sort((a, b) => a.n - b.n);
    if (out.reduce((s, x) => s + x.v.length, 0) !== TOTAL) throw new Error('Jumlah seluruh ayat tidak sesuai.');
    const data = {versi:1, diunduh:new Date().toISOString(), s:out};
    if (!wr(KEY, data)) throw new Error('Penyimpanan HP penuh atau dinonaktifkan.');
    return data;
  }

  const orig = MDP.pages.quran;
  MDP.pages.quran = view => { orig(view); const box = document.createElement('div'); box.id = 'j30'; view.prepend(box); draw(box, {s:null, goto:null}); };

  function draw(box, st){
    const data = rd(KEY, null);
    if (!data || !Array.isArray(data.s)) {
      box.innerHTML = `<div class="card" style="margin-bottom:14px"><h3>Juz 30: baca tanpa internet</h3><p>Unduh sekali (sekitar 0,1 MB, perlu internet). Setelah itu teks Arab dan terjemahan Indonesia tersimpan di HP ini dan bisa dibaca kapan saja.</p><button type="button" class="btn gold" id="j30-dl" style="margin-top:10px">Unduh Juz 30</button><p id="j30-st" class="note" role="status" aria-live="polite" style="margin-top:10px"></p>${ATTR}</div>`;
      const b = box.querySelector('#j30-dl'), s = box.querySelector('#j30-st');
      b.onclick = async () => { b.disabled = true; s.style.color = ''; s.textContent = 'Mengunduh…'; try { await download((d, t) => { s.textContent = 'Mengunduh ' + d + ' dari ' + t + ' surah…'; }); MDP.toast('Juz 30 tersimpan di HP ini.'); draw(box, st); } catch (e) { b.disabled = false; s.style.color = '#B42318'; s.textContent = e.message + ' Tidak ada data yang tersimpan. Coba lagi.'; } };
      return;
    }
    if (st.s) return surah(box, st, data);
    const mark = rd(MK, null), ms = mark && data.s.find(x => x.n === mark.s);
    box.innerHTML = `<div class="card" style="margin-bottom:14px"><h3>Juz 30: baca tanpa internet</h3><p class="note">Tersimpan di HP ini. Bisa dibaca tanpa internet.</p>${ms ? `<p style="margin:10px 0"><button type="button" class="btn gold" id="j30-go">Lanjutkan: ${esc(ms.la)} ayat ${mark.a}</button></p>` : ''}<div class="surahgrid">${data.s.map(x => `<button type="button" class="surahbtn" data-s="${x.n}"><span>${x.n}. ${esc(x.la)}</span><span class="ar">${esc(x.ar)}</span></button>`).join('')}</div><div class="row" style="margin-top:12px"><button type="button" class="btn ghost sm" id="j30-re">Unduh ulang</button><button type="button" class="btn danger sm" id="j30-rm">Hapus unduhan</button></div>${ATTR}</div>`;
    box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { st.s = +b.dataset.s; st.goto = null; draw(box, st); });
    const go = box.querySelector('#j30-go'); if (go) go.onclick = () => { st.s = mark.s; st.goto = mark.a; draw(box, st); };
    box.querySelector('#j30-re').onclick = () => { localStorage.removeItem(KEY); draw(box, st); };
    box.querySelector('#j30-rm').onclick = () => MDP.ui.confirm('Hapus Juz 30 dari HP ini? Penanda bacaan tetap ada, dan Anda bisa mengunduhnya lagi.', () => { localStorage.removeItem(KEY); draw(box, st); MDP.toast('Unduhan dihapus.'); }, 'Ya, hapus');
  }

  function surah(box, st, data){
    const x = data.s.find(s => s.n === st.s), pf = Object.assign({fs:28, tr:true}, rd(PK, {})), mark = rd(MK, null), i = data.s.indexOf(x);
    box.innerHTML = `<div class="card" style="margin-bottom:14px"><div class="row" style="justify-content:space-between;align-items:center"><button type="button" class="btn ghost sm" id="j-back">‹ Daftar surah</button><div class="row"><button type="button" class="btn ghost sm" id="j-amin" aria-label="Perkecil huruf">A−</button><button type="button" class="btn ghost sm" id="j-aplus" aria-label="Perbesar huruf">A+</button></div></div>
      <h3 style="margin:12px 0 2px">${x.n}. ${esc(x.la)} <span class="ar" style="font-size:1.1em">${esc(x.ar)}</span></h3>${x.mk ? `<p class="note">${esc(x.mk)} · ${x.v.length} ayat</p>` : ''}
      <label class="chk" style="margin-top:8px"><input type="checkbox" id="j-tr"${pf.tr ? ' checked' : ''}> Tampilkan terjemahan</label>
      <div style="--arfs:${pf.fs}px">${x.v.map(v => `<div class="ayah${mark && mark.s === x.n && mark.a === v.a ? ' mark' : ''}" data-a="${v.a}"><div class="ar" dir="rtl" lang="ar">${esc(v.t)} <span class="no">${dig(v.a)}</span></div>${pf.tr && v.i ? `<div class="tr">${v.a}. ${esc(v.i)}</div>` : ''}<button type="button" class="btn sm ghost" data-mark="${v.a}">🔖 Tandai terakhir dibaca</button></div>`).join('')}</div>
      <div class="row" style="justify-content:space-between;margin-top:14px">${i > 0 ? `<button type="button" class="btn ghost sm" id="j-prev">‹ ${esc(data.s[i - 1].la)}</button>` : '<span></span>'}${i < data.s.length - 1 ? `<button type="button" class="btn ghost sm" id="j-next">${esc(data.s[i + 1].la)} ›</button>` : '<span></span>'}</div>${ATTR}</div>`;
    const save = () => wr(PK, pf);
    box.querySelector('#j-back').onclick = () => { st.s = null; draw(box, st); };
    box.querySelector('#j-amin').onclick = () => { pf.fs = Math.max(20, pf.fs - 2); save(); draw(box, st); };
    box.querySelector('#j-aplus').onclick = () => { pf.fs = Math.min(48, pf.fs + 2); save(); draw(box, st); };
    box.querySelector('#j-tr').onchange = e => { pf.tr = e.target.checked; save(); draw(box, st); };
    const p = box.querySelector('#j-prev'), n = box.querySelector('#j-next');
    if (p) p.onclick = () => { st.s = data.s[i - 1].n; draw(box, st); window.scrollTo(0, 0); }; if (n) n.onclick = () => { st.s = data.s[i + 1].n; draw(box, st); window.scrollTo(0, 0); };
    box.querySelectorAll('[data-mark]').forEach(b => b.onclick = () => { wr(MK, {s:x.n, a:+b.dataset.mark}); MDP.toast('Ditandai: ' + x.la + ' ayat ' + b.dataset.mark); draw(box, st); });
    if (st.goto) { const el = box.querySelector('[data-a="' + st.goto + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({block:'center'}); st.goto = null; }
  }
})();
