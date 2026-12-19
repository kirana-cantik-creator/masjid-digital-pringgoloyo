/* Batch 4: Al-Qur'an Juz 30 offline. Teks diunduh sekali dari Al-Quran Cloud, lalu disimpan di perangkat. Tidak diketik dari ingatan. */
(function(){
  const esc = MDP.esc, KEY = 'mdp:quran:juz30', PK = 'mdp:quran:prefs', API = 'https://api.alquran.cloud/v1';
  const rd = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const norm = s => String(s || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');

  async function getJson(url, ms){
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 30000);
    try {
      const r = await fetch(url, {signal: c.signal});
      if (!r.ok) { const e = new Error('Layanan menolak permintaan (kode ' + r.status + ').'); e.http = r.status; throw e; }
      const j = await r.json(); if (!j || j.code !== 200 || !j.data) throw new Error('Respons layanan tidak sesuai.');
      return j.data;
    } finally { clearTimeout(t); }
  }

  /* Menyusun dan memeriksa data: harus lengkap, berurutan, dan sama panjang antara teks Arab dan terjemahan. */
  function build(ar, tr){
    const A = ar.ayahs, T = tr.ayahs;
    if (!Array.isArray(A) || !Array.isArray(T) || !A.length || A.length !== T.length) throw new Error('Data tidak lengkap.');
    const surahs = {}, ayat = {};
    for (let i = 0; i < A.length; i++) {
      const a = A[i], t = T[i];
      if (!a.surah || !t.surah || a.surah.number !== t.surah.number || a.numberInSurah !== t.numberInSurah) throw new Error('Urutan ayat Arab dan terjemahan tidak cocok.');
      if (typeof a.text !== 'string' || !a.text.trim() || typeof t.text !== 'string' || !t.text.trim()) throw new Error('Ada ayat yang kosong.');
      const s = a.surah.number;
      surahs[s] = surahs[s] || {no:s, arab:a.surah.name, latin:a.surah.englishName, arti:a.surah.englishNameTranslation, jumlah:a.surah.numberOfAyahs, jenis:a.surah.revelationType};
      (ayat[s] = ayat[s] || []).push({n:a.numberInSurah, a:a.text.trim(), t:t.text.trim()});
    }
    const nos = Object.keys(surahs).map(Number).sort((x, y) => x - y);
    for (const s of nos) {
      const L = ayat[s]; if (L.length !== surahs[s].jumlah) throw new Error('Surah nomor ' + s + ' tidak lengkap.');
      L.forEach((x, i) => { if (x.n !== i + 1) throw new Error('Nomor ayat surah ' + s + ' tidak berurutan.'); });
    }
    if (nos.length !== 37 || nos[0] !== 78 || nos[36] !== 114) throw new Error('Cakupan surah tidak sesuai Juz 30.');
    /* Ayat pertama tiap surah (kecuali 1 dan 9) diawali basmalah di data sumber. Dipisahkan agar tampil sebagai judul. */
    let bism = '';
    nos.forEach(s => { if (s === 1 || s === 9) return; const f = ayat[s][0], w = f.a.split(/\s+/); if (w.length > 4 && norm(w[0]) === 'بسم') { if (!bism) bism = w.slice(0, 4).join(' '); if (w.slice(0, 4).join(' ') === bism) f.a = w.slice(4).join(' '); } });
    return {v:1, diunduh:new Date().toISOString(), ed:{ar:{nama:(ar.edition && (ar.edition.englishName || ar.edition.identifier)) || 'Arab'}, tr:{nama:(tr.edition && (tr.edition.name || tr.edition.englishName || tr.edition.identifier)) || 'Terjemahan'}}, bism, surahs:nos.map(s => surahs[s]), ayat};
  }
  async function download(){
    const ar = await getJson(API + '/juz/30/quran-uthmani'); let tr;
    try { tr = await getJson(API + '/juz/30/id.indonesian'); }
    catch (e) {
      if (!e.http) throw e;
      const eds = await getJson(API + '/edition/language/id'), pick = (Array.isArray(eds) ? eds : []).find(x => x.type === 'translation' && x.format === 'text');
      if (!pick) throw e; tr = await getJson(API + '/juz/30/' + encodeURIComponent(pick.identifier));
    }
    return build(ar, tr);
  }
  const errMsg = e => e.name === 'AbortError' ? 'Waktu habis. Periksa internet lalu coba lagi.' : e.message === 'PENUH' ? 'Penyimpanan HP penuh. Kosongkan ruang lalu coba lagi.' : e instanceof TypeError ? 'Tidak ada koneksi internet, atau layanan tidak bisa dijangkau.' : 'Gagal mengunduh: ' + e.message;

  function juz(box){
    const data = rd(KEY, null), pr = Object.assign({size:1.6, tr:true, last:null, surah:78}, rd(PK, {})), save = () => wr(PK, pr);
    if (!data) {
      box.innerHTML = `<div class="card"><h3>Al-Qur'an Juz 30 (offline)</h3><p class="note" style="margin-bottom:10px">Unduh sekali, lalu bisa dibaca tanpa internet. Teks Arab dan terjemahan Indonesia diambil dari layanan Al-Quran Cloud (alquran.cloud). Butuh kurang dari 2 MB data internet.</p><button class="btn" id="jz-dl" type="button">Unduh Juz 30</button><p class="note" id="jz-st" role="status" style="margin-top:10px"></p></div>`;
      const dl = box.querySelector('#jz-dl'), st = box.querySelector('#jz-st');
      dl.onclick = async () => {
        dl.disabled = true; st.style.color = ''; st.textContent = 'Mengunduh… jangan tutup halaman ini.';
        try { const d = await download(); if (!wr(KEY, d)) throw new Error('PENUH'); MDP.toast('Juz 30 tersimpan untuk dibaca offline.'); juz(box); }
        catch (e) { dl.disabled = false; st.style.color = '#B42318'; st.textContent = errMsg(e); }
      };
      return;
    }
    const last = pr.last && data.ayat[pr.last.s] ? pr.last : null;
    box.innerHTML = `<div class="card"><h3>Al-Qur'an Juz 30 (offline)</h3>
      <div class="toolbar"><select id="jz-s" aria-label="Pilih surah">${data.surahs.map(s => `<option value="${s.no}">${s.no}. ${esc(s.latin)} (${s.jumlah} ayat)</option>`).join('')}</select><button class="btn ghost sm" id="jz-p" type="button" aria-label="Surah sebelumnya">‹</button><button class="btn ghost sm" id="jz-n" type="button" aria-label="Surah berikutnya">›</button></div>
      <div class="row" style="margin-bottom:10px;align-items:center"><button class="btn sm ghost" id="jz-m" type="button" aria-label="Kecilkan huruf">A−</button><button class="btn sm ghost" id="jz-pl" type="button" aria-label="Besarkan huruf">A+</button><label class="chk" style="margin:0"><input type="checkbox" id="jz-t"> Terjemahan</label>${last ? '<button class="btn sm gold" id="jz-l" type="button">Lanjutkan terakhir dibaca</button>' : ''}</div>
      <div id="jz-rd"></div>
      <p class="note" style="margin-top:12px">Sumber teks: ${esc(data.ed.ar.nama)}. Terjemahan: ${esc(data.ed.tr.nama)}. Layanan Al-Quran Cloud, diunduh ${esc(new Date(data.diunduh).toLocaleDateString('id-ID'))}. Teks digital bisa saja memuat kekeliruan, jadi mohon bandingkan dengan mushaf cetak.</p>
      <button class="btn sm danger" id="jz-x" type="button">Hapus unduhan</button></div>`;
    box.style.setProperty('--sz', pr.size);
    const rdr = box.querySelector('#jz-rd'), sel = box.querySelector('#jz-s'), tb = box.querySelector('#jz-t'); tb.checked = pr.tr;
    const idx = () => data.surahs.findIndex(s => s.no === pr.surah);
    function show(s, focus){
      pr.surah = s; sel.value = String(s); save(); const sm = data.surahs.find(x => x.no === s), L = data.ayat[s];
      rdr.innerHTML = `<div style="text-align:center;margin:8px 0"><h4 style="font-family:var(--font-head);font-size:20px">${esc(sm.latin)} <span lang="ar" dir="rtl">${esc(sm.arab)}</span></h4><small class="note">${esc(sm.arti)} · ${sm.jumlah} ayat · ${sm.jenis === 'Meccan' ? 'Makkiyah' : 'Madaniyah'}</small></div>${data.bism ? `<div class="bism" lang="ar" dir="rtl">${esc(data.bism)}</div>` : ''}` +
        L.map(x => `<div class="ayat${pr.last && pr.last.s === s && pr.last.n === x.n ? ' mk' : ''}" id="ay-${s}-${x.n}"><div class="ar" lang="ar" dir="rtl">${esc(x.a)} <span class="no">${x.n}</span></div>${pr.tr ? `<div class="tr">${x.n}. ${esc(x.t)}</div>` : ''}<button type="button" class="btn sm ghost" data-mk="${s}:${x.n}" aria-label="Tandai ayat ${x.n} sebagai terakhir dibaca">🔖 Tandai</button></div>`).join('');
      if (focus) { const el = rdr.querySelector('#ay-' + s + '-' + focus); if (el) el.scrollIntoView({block:'center'}); }
    }
    sel.onchange = () => show(Number(sel.value));
    box.querySelector('#jz-p').onclick = () => { const i = idx(); if (i > 0) show(data.surahs[i - 1].no); };
    box.querySelector('#jz-n').onclick = () => { const i = idx(); if (i < data.surahs.length - 1) show(data.surahs[i + 1].no); };
    const size = d => { pr.size = Math.max(1.2, Math.min(2.6, Math.round((pr.size + d) * 10) / 10)); box.style.setProperty('--sz', pr.size); save(); };
    box.querySelector('#jz-m').onclick = () => size(-0.2); box.querySelector('#jz-pl').onclick = () => size(0.2);
    tb.onchange = () => { pr.tr = tb.checked; show(pr.surah); };
    const lb = box.querySelector('#jz-l'); if (lb) lb.onclick = () => show(last.s, last.n);
    rdr.addEventListener('click', e => { const b = e.target.closest('[data-mk]'); if (!b) return; const p = b.dataset.mk.split(':').map(Number); pr.last = {s:p[0], n:p[1]}; save(); show(p[0]); MDP.toast('Ditandai: ayat ' + p[1] + '.'); });
    box.querySelector('#jz-x').onclick = () => MDP.ui.confirm('Hapus unduhan Juz 30 dari HP ini? Bisa diunduh lagi kapan saja.', () => { localStorage.removeItem(KEY); juz(box); MDP.toast('Unduhan dihapus.'); }, 'Ya, hapus');
    show(pr.surah >= 78 && pr.surah <= 114 ? pr.surah : 78);
  }
  const orig = MDP.pages.quran;
  MDP.pages.quran = view => { if (orig) orig(view); const box = document.createElement('div'); box.style.marginBottom = '14px'; view.insertBefore(box, view.firstChild); juz(box); };
  MDP.quran = {build};
})();
