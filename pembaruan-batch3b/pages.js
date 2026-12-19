/* Halaman Tahap 2: profil, inventaris, Al-Qur'an dan doa, pengaturan. */
MDP.pages = {
  profil(view){
    const F = [{name:'nama',label:'Nama masjid',required:true},{name:'alamat',label:'Alamat masjid',type:'textarea'},{name:'tahun',label:'Tahun berdiri',type:'number'},{name:'peta',label:'Tautan Google Maps',type:'url'},{name:'telepon',label:'Kontak umum masjid',type:'tel'},{name:'sejarah',label:'Sejarah singkat',type:'textarea'}];
    const d = MDP.getProfil();
    view.innerHTML = `<div class="card"><h3>Profil masjid</h3><div class="note-box">Isi dengan data asli masjid. Jangan mengisi nomor HP pribadi pengurus; gunakan kontak umum masjid.</div><form id="pf">${MDP.ui.form(F, d)}<button class="btn">Simpan profil</button></form><p style="margin-top:12px">${MDP.mapLink()}</p></div>`;
    view.querySelector('#pf').onsubmit = e => { e.preventDefault(); MDP.storage.set('profil', Object.fromEntries(new FormData(e.target))) ? MDP.toast('Profil disimpan.') : MDP.toast('Gagal menyimpan. Penyimpanan peramban tidak tersedia.', true); };
  },
  inventaris(view){
    const K = ['Baik','Perlu perbaikan','Rusak'];
    view.innerHTML = `<div class="grid two"><div class="card"><h3>Kondisi barang</h3><div id="ch"></div></div><div class="card"><h3>Ringkasan</h3><div id="sm"></div></div></div><div class="card" style="margin-top:14px"><h3>Daftar inventaris <span class="demo-badge">DEMO</span></h3><div id="tb"></div></div>`;
    MDP.ui.crud({el: view.querySelector('#tb'), key:'inventaris', noun:'barang', filter:{name:'kondisi',label:'kondisi',options:K},
      fields:[{name:'nama',label:'Nama barang',required:true},{name:'kategori',label:'Kategori',type:'select',options:['Perlengkapan salat','Elektronik','Furnitur','Kebersihan','Lainnya']},{name:'jumlah',label:'Jumlah',type:'number',required:true},{name:'kondisi',label:'Kondisi',type:'select',options:K},{name:'lokasi',label:'Lokasi simpan'}],
      onChange: all => {
        MDP.chart.bars(view.querySelector('#ch'), K.map((k,i) => ({label:k, value: all.filter(x => x.kondisi === k).reduce((a,x) => a + Number(x.jumlah||0), 0), color:['#047857','#C9A227','#B42318'][i]})));
        view.querySelector('#sm').innerHTML = `<p>${all.length} jenis barang tercatat.</p>`;
      }});
  },
  quran(view){
    const S = "Al-Fatihah,Al-Baqarah,Ali Imran,An-Nisa,Al-Ma'idah,Al-An'am,Al-A'raf,Al-Anfal,At-Taubah,Yunus,Hud,Yusuf,Ar-Ra'd,Ibrahim,Al-Hijr,An-Nahl,Al-Isra,Al-Kahf,Maryam,Taha,Al-Anbiya,Al-Hajj,Al-Mu'minun,An-Nur,Al-Furqan,Asy-Syu'ara,An-Naml,Al-Qasas,Al-Ankabut,Ar-Rum,Luqman,As-Sajdah,Al-Ahzab,Saba,Fatir,Yasin,As-Saffat,Sad,Az-Zumar,Gafir,Fussilat,Asy-Syura,Az-Zukhruf,Ad-Dukhan,Al-Jasiyah,Al-Ahqaf,Muhammad,Al-Fath,Al-Hujurat,Qaf,Az-Zariyat,At-Tur,An-Najm,Al-Qamar,Ar-Rahman,Al-Waqi'ah,Al-Hadid,Al-Mujadalah,Al-Hasyr,Al-Mumtahanah,As-Saff,Al-Jumu'ah,Al-Munafiqun,At-Tagabun,At-Talaq,At-Tahrim,Al-Mulk,Al-Qalam,Al-Haqqah,Al-Ma'arij,Nuh,Al-Jinn,Al-Muzzammil,Al-Muddassir,Al-Qiyamah,Al-Insan,Al-Mursalat,An-Naba,An-Nazi'at,Abasa,At-Takwir,Al-Infitar,Al-Mutaffifin,Al-Insyiqaq,Al-Buruj,At-Tariq,Al-A'la,Al-Gasyiyah,Al-Fajr,Al-Balad,Asy-Syams,Al-Lail,Ad-Duha,Asy-Syarh,At-Tin,Al-Alaq,Al-Qadr,Al-Bayyinah,Az-Zalzalah,Al-Adiyat,Al-Qari'ah,At-Takasur,Al-Asr,Al-Humazah,Al-Fil,Quraisy,Al-Ma'un,Al-Kausar,Al-Kafirun,An-Nasr,Al-Masad,Al-Ikhlas,Al-Falaq,An-Nas".split(',');
    view.innerHTML = `<div class="card"><h3>Daftar surah</h3><div class="note-box">Teks Al-Qur'an tidak ditulis ulang di sini agar tidak ada kesalahan. Untuk membaca, gunakan <a href="https://quran.kemenag.go.id" target="_blank" rel="noopener"><u>Qur'an Kemenag</u></a>.</div><input type="search" class="search" id="sq" placeholder="Cari surah..." aria-label="Cari surah"><div class="surah" id="sl"></div></div><div class="card" style="margin-top:14px"><h3>Kumpulan doa <span class="demo-badge">DEMO</span></h3><div class="note-box">Doa diisi sendiri oleh pengurus. Periksa teks Arab dan sumbernya sebelum dipublikasikan.</div><div id="dd"></div></div>`;
    const sl = view.querySelector('#sl'), draw = q => sl.innerHTML = S.map((n,i) => [i+1,n]).filter(x => !q || x[1].toLowerCase().includes(q) || String(x[0]) === q).map(x => `<span class="tag">${x[0]}. ${MDP.esc(x[1])}</span>`).join(' ') || '<div class="empty">Surah tidak ditemukan.</div>';
    draw(''); view.querySelector('#sq').oninput = e => draw(e.target.value.trim().toLowerCase());
    MDP.ui.crud({el: view.querySelector('#dd'), key:'doa', noun:'doa', fields:[{name:'judul',label:'Judul doa',required:true},{name:'arab',label:'Teks Arab',type:'textarea',dir:'rtl'},{name:'arti',label:'Arti',type:'textarea'},{name:'sumber',label:'Sumber'}]});
  },
  pengaturan(view){
    view.innerHTML = `<div class="card"><h3>Data di HP ini</h3><p style="margin-bottom:12px">Data disimpan di peramban ini (LocalStorage). Agar ada salinan di GitHub dan bisa dipakai di HP lain, atur kartu Simpan ke GitHub di bawah. <span class="demo-note">Prototipe ini belum untuk data asli.</span></p><div class="row"><button class="btn" id="ex">Ekspor cadangan (JSON)</button><button class="btn danger" id="rs">Hapus semua data di HP ini</button></div></div><div class="card" style="margin-top:14px"><h3>Pulihkan dari cadangan</h3><p class="note" style="margin-bottom:10px">Memulihkan jenis data yang ada di file, dan mengganti data jenis itu di HP ini. Token GitHub tidak termasuk. Jika sinkron GitHub aktif, setiap penyimpanan ke repository data juga tercatat di riwayat commit sebagai cadangan otomatis.</p><label class="fld"><span>Pilih file cadangan (.json, maksimal 3 MB)</span><input type="file" id="im" accept="application/json,.json"></label></div><div class="card" style="margin-top:14px"><h3>Label DATA DEMO</h3><p class="note" style="margin-bottom:10px">Label ini menandai data contoh. Matikan hanya setelah data yang dimasukkan sudah data asli. Pengaturan ini berlaku juga untuk jamaah dan layar TV setelah data umum diterbitkan.</p><label class="chk"><input type="checkbox" id="dm"> Tampilkan label DATA DEMO</label></div>`;
    const keys = () => Object.keys(localStorage).filter(k => k.startsWith('mdp:' + MDP.masjidId + ':'));
    view.querySelector('#ex').onclick = () => {
      const out = {}; keys().forEach(k => out[k.split(':').slice(2).join(':')] = JSON.parse(localStorage.getItem(k)));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], {type:'application/json'}));
      a.download = 'cadangan-masjid-' + new Date().toISOString().slice(0,10) + '.json'; a.click(); MDP.toast('Data diekspor.');
    };
    const LIST = ['kas','kategori_kas','jamaah','pengurus','kegiatan','petugas','pengumuman','doa','inventaris','donasi','muzaki','mustahik','kurban_hewan','kurban_pekurban','kurban_daging','ticker','berita','masjid_lain','video','fasilitas','blog'], OBJ = ['profil','jadwal_cfg','tv_cfg','app_cfg','ticker_cfg','beranda_cfg'];
    view.querySelector('#im').onchange = e => {
      const f = e.target.files[0]; if (!f) return; const reset = () => { e.target.value = ''; };
      if (f.size > 3*1024*1024) { reset(); return MDP.toast('File terlalu besar (maksimal 3 MB).', true); }
      const rd = new FileReader(); rd.onload = () => {
        let o; try { o = JSON.parse(rd.result); } catch (x) { reset(); return MDP.toast('File bukan JSON yang valid.', true); }
        if (o && o.data && typeof o.data === 'object' && !Array.isArray(o.data)) o = o.data;
        if (!o || typeof o !== 'object' || Array.isArray(o)) { reset(); return MDP.toast('Format file tidak dikenali.', true); }
        const ok = Object.keys(o).filter(k => (LIST.includes(k) && Array.isArray(o[k])) || (OBJ.includes(k) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])));
        if (!ok.length) { reset(); return MDP.toast('Tidak ada data yang dikenali di file ini.', true); }
        MDP.ui.confirm('Pulihkan ' + ok.length + ' jenis data dari file? Data jenis yang sama di HP ini akan diganti.', () => { ok.forEach(k => MDP.storage.set(k, o[k])); MDP.applyDemo(); reset(); MDP.toast(ok.length + ' jenis data dipulihkan.'); }, 'Ya, pulihkan');
      };
      rd.readAsText(f);
    };
    const dm = view.querySelector('#dm'); dm.checked = MDP.demo !== false;
    dm.onchange = e => { if (e.target.checked) { MDP.storage.set('app_cfg', {demo:true}); return MDP.toast('Label DATA DEMO ditampilkan.'); } e.target.checked = true; MDP.ui.confirm('Matikan label DATA DEMO di semua halaman, termasuk untuk jamaah dan layar TV? Lakukan hanya jika data yang dimasukkan sudah data asli.', () => { MDP.storage.set('app_cfg', {demo:false}); e.target.checked = false; MDP.toast('Label DATA DEMO dimatikan.'); }, 'Ya, matikan'); };
    view.querySelector('#rs').onclick = () => MDP.ui.confirm('Hapus seluruh data di HP ini?' + (MDP.sync && MDP.sync.ready() ? ' Data di GitHub tidak ikut terhapus.' : ''), () => { keys().forEach(k => localStorage.removeItem(k)); if (MDP.sync) MDP.sync.resetState(); MDP.applyDemo(); MDP.toast('Semua data di HP ini dihapus.'); }, 'Ya, hapus semua');
  }
};
MDP.pages.tv = view => {
  view.innerHTML = `<div class="card"><h3>Layar TV masjid</h3><p style="margin-bottom:12px">Tampilan khusus layar besar: jam digital, jadwal salat, hitung mundur azan dan iqamah, pengumuman berjalan, dan jadwal kajian. Datanya diambil dari data umum yang diterbitkan pengurus (jadwal salat, kegiatan, dan pengumuman). Tidak perlu token di TV.</p><div class="note-box">Buka di peramban TV atau komputer yang tersambung ke TV. Tekan tombol Layar penuh atau tombol F. <span class="demo-note">Jadwal dan data masih DEMO.</span></div><div class="row"><a class="btn" href="tv-masjid.html" target="_blank" rel="noopener" style="display:inline-block;line-height:24px">Buka layar TV</a><a class="btn ghost" href="#/jadwal" style="display:inline-block;line-height:24px">Atur jadwal salat</a></div></div>`;
};
