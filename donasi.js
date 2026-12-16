/* Tahap 6: infak/donasi, QRIS (tampilan contoh), zakat, kurban. Semua DATA DEMO, tidak ada pembayaran nyata. */
(function(){
  const esc = MDP.esc, rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
  const stat = (l, v, n) => `<div class="card stat"><div class="label">${l}</div><div class="value">${v}</div><div class="note">${n || '<span class="demo-note">DATA DEMO</span>'}</div></div>`;
  const short = n => n >= 1e6 ? (n/1e6).toFixed(1).replace('.',',') + ' jt' : n >= 1e3 ? Math.round(n/1e3) + ' rb' : String(n);
  const sum = (a, f) => a.reduce((s,x) => s + Number(x[f] || 0), 0);
  const card = (t, id, extra) => `<div class="card" style="margin-top:14px"><h3>${t} <span class="demo-badge">DEMO</span></h3>${extra || ''}<div id="${id}"></div></div>`;
  const tagFmt = good => v => `<span class="tag" style="${v === good ? '' : 'background:#F6EBC4'}">${esc(v)}</span>`;

  MDP.pages.donasi = view => {
    const J = ['Infak','Sedekah','Donasi pembangunan'];
    view.innerHTML = `<div class="note-box demo-note"><b>DATA DEMO.</b> Pencatatan ini hanya contoh.</div><div class="note-box">Catatan donasi belum terhubung ke bank dan belum otomatis masuk ke kas. Pindahkan ke menu Keuangan secara manual bila perlu.</div><div class="grid cards" id="st"></div><div class="card" style="margin-top:14px"><h3>Total per jenis</h3><div id="ch"></div></div>${card('Catatan infak dan donasi', 'tb')}`;
    MDP.ui.crud({el: view.querySelector('#tb'), key:'donasi', noun:'donasi', filter:{name:'jenis',label:'jenis',options:J}, sort:(a,b) => String(b.tanggal).localeCompare(String(a.tanggal)),
      fields:[{name:'tanggal',label:'Tanggal',type:'date',required:true,def:today},{name:'jenis',label:'Jenis',type:'select',options:J},{name:'donatur',label:'Nama donatur (boleh Hamba Allah)'},{name:'jumlah',label:'Jumlah (Rp)',type:'number',required:true,fmt:rp},{name:'metode',label:'Cara',type:'select',options:['Tunai','Transfer','Kotak infak']},{name:'catatan',label:'Catatan'}],
      onChange: all => {
        view.querySelector('#st').innerHTML = stat('Total donasi', rp(sum(all,'jumlah'))) + stat('Jumlah catatan', all.length);
        MDP.chart.bars(view.querySelector('#ch'), J.map((j,i) => { const v = sum(all.filter(x => x.jenis === j), 'jumlah'); return {label: j === 'Donasi pembangunan' ? 'Bangun' : j, value: v, text: short(v), color:['#047857','#C9A227','#065F46'][i]}; }));
      }});
  };

  /* QRIS: hanya tampilan. Pola di bawah acak dan tidak dapat dipindai. */
  function sampleQr(){
    let s = 7, r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, c = '';
    const fin = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#0F2A22"/><rect x="${x+1}" y="${y+1}" width="5" height="5" fill="#fff"/><rect x="${x+2}" y="${y+2}" width="3" height="3" fill="#0F2A22"/>`;
    for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) { if ((x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16)) continue; if (r() > .52) c += `<rect x="${x}" y="${y}" width="1" height="1" fill="#0F2A22"/>`; }
    return `<svg viewBox="-1 -1 27 27" width="220" height="220" role="img" aria-label="Contoh tampilan QRIS, bukan QRIS sungguhan" style="background:#fff;border:1px solid #DCE7E1;border-radius:12px">${c}${fin(0,0)}${fin(18,0)}${fin(0,18)}<text x="12.5" y="14.5" text-anchor="middle" font-size="5" font-weight="700" fill="#B42318" opacity=".85" transform="rotate(-25 12.5 12.5)">CONTOH</text></svg>`;
  }
  MDP.pages.qris = view => {
    function draw(){
      const img = MDP.storage.get('qris_img', null);
      view.innerHTML = `<div class="note-box"><b>TAMPILAN CONTOH.</b> Halaman ini tidak memproses pembayaran dan tidak terhubung ke bank atau penyedia QRIS. Pembayaran sungguhan membutuhkan QRIS resmi dari bank atau penyedia jasa pembayaran, dan akan dirancang di Tahap 9.</div>
        <div class="grid two"><div class="card" style="text-align:center"><h3>${esc(MDP.getProfil().nama)}</h3><div style="margin:10px 0">${img ? `<img src="${img}" alt="Gambar QRIS yang diunggah pengurus" style="max-width:260px;width:100%;border-radius:12px;border:1px solid #DCE7E1">` : sampleQr()}</div><p class="note">${img ? 'Gambar yang diunggah pengurus. Hanya tampilan, bukan integrasi pembayaran.' : 'Contoh tampilan. Tidak bisa dipindai.'}</p></div>
        <div class="card"><h3>Gambar QRIS masjid</h3><p style="margin-bottom:12px">Pengurus dapat mengunggah gambar QRIS resmi masjid agar tampil di sini. Gambar hanya disimpan di peramban ini (maksimal 600 KB).</p><label class="fld"><span>Pilih gambar (PNG atau JPG)</span><input type="file" id="fi" accept="image/png,image/jpeg"></label>${img ? '<button class="btn danger" id="rm">Hapus gambar</button>' : ''}</div></div>`;
      view.querySelector('#fi').onchange = e => {
        const f = e.target.files[0]; if (!f) return;
        if (f.size > 600*1024) return MDP.toast('Gambar terlalu besar (maksimal 600 KB).', true);
        const rd = new FileReader(); rd.onload = () => { MDP.storage.set('qris_img', rd.result) ? (MDP.toast('Gambar QRIS disimpan.'), draw()) : MDP.toast('Gagal menyimpan gambar.', true); }; rd.readAsDataURL(f);
      };
      const rm = view.querySelector('#rm'); if (rm) rm.onclick = () => { MDP.storage.remove('qris_img'); MDP.toast('Gambar dihapus.'); draw(); };
    }
    draw();
  };

  MDP.pages.zakat = view => {
    const ZJ = ['Zakat fitrah','Zakat mal','Zakat profesi'], AS = ['Fakir','Miskin','Amil','Muallaf','Riqab','Gharimin','Fisabilillah','Ibnu sabil'];
    view.innerHTML = `<div class="note-box demo-note"><b>DATA DEMO.</b></div><div class="note-box">Besaran zakat dan nisab tidak diisi otomatis karena berubah tiap tahun. Ikuti ketetapan Baznas atau Kemenag setempat.</div><div class="grid cards" id="st"></div>${card('Muzaki (pemberi zakat)', 'mz')}${card('Mustahik (penerima zakat)', 'ms', '<p class="note" style="margin-bottom:8px">Isi wilayah secukupnya (RT atau dusun). Jangan menulis alamat lengkap atau nomor identitas.</p>')}`;
    let mz = [], ms = [];
    const upd = () => view.querySelector('#st').innerHTML = stat('Zakat uang diterima', rp(sum(mz.filter(x => x.bentuk === 'Uang'), 'jumlah'))) + stat('Beras diterima', sum(mz.filter(x => x.bentuk === 'Beras'), 'jumlah') + ' kg') + stat('Jumlah muzaki', mz.length) + stat('Jumlah mustahik', ms.length) + stat('Sudah disalurkan', ms.filter(x => x.status === 'Sudah disalurkan').length + ' dari ' + ms.length);
    MDP.ui.crud({el: view.querySelector('#mz'), key:'muzaki', noun:'muzaki', filter:{name:'jenis',label:'jenis',options:ZJ}, sort:(a,b) => String(b.tanggal).localeCompare(String(a.tanggal)),
      fields:[{name:'tanggal',label:'Tanggal',type:'date',required:true,def:today},{name:'nama',label:'Nama muzaki',required:true},{name:'jenis',label:'Jenis zakat',type:'select',options:ZJ},{name:'bentuk',label:'Bentuk',type:'select',options:['Uang','Beras']},{name:'jumlah',label:'Jumlah (Rp atau kg)',type:'number',required:true,fmt:(v,it) => it.bentuk === 'Beras' ? esc(v) + ' kg' : rp(v)}],
      onChange: a => { mz = a; upd(); }});
    MDP.ui.crud({el: view.querySelector('#ms'), key:'mustahik', noun:'mustahik', filter:{name:'asnaf',label:'golongan',options:AS},
      fields:[{name:'nama',label:'Nama',required:true},{name:'asnaf',label:'Golongan (asnaf)',type:'select',options:AS},{name:'wilayah',label:'Wilayah (RT atau dusun)'},{name:'status',label:'Penyaluran',type:'select',options:['Belum disalurkan','Sudah disalurkan'],fmt:tagFmt('Sudah disalurkan')},{name:'bagian',label:'Bagian yang diterima (Rp atau kg)'}],
      onChange: a => { ms = a; upd(); }});
  };

  MDP.pages.kurban = view => {
    const HW = ['Sapi','Kambing','Domba'], KL = ['Pekurban','Warga sekitar','Fakir miskin','Panitia'];
    view.innerHTML = `<div class="note-box demo-note"><b>DATA DEMO.</b> Isian di bawah untuk uji coba.</div><div class="note-box">Satu sapi dapat dipakai bersama sampai tujuh orang.</div><div class="grid cards" id="st"></div>${card('Pendataan hewan kurban', 'hw')}${card('Pekurban', 'pk')}${card('Pembagian daging', 'dg')}`;
    let hw = [], pk = [], dg = [];
    const upd = () => view.querySelector('#st').innerHTML = stat('Hewan terdata', hw.length) + stat('Sudah disembelih', hw.filter(x => x.status === 'Sudah disembelih').length) + stat('Pekurban', pk.length) + stat('Daging dibagikan', sum(dg.filter(x => x.status === 'Sudah diterima'), 'berat') + ' kg', 'dari total rencana ' + sum(dg, 'berat') + ' kg');
    MDP.ui.crud({el: view.querySelector('#hw'), key:'kurban_hewan', noun:'hewan', filter:{name:'jenis',label:'jenis',options:HW},
      fields:[{name:'kode',label:'Kode atau nomor hewan',required:true},{name:'jenis',label:'Jenis',type:'select',options:HW},{name:'berat',label:'Perkiraan berat (kg)',type:'number'},{name:'status',label:'Status',type:'select',options:['Terdaftar','Sudah disembelih'],fmt:tagFmt('Sudah disembelih')}], onChange: a => { hw = a; upd(); }});
    MDP.ui.crud({el: view.querySelector('#pk'), key:'kurban_pekurban', noun:'pekurban',
      fields:[{name:'nama',label:'Nama pekurban',required:true},{name:'kode',label:'Kode hewan'},{name:'bagian',label:'Jumlah bagian',type:'number'},{name:'bayar',label:'Pembayaran',type:'select',options:['Belum lunas','Lunas'],fmt:tagFmt('Lunas')}], onChange: a => { pk = a; upd(); }});
    MDP.ui.crud({el: view.querySelector('#dg'), key:'kurban_daging', noun:'penerima daging', filter:{name:'kelompok',label:'kelompok',options:KL},
      fields:[{name:'penerima',label:'Penerima',required:true},{name:'kelompok',label:'Kelompok',type:'select',options:KL},{name:'berat',label:'Berat (kg)',type:'number',required:true},{name:'status',label:'Status',type:'select',options:['Belum diterima','Sudah diterima'],fmt:tagFmt('Sudah diterima')}], onChange: a => { dg = a; upd(); }});
  };
})();
