/* Batch 3: Berita, Masjid sekitar, dan Teks berjalan situs. */
(function(){
  const esc = MDP.esc, su = MDP.safeUrl, P = MDP.mode === 'pengurus';
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
  const link = (u, label) => su(u) ? `<a class="btn sm" href="${esc(su(u))}" target="_blank" rel="noopener noreferrer">${label}</a>` : '';
  const KAT = ['Masjid','Umat','Dunia','Lainnya'];

  MDP.pages.berita = view => {
    view.innerHTML = `${P ? '<div class="note-box">Tulis ringkasan dengan kata-kata sendiri dan beri tautan ke sumber aslinya. Jangan menyalin seluruh isi artikel, dan periksa kebenaran berita sebelum diterbitkan.</div>' : ''}<div class="card"><h3>Berita</h3><div id="tb"></div></div>`;
    MDP.ui.crud({el: view.querySelector('#tb'), key:'berita', noun:'berita', filter:{name:'kategori', label:'kategori', options:KAT}, sort:(a, b) => String(b.tanggal).localeCompare(String(a.tanggal)),
      fields:[{name:'judul', label:'Judul', required:true}, {name:'ringkasan', label:'Ringkasan (kata-kata sendiri)', type:'textarea'}, {name:'kategori', label:'Kategori', type:'select', options:KAT}, {name:'tanggal', label:'Tanggal', type:'date', required:true, def:today}, {name:'sumber', label:'Sumber (nama media atau lembaga)'}, {name:'tautan', label:'Tautan berita (https://...)', type:'url'}],
      card: it => `<span class="tag">${esc(it.kategori)}</span> <small>${esc(it.tanggal)}${it.sumber ? ' · ' + esc(it.sumber) : ''}</small><h4>${esc(it.judul)}</h4>${it.ringkasan ? `<p>${esc(it.ringkasan)}</p>` : ''}${link(it.tautan, 'Baca selengkapnya')}`});
  };

  MDP.pages.masjidlain = view => {
    view.innerHTML = `${P ? '<div class="note-box">Isi hanya setelah ada izin dari masjid yang bersangkutan, dan cukup kontak umum masjid. Pastikan tautan Google Maps menuju lokasi yang benar.</div>' : ''}<div class="card"><h3>Masjid sekitar</h3><div id="tb"></div></div>`;
    MDP.ui.crud({el: view.querySelector('#tb'), key:'masjid_lain', noun:'masjid', sort:(a, b) => String(a.nama).localeCompare(String(b.nama)),
      fields:[{name:'nama', label:'Nama masjid', required:true}, {name:'alamat', label:'Alamat', type:'textarea'}, {name:'keterangan', label:'Keterangan (jarak, kegiatan, dan lain-lain)'}, {name:'kontak', label:'Kontak umum masjid', type:'tel'}, {name:'peta', label:'Tautan Google Maps (https://...)', type:'url'}],
      card: it => `<h4>${esc(it.nama)}</h4>${it.alamat ? `<p>${esc(it.alamat)}</p>` : ''}${it.keterangan ? `<p><small>${esc(it.keterangan)}</small></p>` : ''}${it.kontak ? `<p><small>Kontak: ${esc(it.kontak)}</small></p>` : ''}${link(it.peta, '📍 Buka di Google Maps')}`});
  };

  MDP.pages.teks = view => {
    const c = Object.assign({aktif:true, kecepatan:'Sedang'}, MDP.storage.get('ticker_cfg', {}));
    view.innerHTML = `<div class="card"><h3>Teks berjalan di atas situs</h3><p class="note" style="margin-bottom:10px">Tampil di bagian atas semua halaman untuk info penting. Bisa diisi beberapa baris, dan tiap baris bisa diberi tanggal berakhir.</p><label class="chk"><input type="checkbox" id="tka"> Tampilkan teks berjalan</label><label class="fld"><span>Kecepatan</span><select id="tkk"><option>Lambat</option><option>Sedang</option><option>Cepat</option></select></label></div><div class="card" style="margin-top:14px"><h3>Daftar teks</h3><div id="tb"></div></div>`;
    const a = view.querySelector('#tka'), k = view.querySelector('#tkk'); a.checked = c.aktif; k.value = c.kecepatan;
    const save = () => { MDP.storage.set('ticker_cfg', {aktif:a.checked, kecepatan:k.value}); MDP.renderTicker(); MDP.toast('Pengaturan teks berjalan disimpan.'); };
    a.onchange = save; k.onchange = save;
    MDP.ui.crud({el: view.querySelector('#tb'), key:'ticker', noun:'teks',
      fields:[{name:'teks', label:'Teks (singkat dan jelas)', required:true}, {name:'berakhir', label:'Tampil sampai (boleh kosong)', type:'date'}],
      onChange: () => MDP.renderTicker()});
  };

  /* ---- Video YouTube (diputar hanya setelah diketuk, lewat youtube-nocookie) */
  function ytId(u){
    let m = ''; try {
      const x = new URL(String(u || '').trim()), h = x.hostname.replace(/^(www|m)\./, '');
      if (h === 'youtu.be') m = x.pathname.slice(1).split('/')[0];
      else if (h === 'youtube.com' || h === 'youtube-nocookie.com') { if (x.pathname === '/watch') m = x.searchParams.get('v'); else { const p = x.pathname.split('/').filter(Boolean); if (['embed', 'shorts', 'live', 'v'].includes(p[0])) m = p[1]; } }
    } catch (e) {}
    return /^[\w-]{11}$/.test(m || '') ? m : '';
  }
  MDP.pages.video = view => {
    const VK = ['Kajian', 'Profil masjid', 'Panduan ibadah', 'Lainnya'];
    view.innerHTML = `${P ? '<div class="note-box">Tempel tautan video YouTube (youtu.be, youtube.com/watch, atau shorts). Video baru dimuat setelah jamaah mengetuk Putar, sehingga halaman tetap ringan.</div>' : ''}<div class="card"><h3>Video</h3><div id="tb"></div></div>`;
    MDP.ui.crud({el: view.querySelector('#tb'), key:'video', noun:'video', filter:{name:'kategori', label:'kategori', options:VK}, sort:(a, b) => String(b.id).localeCompare(String(a.id)),
      validate: d => ytId(d.tautan) ? '' : 'Tautan YouTube tidak valid. Contoh: https://youtu.be/xxxxxxxxxxx',
      fields:[{name:'judul', label:'Judul video', required:true, max:120}, {name:'tautan', label:'Tautan YouTube (https://...)', type:'url', required:true}, {name:'keterangan', label:'Keterangan singkat', type:'textarea', max:300}, {name:'kategori', label:'Kategori', type:'select', options:VK}],
      card: it => { const id = ytId(it.tautan); return `<span class="tag">${esc(it.kategori || 'Lainnya')}</span><h4>${esc(it.judul)}</h4>${it.keterangan ? `<p>${esc(it.keterangan)}</p>` : ''}${id ? `<div data-id="${id}"><button type="button" class="btn" data-play>▶ Putar video</button> <a class="btn sm ghost" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer">Buka di YouTube</a></div>` : '<p><small>Tautan video tidak valid.</small></p>'}`; }});
    view.addEventListener('click', e => {
      const b = e.target.closest('[data-play]'); if (!b) return; const box = b.parentElement, id = box.dataset.id; if (!/^[\w-]{11}$/.test(id)) return;
      box.innerHTML = `<iframe class="vframe" src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="Video" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    });
  };

  /* ---- Fasilitas masjid */
  MDP.pages.fasilitas = view => {
    const ST = ['Tersedia', 'Dalam perbaikan', 'Tidak tersedia'];
    view.innerHTML = `${P ? '<div class="note-box">Contoh fasilitas: tempat wudu, toilet, area parkir, perpustakaan, TPQ, ruang rapat, akses kursi roda, ambulans, ruang ibu dan anak.</div>' : ''}<div class="card"><h3>Fasilitas masjid</h3><div id="tb"></div></div>`;
    MDP.ui.crud({el: view.querySelector('#tb'), key:'fasilitas', noun:'fasilitas', filter:{name:'status', label:'status', options:ST},
      fields:[{name:'nama', label:'Nama fasilitas', required:true, max:80}, {name:'ikon', label:'Ikon (satu emoji, boleh kosong)', max:4}, {name:'keterangan', label:'Keterangan (lokasi, jam, aturan)', type:'textarea', max:300}, {name:'status', label:'Status', type:'select', options:ST}],
      card: it => `<h4>${esc(it.ikon || '🕌')} ${esc(it.nama)}</h4><span class="tag" style="${it.status === 'Tersedia' || !it.status ? '' : 'background:#F6EBC4'}">${esc(it.status || 'Tersedia')}</span>${it.keterangan ? `<p style="margin-top:8px">${esc(it.keterangan)}</p>` : ''}`});
  };

  /* ---- Blog masjid (teks biasa dan tautan, tanpa HTML) */
  function parseLinks(t){
    return String(t || '').split('\n').map(l => l.trim()).filter(Boolean).slice(0, 8).map(l => { const i = l.indexOf('|'), url = su(i > 0 ? l.slice(i + 1) : l); return url ? {lab: i > 0 ? l.slice(0, i).trim() : url, url} : null; }).filter(Boolean);
  }
  MDP.pages.blog = view => {
    view.innerHTML = `${P ? '<div class="note-box">Tulis dengan teks biasa. Tautan tambahan: satu per baris, format <b>Judul | https://...</b> atau cukup <b>https://...</b>. Periksa kebenaran isi sebelum diterbitkan.</div>' : ''}<div class="card"><h3>Blog masjid</h3><div id="tb"></div></div>`;
    MDP.ui.crud({el: view.querySelector('#tb'), key:'blog', noun:'tulisan', sort:(a, b) => String(b.tanggal).localeCompare(String(a.tanggal)),
      fields:[{name:'judul', label:'Judul', required:true, max:120}, {name:'isi', label:'Isi tulisan', type:'textarea', required:true, max:5000}, {name:'tanggal', label:'Tanggal', type:'date', required:true, def:today}, {name:'penulis', label:'Penulis', max:80}, {name:'tautan', label:'Tautan tambahan (satu per baris: Judul | https://...)', type:'textarea', max:600}],
      card: it => { const ls = parseLinks(it.tautan), ex = String(it.isi || '').replace(/\s+/g, ' ').slice(0, 140); return `<small>${esc(it.tanggal)}${it.penulis ? ' · ' + esc(it.penulis) : ''}</small><h4>${esc(it.judul)}</h4><p>${esc(ex)}${String(it.isi || '').length > 140 ? '…' : ''}</p><details><summary>Baca selengkapnya</summary><div class="blogtxt">${esc(it.isi)}</div>${ls.length ? `<div class="links">${ls.map(l => `<a class="btn sm" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">🔗 ${esc(l.lab)}</a>`).join('')}</div>` : ''}</details>`; }});
  };
})();
