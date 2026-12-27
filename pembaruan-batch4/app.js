(function(){
  const ROUTES = [
    {id:'beranda',label:'Beranda',ico:'🏠'},
    {id:'profil',label:'Profil masjid',ico:'🕌',tahap:'Tahap 2'},
    {id:'jadwal',label:'Jadwal salat',ico:'🕰️',tahap:'Tahap 5'},
    {id:'kiblat',label:'Arah kiblat',ico:'🧭'},
    {id:'keuangan',label:'Keuangan masjid',ico:'💰',tahap:'Tahap 3'},
    {id:'jamaah',label:'Data jamaah',ico:'👥',tahap:'Tahap 4'},
    {id:'pengurus',label:'Struktur pengurus',ico:'🧭',tahap:'Tahap 4'},
    {id:'kegiatan',label:'Kegiatan masjid',ico:'📅',tahap:'Tahap 5'},
    {id:'donasi',label:'Infak dan donasi',ico:'🤲',tahap:'Tahap 6'},
    {id:'qris',label:'QRIS',ico:'🔳',tahap:'Tahap 6'},
    {id:'zakat',label:'Zakat',ico:'🌾',tahap:'Tahap 6'},
    {id:'kurban',label:'Kurban',ico:'🐐',tahap:'Tahap 6'},
    {id:'inventaris',label:'Inventaris',ico:'📦',tahap:'Tahap 2'},
    {id:'pengumuman',label:'Pengumuman',ico:'📢',tahap:'Tahap 5'},
    {id:'berita',label:'Berita',ico:'📰'},
    {id:'blog',label:'Blog masjid',ico:'✍️'},
    {id:'video',label:'Video',ico:'🎥'},
    {id:'fasilitas',label:'Fasilitas masjid',ico:'🏛️'},
    {id:'masjidlain',label:'Masjid sekitar',ico:'📍'},
    {id:'teks',label:'Teks berjalan situs',ico:'🔔'},
    {id:'quran',label:"Al-Qur'an dan doa",ico:'📖',tahap:'Tahap 2'},
    {id:'tv',label:'Layar TV masjid',ico:'📺',tahap:'Tahap 7'},
    {id:'laporan',label:'Laporan',ico:'📊',tahap:'Tahap 3'},
    {id:'pengaturan',label:'Pengaturan',ico:'⚙️',tahap:'Tahap 2'}
  ];
  const $ = s => document.querySelector(s);
  const view = $('#view'), nav = $('#nav'), sidebar = $('#sidebar'), scrim = $('#scrim');
  const rupiah = n => 'Rp ' + Number(n||0).toLocaleString('id-ID');

  MDP.toast = (msg, isErr) => {
    const t = document.createElement('div');
    t.className = 'toast' + (isErr ? ' err' : ''); t.textContent = msg;
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3500);
  };

  const PUBLIC = ['beranda','profil','jadwal','kiblat','kegiatan','pengumuman','berita','blog','video','fasilitas','masjidlain','pengurus','quran','tv'], JM = MDP.mode !== 'pengurus';
  const MENU = JM ? ROUTES.filter(r => PUBLIC.includes(r.id)) : ROUTES;
  nav.innerHTML = MENU.map(r => `<a href="#/${r.id}" data-id="${r.id}"><span class="ico">${r.ico}</span>${r.label}</a>`).join('');

  function toggleMenu(open){
    sidebar.classList.toggle('open', open); scrim.classList.toggle('show', open);
  }
  $('#menuBtn').onclick = () => toggleMenu(!sidebar.classList.contains('open'));
  scrim.onclick = () => toggleMenu(false);
  const todayStr = () => new Date(Date.now() - new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
  MDP.renderTicker = () => {
    const el = $('#ticker'), t = $('#tickerTxt'), c = Object.assign({aktif:true, kecepatan:'Sedang'}, MDP.storage.get('ticker_cfg', {})), h = todayStr();
    const items = MDP.storage.get('ticker', []).filter(x => x.teks && (!x.berakhir || x.berakhir >= h));
    if (!c.aktif || !items.length) { el.hidden = true; return; }
    const txt = items.map(x => x.teks).join('   •   '), key = txt + '|' + c.kecepatan;
    if (t.dataset.k !== key) { t.dataset.k = key; t.textContent = txt; const sp = {Lambat:[40, .28], Sedang:[24, .18], Cepat:[12, .1]}[c.kecepatan] || [24, .18]; t.style.animationDuration = (sp[0] + txt.length * sp[1]) + 's'; }
    el.hidden = false;
  };
  MDP.share = () => {
    const url = location.href.split('#')[0], p = MDP.getProfil(), msg = 'Assalamualaikum. Ini aplikasi ' + p.nama + ': jadwal salat, kegiatan, pengumuman, dan info masjid. Buka: ' + url;
    MDP.ui.sheet('Bagikan aplikasi', `<p style="margin-bottom:12px">${MDP.esc(msg)}</p><div class="row"><a class="btn" id="sh-w" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Kirim lewat WhatsApp</a>${navigator.share ? '<button type="button" class="btn ghost" id="sh-n">Aplikasi lain</button>' : ''}<button type="button" class="btn ghost" id="sh-c">Salin tautan</button></div>`, w => {
      const n = w.querySelector('#sh-n'); if (n) n.onclick = () => navigator.share({title:p.nama, text:msg, url}).catch(() => {});
      w.querySelector('#sh-c').onclick = async () => { try { await navigator.clipboard.writeText(url); MDP.toast('Tautan disalin.'); } catch (e) { const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); MDP.toast('Tautan disalin.'); } catch (x) { MDP.toast('Salin manual: ' + url, true); } ta.remove(); } };
    });
  };
  $('#shareBtn').onclick = () => { toggleMenu(false); MDP.share(); };
  const demoBtn = $('#demoBtn'); demoBtn.hidden = JM;
  const refreshDemoBtn = () => { demoBtn.textContent = MDP.demo !== false ? 'Mode: DEMO (ketuk untuk ganti ke Asli)' : 'Mode: ASLI (ketuk untuk ganti ke Demo)'; };
  refreshDemoBtn(); window.addEventListener('mdp-demo', refreshDemoBtn);
  demoBtn.onclick = () => {
    toggleMenu(false);
    if (MDP.demo === false) return MDP.ui.confirm('Kembali ke Mode Demo? Label DATA DEMO akan tampil lagi di semua halaman, termasuk untuk jamaah dan layar TV setelah data umum diterbitkan.', () => { MDP.storage.set('app_cfg', {demo:true}); MDP.toast('Mode Demo aktif.'); }, 'Ya, Mode Demo');
    MDP.ui.sheet('Pindah ke Mode Asli', `<p style="margin-bottom:12px">Label DATA DEMO akan hilang di semua halaman, termasuk untuk jamaah dan layar TV setelah data umum diterbitkan. Data yang sekarang ada di HP ini <b>akan dianggap data asli</b>.</p><div class="row"><button type="button" class="btn" id="md-keep">Mode Asli, data tetap</button><button type="button" class="btn danger" id="md-clear">Hapus semua data dulu, lalu Mode Asli</button></div><p class="note" style="margin-top:10px">Menghapus hanya berlaku di HP ini. Data di GitHub tidak ikut terhapus, dan saat mengirim pertama kali Anda akan diminta memilih menimpa atau mengambil.</p>`, w => {
      w.querySelector('#md-keep').onclick = () => { MDP.storage.set('app_cfg', {demo:false}); w.remove(); MDP.toast('Mode Asli aktif.'); };
      w.querySelector('#md-clear').onclick = () => { Object.keys(localStorage).filter(k => k.startsWith('mdp:' + MDP.masjidId + ':')).forEach(k => localStorage.removeItem(k)); if (MDP.sync) MDP.sync.resetState(); MDP.storage.set('app_cfg', {demo:false}); w.remove(); MDP.toast('Data dihapus. Mode Asli aktif.'); route(); };
    });
  };
  const mb = $('#modeBtn'); mb.textContent = JM ? 'Masuk sebagai pengurus' : 'Keluar dari mode pengurus';
  mb.onclick = () => { if (JM) { MDP.setMode('pengurus'); location.hash = '#/pengaturan'; location.reload(); } else MDP.ui.confirm('Keluar dari mode pengurus di HP ini? Data dan token tetap tersimpan, tetapi menu pengurus disembunyikan.', () => { MDP.setMode('jamaah'); location.hash = '#/beranda'; location.reload(); }, 'Ya, keluar'); };

  let clockTimer = null;
  function beranda(){
    const kas = MDP.storage.get('kas', []);
    const masuk = kas.filter(k => k.jenis === 'masuk').reduce((a,k) => a + Number(k.jumlah), 0);
    const keluar = kas.filter(k => k.jenis === 'keluar').reduce((a,k) => a + Number(k.jumlah), 0);
    const jamaah = MDP.storage.get('jamaah', []).length;
    const kegiatan = MDP.storage.get('kegiatan', []).length;
    const info = MDP.storage.get('pengumuman', []).length;
    const bc = Object.assign({salam:'Assalamualaikum', sambutan:''}, MDP.storage.get('beranda_cfg', {}));
    const esc = MDP.esc, hari = new Date(Date.now() - new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
    const pengs = MDP.storage.get('pengumuman', []).filter(x => !x.berakhir || x.berakhir >= hari).sort((a,b) => (a.tingkat === 'Penting' ? 0 : 1) - (b.tingkat === 'Penting' ? 0 : 1) || String(b.tanggal).localeCompare(String(a.tanggal))).slice(0,3);
    const kegs = MDP.storage.get('kegiatan', []).filter(x => x.tanggal >= hari).sort((a,b) => String(a.tanggal).localeCompare(String(b.tanggal))).slice(0,4), upd = MDP.storage.get('publik_meta', {}).diperbarui;
    const extra = JM ? `<div class="grid two"><div class="card"><h3>Pengumuman</h3>${pengs.length ? '<ul class="list">' + pengs.map(x => `<li><span><b>${esc(x.judul)}</b><br><small>${esc(x.isi || '')}</small></span></li>`).join('') + '</ul>' : '<div class="empty">Belum ada pengumuman.</div>'}</div><div class="card"><h3>Kegiatan mendatang</h3>${kegs.length ? '<ul class="list">' + kegs.map(x => `<li><span><b>${esc(x.judul)}</b><br><small>${esc(x.jenis)} · ${esc(x.tanggal)} ${esc(x.jam || '')}</small></span></li>`).join('') + '</ul>' : '<div class="empty">Belum ada kegiatan mendatang.</div>'}</div></div><p class="note" style="margin-top:12px">${upd ? 'Data umum diperbarui: ' + esc(new Date(upd).toLocaleString('id-ID')) : 'Data umum belum tersedia. Pengurus perlu menerbitkannya dari menu Pengaturan.'}</p>` : '';
    const stat = (ico, label, value, note) => `<div class="card stat"><div class="label"><span>${ico}</span>${label}</div><div class="value">${value}</div><div class="note">${note}</div></div>`;
    view.innerHTML = `
      <section class="hero">
        <div><h2>${esc(bc.salam)}</h2><p>${MDP.esc(MDP.getProfil().nama)}<br>${MDP.esc(MDP.getProfil().alamat)}<br>${MDP.mapLink()}</p>${bc.sambutan ? `<p style="margin-top:8px">${esc(bc.sambutan)}</p>` : ''}${JM ? '' : '<button type="button" class="btn sm ghost" id="editSalam" style="margin-top:10px">✏️ Ubah sambutan</button>'}</div>
        <div class="clock"><div class="time" id="clk">--:--:--</div><div class="date" id="dt"></div></div>
      </section>
      ${JM ? '' : `<div class="grid cards">
        ${stat('💰','Saldo kas<span class="demo-note"> (demo)</span>', rupiah(masuk-keluar), 'Dihitung otomatis dari kas')}
        ${stat('⬇️','Kas masuk<span class="demo-note"> (demo)</span>', rupiah(masuk), kas.filter(k => k.jenis === 'masuk').length + ' transaksi tercatat')}
        ${stat('⬆️','Kas keluar<span class="demo-note"> (demo)</span>', rupiah(keluar), kas.filter(k => k.jenis === 'keluar').length + ' transaksi tercatat')}
        ${stat('👥','Jamaah terdata', jamaah, 'Hanya terlihat pengelola')}
        ${stat('📅','Kegiatan', kegiatan, kegiatan ? 'Kegiatan tercatat' : 'Belum ada kegiatan')}
        ${stat('📢','Pengumuman', info, info ? 'Pengumuman tercatat' : 'Belum ada pengumuman')}
      </div>`}
      <div class="grid two">
        <div class="card"><h3>Jadwal salat</h3>
          ${MDP.jadwalCard()}</div>
        <div class="card"><h3>Akses cepat</h3>
          <div class="quick">${MENU.slice(1,9).map(r => `<a href="#/${r.id}"><span class="ico">${r.ico}</span>${r.label}</a>`).join('')}</div></div>
      </div>${extra}<div class="card" style="margin-top:14px"><h3>Bagikan aplikasi</h3><p class="note" style="margin-bottom:10px">Kirim tautan aplikasi ke keluarga dan jamaah.</p><button type="button" class="btn gold" id="shareBtn2">Bagikan aplikasi</button></div>`;
    $('#shareBtn2').onclick = () => MDP.share();
    const es = $('#editSalam'); if (es) es.onclick = () => MDP.ui.modal('Ubah sambutan', MDP.ui.form([{name:'salam', label:'Judul sambutan', max:60}, {name:'sambutan', label:'Kalimat sambutan (boleh kosong)', type:'textarea', max:300}], bc), d => { MDP.storage.set('beranda_cfg', {salam:d.salam.trim() || 'Assalamualaikum', sambutan:d.sambutan.trim()}); MDP.toast('Sambutan disimpan.'); route(); });
    const tick = () => {
      const d = new Date(), c = $('#clk'); if (!c) return;
      c.textContent = d.toLocaleTimeString('id-ID',{hour12:false}).replace(/\./g,':');
      let h = ''; try { h = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(d); } catch(e){}
      $('#dt').textContent = d.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}) + (h ? ' · ' + h + ' (perkiraan)' : '');
    };
    tick(); clockTimer = setInterval(tick, 1000);
  }

  function placeholder(r){
    view.innerHTML = `<div class="card"><h3>${r.ico} ${r.label}</h3>
      <p style="margin-bottom:12px">Menu ini sudah bisa dibuka, tetapi isinya belum dibangun.</p>
      <div class="empty">Fitur halaman ini dijadwalkan pada <strong>${r.tahap}</strong>. Tidak ada tombol palsu di sini; tombol akan muncul bersama fiturnya.</div>
      <p style="margin-top:14px"><a class="btn" href="#/beranda" style="display:inline-block;line-height:24px">Kembali ke beranda</a></p></div>`;
  }

  function route(){
    const id = (location.hash.replace('#/','') || 'beranda');
    const r = MENU.find(x => x.id === id) || MENU[0];
    if (r.id !== id && location.hash !== '#/' + r.id) { location.replace('#/' + r.id); return; }
    clearInterval(clockTimer);
    nav.querySelectorAll('a').forEach(a => { const on = a.dataset.id === r.id; a.classList.toggle('active', on); on ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'); });
    $('#pageTitle').textContent = r.label; document.title = r.label + ' · Masjid Digital Pringgoloyo';
    const pg = MDP.pages && MDP.pages[r.id]; r.id === 'beranda' ? beranda() : pg ? pg(view) : placeholder(r);
    MDP.renderTicker(); toggleMenu(false); window.scrollTo(0,0); view.focus({preventScroll:true});
  }
  window.addEventListener('hashchange', route); route();
  window.addEventListener('mdp-synced', () => { MDP.renderTicker(); if (!document.querySelector('.modal-wrap')) route(); });
})();
