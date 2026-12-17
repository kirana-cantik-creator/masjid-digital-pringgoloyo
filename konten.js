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
})();
