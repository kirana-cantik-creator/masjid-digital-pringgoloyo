/* Tahap 9A: sinkron data ke repository GitHub PRIVAT lewat API. Token hanya disimpan di perangkat ini. */
(function(){
  const esc = MDP.esc, PFX = 'mdp:' + MDP.masjidId + ':', CK = 'mdp:sync:cfg', SK = 'mdp:sync:state';
  const rd = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const cfg = () => Object.assign({owner:'', repo:'', branch:'main', path:'data/' + MDP.masjidId + '.json', token:'', auto:true, pub:false, pubRepo:'masjid-pringgoloyo-publik'}, rd(CK, {}));
  const state = p => { const s = Object.assign({sha:null, dirty:false, last:0, pubHash:null}, rd(SK, {})); if (p) { Object.assign(s, p); wr(SK, s); } return s; };
  const JAMAAH = MDP.mode !== 'pengurus';
  const ready = () => { if (JAMAAH) return false; const c = cfg(); return !!(c.owner && c.repo && c.token); };
  const enc = s => { let x = ''; new TextEncoder().encode(s).forEach(c => x += String.fromCharCode(c)); return btoa(x); };
  const dec = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const H = () => ({Authorization:'Bearer ' + cfg().token, Accept:'application/vnd.github+json', 'X-GitHub-Api-Version':'2022-11-28'});
  const base = () => { const c = cfg(); return 'https://api.github.com/repos/' + encodeURIComponent(c.owner) + '/' + encodeURIComponent(c.repo); };
  const fileUrl = () => '/contents/' + cfg().path.split('/').map(encodeURIComponent).join('/');
  const localKeys = () => Object.keys(localStorage).filter(k => k.startsWith(PFX) && k !== PFX + 'qris_img');
  const errMsg = s => s === 401 ? 'Token salah atau sudah kedaluwarsa.' : s === 403 ? 'Izin token kurang (perlu Contents: Read and write) atau batas akses tercapai.' : s === 404 ? 'Repository atau file tidak ditemukan, atau token tidak punya akses.' : 'GitHub menolak permintaan (kode ' + s + ').';
  const NET = {ok:false, net:true, msg:'Tidak ada koneksi internet.'};
  let busy = false, again = false, timer = null, ver = 0;

  const LBL = {none:['Hanya di HP ini',''], ok:['Tersinkron','ok'], dirty:['Menunggu dikirim','warn'], sync:['Menyinkronkan…','warn'], conflict:['Perlu dicek','bad'], error:['Gagal sinkron','bad'], jamaah:['Mode jamaah','']};
  function setStatus(s, msg){
    const el = document.getElementById('syncChip'); if (!el) return; const l = LBL[s];
    el.innerHTML = '<span aria-hidden="true">☁</span><span class="lbl"> ' + l[0] + '</span>'; el.className = 'sync-chip ' + l[1]; el.title = msg || ''; el.setAttribute('aria-label', 'Status penyimpanan: ' + l[0]);
  }
  function snapshot(){ const o = {}; localKeys().forEach(k => { try { o[k.slice(PFX.length)] = JSON.parse(localStorage.getItem(k)); } catch (e) {} }); return {versi:1, masjid:MDP.masjidId, disimpan:new Date().toISOString(), data:o}; }
  function apply(d){
    localKeys().forEach(k => { if (!(k.slice(PFX.length) in d)) localStorage.removeItem(k); });
    Object.keys(d).forEach(k => { try { localStorage.setItem(PFX + k, JSON.stringify(d[k])); } catch (e) {} });
  }
  async function check(){
    let res; try { res = await fetch(base(), {headers:H(), cache:'no-store'}); } catch (e) { return NET; }
    if (!res.ok) return {ok:false, status:res.status, msg: res.status === 404 ? 'Repository tidak ditemukan, atau token tidak punya akses ke repository ini.' : errMsg(res.status)};
    const j = await res.json(); return {ok:true, priv:!!j.private, push:!!(j.permissions && j.permissions.push)};
  }
  async function remoteGet(){
    const c = cfg(); let res;
    try { res = await fetch(base() + fileUrl() + '?ref=' + encodeURIComponent(c.branch) + '&_=' + Date.now(), {headers:H(), cache:'no-store'}); } catch (e) { return NET; }
    if (res.status === 404) { const ck = await check(); return ck.ok ? {ok:true, missing:true} : ck; }
    if (!res.ok) return {ok:false, status:res.status, msg:errMsg(res.status)};
    const j = await res.json(); let data; try { data = JSON.parse(dec(j.content)); } catch (e) { return {ok:false, msg:'Isi file di GitHub tidak bisa dibaca.'}; }
    return {ok:true, sha:j.sha, data};
  }
  const fail = (s, r) => { setStatus(s, r.msg); return r; };

  /* Data umum: satu file di repository PUBLIK terpisah. Tidak memuat keuangan, data jamaah, nomor HP, alamat pribadi, atau token. */
  MDP.PUB = {owner:'kirana-cantik-creator', repo:'masjid-pringgoloyo-publik', branch:'main', path:'publik.json'};
  const PUB_OBJ = ['profil','jadwal_cfg','tv_cfg','app_cfg','ticker_cfg','beranda_cfg'], PUB_LIST = ['petugas','kegiatan','pengumuman','doa','pengurus','ticker','berita','masjid_lain','video','fasilitas','blog'];
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); };
  function publicSnapshot(){
    const d = {}; PUB_OBJ.concat(['petugas','kegiatan','pengumuman','doa','ticker','berita','masjid_lain','video','fasilitas','blog']).forEach(k => { const v = rd(PFX + k, undefined); if (v !== undefined) d[k] = v; });
    d.pengurus = rd(PFX + 'pengurus', []).filter(x => x.status !== 'Tidak aktif').map(x => ({nama:x.nama, jabatan:x.jabatan, periode:x.periode || ''}));
    if (Array.isArray(d.berita)) d.berita = d.berita.slice().sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal))).slice(0, 30);
    const newest = (a, f, n) => Array.isArray(a) ? a.slice().sort((x, y) => String(y[f] || y.id).localeCompare(String(x[f] || x.id))).slice(0, n) : a;
    if (d.blog) d.blog = newest(d.blog, 'tanggal', 20); if (d.video) d.video = newest(d.video, 'id', 30); if (d.fasilitas) d.fasilitas = d.fasilitas.slice(0, 60);
    return {versi:1, diperbarui:new Date().toISOString(), data:d};
  }
  const pubBase = () => { const c = cfg(); return 'https://api.github.com/repos/' + encodeURIComponent(c.owner) + '/' + encodeURIComponent(c.pubRepo); };
  async function pubCheck(){
    if (!cfg().pub) return null; let res; try { res = await fetch(pubBase(), {headers:H(), cache:'no-store'}); } catch (e) { return {ok:false, msg:'Tidak ada koneksi internet.'}; }
    if (!res.ok) return {ok:false, msg:'Repository publik tidak ditemukan, atau token belum diberi akses ke repository itu.'};
    const j = await res.json(); return {ok:true, priv:!!j.private, push:!!(j.permissions && j.permissions.push)};
  }
  async function publish(o){
    o = o || {}; const c = cfg(); if (!c.pub || !c.pubRepo) return {ok:false, skipped:true, msg:'Penerbitan data umum belum diaktifkan.'};
    const snap = publicSnapshot(), h = hash(JSON.stringify(snap.data));
    if (!o.force && state().pubHash === h) return {ok:true, same:true};
    const url = pubBase() + '/contents/' + MDP.PUB.path; let res;
    try { res = await fetch(url + '?ref=' + MDP.PUB.branch + '&_=' + Date.now(), {headers:H(), cache:'no-store'}); } catch (e) { return NET; }
    let sha; if (res.status === 200) sha = (await res.json()).sha; else if (res.status !== 404) return {ok:false, msg:errMsg(res.status)};
    const body = {message:'Terbitkan data umum ' + new Date().toISOString(), content:enc(JSON.stringify(snap, null, 1)), branch:MDP.PUB.branch}; if (sha) body.sha = sha;
    try { res = await fetch(url, {method:'PUT', headers:Object.assign({'Content-Type':'application/json'}, H()), body:JSON.stringify(body)}); } catch (e) { return NET; }
    if (!res.ok) return {ok:false, msg: res.status === 404 ? 'Repository publik tidak ditemukan, atau token belum diberi akses ke repository itu.' : errMsg(res.status)};
    state({pubHash:h}); return {ok:true, msg:'Data umum diterbitkan.'};
  }
  async function loadPublik(){
    const P = MDP.PUB; let res;
    try { res = await fetch('https://raw.githubusercontent.com/' + P.owner + '/' + P.repo + '/' + P.branch + '/' + P.path + '?t=' + Math.floor(Date.now()/60000), {cache:'no-store'}); } catch (e) { return {ok:false, net:true}; }
    if (!res.ok) return {ok:false, missing:res.status === 404};
    let j; try { j = await res.json(); } catch (e) { return {ok:false}; }
    if (!j || j.versi !== 1 || !j.data || typeof j.data !== 'object') return {ok:false};
    if (rd(PFX + 'publik_meta', {}).diperbarui === j.diperbarui) return {ok:true, same:true};
    PUB_LIST.forEach(k => { if (Array.isArray(j.data[k])) wr(PFX + k, j.data[k]); else localStorage.removeItem(PFX + k); });
    PUB_OBJ.forEach(k => { const v = j.data[k]; if (v && typeof v === 'object' && !Array.isArray(v)) wr(PFX + k, v); else localStorage.removeItem(PFX + k); });
    wr(PFX + 'publik_meta', {diperbarui:j.diperbarui}); if (MDP.applyDemo) MDP.applyDemo(); window.dispatchEvent(new Event('mdp-synced')); return {ok:true};
  }

  async function push(o){
    o = o || {};
    if (!ready()) return {ok:false, msg:'Sinkron GitHub belum diatur.'};
    if (busy) { again = true; return {ok:false, busy:true, msg:''}; }
    busy = true; setStatus('sync');
    try {
      const ck = await check(); if (!ck.ok) return fail('error', ck);
      if (!ck.priv) return fail('error', {ok:false, msg:'Repository data ini PUBLIK, jadi data tidak dikirim. Ubah menjadi Private di Settings repository.'});
      if (!ck.push) return fail('error', {ok:false, msg:'Token ini hanya boleh membaca. Gunakan token dengan izin Contents: Read and write.'});
      const r = await remoteGet(); if (!r.ok) return fail('error', r);
      const conflict = {ok:false, conflict:true, msg:'Data di GitHub berbeda dari data terakhir yang disinkronkan (mungkin diubah dari perangkat lain). Ambil dari GitHub dulu, atau pilih timpa jika yakin.'};
      if (!r.missing && r.sha !== state().sha && !o.force) return fail('conflict', conflict);
      const v0 = ver, body = {message:'Simpan data ' + new Date().toISOString(), content:enc(JSON.stringify(snapshot(), null, 1)), branch:cfg().branch};
      if (!r.missing) body.sha = r.sha;
      let res; try { res = await fetch(base() + fileUrl(), {method:'PUT', headers:Object.assign({'Content-Type':'application/json'}, H()), body:JSON.stringify(body)}); } catch (e) { return fail('error', NET); }
      if (res.status === 409 || res.status === 422) return fail('conflict', conflict);
      if (!res.ok) return fail('error', {ok:false, msg:errMsg(res.status)});
      const j = await res.json(); state({sha:j.content.sha, dirty: ver !== v0, last:Date.now()}); setStatus(ver !== v0 ? 'dirty' : 'ok');
      let pm = ''; if (cfg().pub) { const pr = await publish(); if (!pr.ok && !pr.skipped) pm = ' Namun data umum belum terbit: ' + pr.msg; }
      return {ok:true, warn:!!pm, msg:'Data berhasil dikirim ke GitHub.' + pm};
    } finally { busy = false; if (again) { again = false; schedule(); } }
  }
  async function pull(o){
    o = o || {};
    if (!ready()) return {ok:false, msg:'Sinkron GitHub belum diatur.'};
    const s0 = state(); if (o.silent && s0.dirty) return {ok:true, skipped:true};
    if (busy) return {ok:false, busy:true, msg:''};
    busy = true; if (!o.silent) setStatus('sync');
    try {
      const r = await remoteGet(); if (!r.ok) return fail('error', r);
      if (r.missing) { setStatus(s0.dirty ? 'dirty' : 'ok'); return {ok:true, missing:true, msg:'Belum ada data di GitHub. Gunakan Kirim ke GitHub dulu.'}; }
      if (r.sha === s0.sha) { setStatus('ok'); return {ok:true, same:true, msg:'Data sudah yang terbaru.'}; }
      apply((r.data && r.data.data) || {}); state({sha:r.sha, dirty:false, last:Date.now()}); setStatus('ok');
      window.dispatchEvent(new Event('mdp-synced')); return {ok:true, msg:'Data dari GitHub berhasil diambil.'};
    } finally { busy = false; }
  }
  function schedule(){
    if (!ready() || !cfg().auto) return; clearTimeout(timer);
    timer = setTimeout(async () => { const r = await push(); if (!r.ok && !r.busy && MDP.toast) MDP.toast(r.msg, true); else if (r.warn && MDP.toast) MDP.toast(r.msg, true); }, 4000);
  }
  function changed(){ if (!ready()) return; ver++; state({dirty:true}); setStatus('dirty'); schedule(); }

  MDP.sync = {ready, cfg, state, push, pull, check, changed, publish, loadPublik, resetState: () => { if (ready()) state({sha:null, dirty:false}); }};

  /* Kartu pengaturan di menu Pengaturan */
  if (MDP.pages && MDP.pages.pengaturan) {
    const orig = MDP.pages.pengaturan;
    MDP.pages.pengaturan = view => {
      orig(view); const c = cfg(), box = document.createElement('div'); box.className = 'card'; box.style.marginTop = '14px';
      box.innerHTML = `<h3>Simpan ke GitHub</h3><div class="note-box"><b>Gunakan repository PRIVAT terpisah</b> dari repository situs, dan token fine-grained yang hanya boleh mengakses repository itu (izin Contents: Read and write). Token hanya disimpan di perangkat ini, tidak ikut diekspor atau dikirim. Jangan berikan token kepada siapa pun.</div>
        <form id="gh"><label class="fld"><span>Nama akun GitHub</span><input name="owner" autocomplete="off" value="${esc(c.owner)}"></label>
        <label class="fld"><span>Nama repository data (privat)</span><input name="repo" autocomplete="off" placeholder="masjid-pringgoloyo-data" value="${esc(c.repo)}"></label>
        <label class="fld"><span>Token GitHub</span><input name="token" type="password" autocomplete="off" placeholder="${c.token ? 'Tersimpan di HP ini (kosongkan jika tidak diganti)' : 'github_pat_...'}"></label>
        <label class="fld"><span>Cabang (branch)</span><input name="branch" value="${esc(c.branch)}"></label>
        <label class="chk"><input type="checkbox" name="auto"${c.auto ? ' checked' : ''}> Kirim otomatis setelah data berubah</label>
        <label class="chk"><input type="checkbox" name="pub"${c.pub ? ' checked' : ''}> Terbitkan data umum untuk jamaah dan layar TV</label>
        <p class="note" style="margin:-4px 0 10px">Hanya berisi jadwal salat, kegiatan, pengumuman, profil, doa, serta nama dan jabatan pengurus. Tidak ada keuangan, data jamaah, nomor HP, alamat pribadi, atau token. Repository ini harus <b>Public</b>, dan token perlu izin Contents: Read and write di repository ini juga.</p>
        <label class="fld"><span>Nama repository publik</span><input name="pubRepo" autocomplete="off" value="${esc(c.pubRepo)}"></label>
        <div class="row"><button class="btn">Simpan pengaturan</button><button type="button" class="btn ghost" id="gh-test">Uji koneksi</button></div></form>
        <div class="row" style="margin-top:12px"><button type="button" class="btn gold" id="gh-push">Kirim ke GitHub</button><button type="button" class="btn ghost" id="gh-pull">Ambil dari GitHub</button><button type="button" class="btn ghost" id="gh-pub">Terbitkan data umum sekarang</button><button type="button" class="btn danger" id="gh-off">Putuskan di HP ini</button></div>
        <p class="note" id="gh-st" role="status" aria-live="polite" style="margin-top:10px"></p>`;
      view.appendChild(box);
      const st = box.querySelector('#gh-st'), say = (m, bad) => { st.textContent = m; st.style.color = bad ? '#B42318' : ''; };
      const show = r => say(!r.ok ? r.msg : !r.priv ? 'BAHAYA: repository ini PUBLIK, siapa saja bisa membaca datanya. Ubah menjadi Private sebelum mengirim data.' : r.push ? 'Terhubung. Repository privat dan token boleh menulis.' : 'Terhubung, tetapi token hanya boleh membaca. Cocok untuk layar TV, tidak bisa mengirim data.', !r.ok || !r.priv);
      const form = box.querySelector('#gh');
      form.onsubmit = e => {
        e.preventDefault(); const d = Object.fromEntries(new FormData(form)), o = cfg();
        const n = {owner:d.owner.trim(), repo:d.repo.trim(), branch:(d.branch || 'main').trim(), path:o.path, token:d.token.trim() || o.token, auto:!!d.auto, pub:!!d.pub, pubRepo:(d.pubRepo || 'masjid-pringgoloyo-publik').trim()};
        if (!n.owner || !n.repo || !n.token) return say('Isi nama akun, nama repository, dan token.', true);
        if (!wr(CK, n)) return say('Gagal menyimpan pengaturan di HP ini.', true);
        if (n.owner !== o.owner || n.repo !== o.repo || n.branch !== o.branch) state({sha:null, dirty:localKeys().length > 0});
        say('Menguji koneksi…'); check().then(r => { show(r); if (r.ok && r.priv) say(st.textContent + ' Langkah berikut: tekan Kirim ke GitHub (jika data ada di HP ini) atau Ambil dari GitHub (jika data sudah ada di GitHub).'); setStatus(state().dirty ? 'dirty' : 'ok'); });
      };
      box.querySelector('#gh-test').onclick = () => { if (!ready()) return say('Simpan pengaturan dulu.', true); say('Menguji koneksi…'); check().then(async r => { show(r); const pr = await pubCheck(); if (pr) say(st.textContent + ' ' + (!pr.ok ? pr.msg : pr.priv ? 'Peringatan: repository publik ternyata Private, jamaah tidak bisa membacanya.' : !pr.push ? 'Token belum punya izin menulis ke repository publik.' : 'Repository publik siap.'), !pr.ok || pr.priv || !pr.push); }); };
      box.querySelector('#gh-push').onclick = async () => {
        if (!ready()) return say('Simpan pengaturan dulu.', true); say('Mengirim…'); const r = await push(); say(r.msg, !r.ok);
        if (r.conflict) MDP.ui.confirm('Timpa data di GitHub dengan data dari HP ini? Perubahan dari perangkat lain bisa hilang.', async () => { const r2 = await push({force:true}); say(r2.msg, !r2.ok); }, 'Ya, timpa GitHub');
      };
      box.querySelector('#gh-pub').onclick = async () => {
        if (!ready()) return say('Simpan pengaturan dulu.', true); if (!cfg().pub) return say('Centang Terbitkan data umum lalu Simpan pengaturan dulu.', true);
        say('Menerbitkan…'); const r = await publish({force:true}); say(r.ok ? 'Data umum berhasil diterbitkan. Jamaah akan melihatnya dalam beberapa menit.' : r.msg, !r.ok);
      };
      box.querySelector('#gh-pull').onclick = () => {
        if (!ready()) return say('Simpan pengaturan dulu.', true);
        MDP.ui.confirm('Data di HP ini akan diganti dengan data dari GitHub. Perubahan di HP yang belum terkirim akan hilang. Lanjutkan?', async () => { say('Mengambil…'); const r = await pull(); say(r.msg, !r.ok); }, 'Ya, ambil dari GitHub');
      };
      box.querySelector('#gh-off').onclick = () => MDP.ui.confirm('Hapus token dan pengaturan GitHub dari HP ini? Data di HP dan di GitHub tidak dihapus.', () => { localStorage.removeItem(CK); localStorage.removeItem(SK); setStatus('none'); MDP.toast('Pengaturan GitHub dihapus dari HP ini.'); MDP.pages.pengaturan(view.firstChild ? (view.innerHTML = '', view) : view); }, 'Ya, putuskan');
    };
  }

  if (JAMAAH) {
    setStatus('jamaah'); loadPublik(); setInterval(loadPublik, 120000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) loadPublik(); });
  } else {
  setStatus(ready() ? (state().dirty || !state().sha ? 'dirty' : 'ok') : 'none');
  if (ready() && cfg().auto) {
    (state().dirty ? push() : pull({silent:true})).then(r => { if (r && !r.ok && !r.busy) setStatus(r.conflict ? 'conflict' : 'error', r.msg); });
    window.addEventListener('online', () => { if (state().dirty) schedule(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && ready() && !state().dirty) pull({silent:true}); });
  }
  }
})();
