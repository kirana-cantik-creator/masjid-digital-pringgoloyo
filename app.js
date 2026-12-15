(function(){
  const ROUTES = [
    {id:'beranda',label:'Beranda',ico:'🏠'},
    {id:'profil',label:'Profil masjid',ico:'🕌',tahap:'Tahap 2'},
    {id:'jadwal',label:'Jadwal salat',ico:'🕰️',tahap:'Tahap 5'},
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

  nav.innerHTML = ROUTES.map(r => `<a href="#/${r.id}" data-id="${r.id}"><span class="ico">${r.ico}</span>${r.label}</a>`).join('');

  function toggleMenu(open){
    sidebar.classList.toggle('open', open); scrim.classList.toggle('show', open);
  }
  $('#menuBtn').onclick = () => toggleMenu(!sidebar.classList.contains('open'));
  scrim.onclick = () => toggleMenu(false);

  let clockTimer = null;
  function beranda(){
    const kas = MDP.storage.get('kas', []);
    const masuk = kas.filter(k => k.jenis === 'masuk').reduce((a,k) => a + Number(k.jumlah), 0);
    const keluar = kas.filter(k => k.jenis === 'keluar').reduce((a,k) => a + Number(k.jumlah), 0);
    const jamaah = MDP.storage.get('jamaah', []).length;
    const kegiatan = MDP.storage.get('kegiatan', []).length;
    const info = MDP.storage.get('pengumuman', []).length;
    const stat = (ico, label, value, note) => `<div class="card stat"><div class="label"><span>${ico}</span>${label}</div><div class="value">${value}</div><div class="note">${note}</div></div>`;
    view.innerHTML = `
      <section class="hero">
        <div><h2>Assalamualaikum</h2><p>${MDP.esc(MDP.getProfil().nama)}<br>${MDP.esc(MDP.getProfil().alamat)}<br>${MDP.mapLink()}</p></div>
        <div class="clock"><div class="time" id="clk">--:--:--</div><div class="date" id="dt"></div></div>
      </section>
      <div class="grid cards">
        ${stat('💰','Saldo kas (demo)', rupiah(masuk-keluar), 'Dihitung otomatis dari kas')}
        ${stat('⬇️','Kas masuk (demo)', rupiah(masuk), kas.filter(k => k.jenis === 'masuk').length + ' transaksi tercatat')}
        ${stat('⬆️','Kas keluar (demo)', rupiah(keluar), kas.filter(k => k.jenis === 'keluar').length + ' transaksi tercatat')}
        ${stat('👥','Jamaah terdata', jamaah, 'Hanya terlihat pengelola')}
        ${stat('📅','Kegiatan', kegiatan, kegiatan ? 'Kegiatan tercatat' : 'Belum ada kegiatan')}
        ${stat('📢','Pengumuman', info, info ? 'Pengumuman tercatat' : 'Belum ada pengumuman')}
      </div>
      <div class="grid two">
        <div class="card"><h3>Jadwal salat</h3>
          ${MDP.jadwalCard()}</div>
        <div class="card"><h3>Akses cepat</h3>
          <div class="quick">${ROUTES.slice(1,9).map(r => `<a href="#/${r.id}"><span class="ico">${r.ico}</span>${r.label}</a>`).join('')}</div></div>
      </div>`;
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
    const r = ROUTES.find(x => x.id === id) || ROUTES[0];
    clearInterval(clockTimer);
    nav.querySelectorAll('a').forEach(a => { const on = a.dataset.id === r.id; a.classList.toggle('active', on); on ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'); });
    $('#pageTitle').textContent = r.label; document.title = r.label + ' · Masjid Digital Pringgoloyo';
    const pg = MDP.pages && MDP.pages[r.id]; r.id === 'beranda' ? beranda() : pg ? pg(view) : placeholder(r);
    toggleMenu(false); window.scrollTo(0,0); view.focus({preventScroll:true});
  }
  window.addEventListener('hashchange', route); route();
  window.addEventListener('mdp-synced', () => { if (!document.querySelector('.modal-wrap')) route(); });
})();
