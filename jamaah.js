/* Tahap 4: data jamaah dan pengurus. Data pribadi disamarkan di tabel dan tidak ada di tampilan publik. */
(function(){
  const esc = MDP.esc; let show = false;
  const maskHp = v => { v = String(v || ''); return show || v.length < 7 ? esc(v) : esc(v.slice(0,4)) + '****' + esc(v.slice(-2)); };
  const maskAl = v => show ? esc(v) : (v ? '•••••' : '');
  const toggle = (btn, refresh) => { btn.onclick = () => { show = !show; btn.textContent = show ? 'Sembunyikan nomor HP dan alamat' : 'Tampilkan nomor HP dan alamat'; refresh(); }; };
  const stat = (l, v) => `<div class="card stat"><div class="label">${l}</div><div class="value">${v}</div></div>`;
  const STATUS = ['Aktif','Tidak aktif','Pindah'];

  MDP.pages.jamaah = view => {
    show = false;
    view.innerHTML = `<div class="note-box"><b>Data pribadi.</b> Halaman ini khusus pengurus. Nomor HP dan alamat disamarkan secara bawaan dan tidak boleh dipublikasikan. Data jamaah hanya ada di HP ini dan repository data privat, dan tidak pernah masuk ke data umum.<span class="demo-note"> Isi dengan data contoh selama masa uji.</span></div>
      <div class="grid cards" id="st"></div>
      <div class="grid two"><div class="card"><h3>Status keanggotaan</h3><div id="ch"></div></div><div class="card"><h3>Data keluarga</h3><div id="fm"></div></div></div>
      <div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><h3>Daftar jamaah <span class="demo-badge">DEMO</span></h3><button class="btn ghost" id="tg">Tampilkan nomor HP dan alamat</button></div><div id="tb"></div></div>`;
    const refresh = MDP.ui.crud({el: view.querySelector('#tb'), key:'jamaah', noun:'jamaah', filter:{name:'status',label:'status',options:STATUS},
      fields:[{name:'nama',label:'Nama lengkap',required:true},{name:'kepala',label:'Kepala keluarga (nama)'},{name:'hubungan',label:'Hubungan keluarga',type:'select',options:['Kepala keluarga','Istri','Anak','Lainnya']},{name:'hp',label:'Nomor HP',type:'tel',fmt:maskHp},{name:'alamat',label:'Alamat',type:'textarea',fmt:maskAl},{name:'status',label:'Status keanggotaan',type:'select',options:STATUS}],
      onChange: all => {
        const kel = {}; all.forEach(x => { const k = (x.kepala || x.nama || '').trim(); if (k) kel[k] = (kel[k] || 0) + 1; });
        view.querySelector('#st').innerHTML = stat('Total jamaah', all.length) + stat('Aktif', all.filter(x => x.status === 'Aktif').length) + stat('Jumlah keluarga', Object.keys(kel).length);
        MDP.chart.bars(view.querySelector('#ch'), STATUS.map((s,i) => ({label:s, value: all.filter(x => x.status === s).length, color:['#047857','#C9A227','#5B7068'][i]})));
        view.querySelector('#fm').innerHTML = Object.keys(kel).length ? `<ul class="list">${Object.keys(kel).map(k => `<li><span>Keluarga ${esc(k)}</span><b>${kel[k]} orang</b></li>`).join('')}</ul>` : '<div class="empty">Belum ada data keluarga. Isi kolom kepala keluarga saat menambah jamaah.</div>';
      }});
    toggle(view.querySelector('#tg'), refresh);
  };

  const JAB = ['Ketua','Wakil ketua','Sekretaris','Bendahara','Imam','Muazin','Seksi kegiatan','Seksi pembangunan','Seksi sosial','Anggota'];
  MDP.pages.pengurus = view => {
    show = false;
    view.innerHTML = `<div class="grid two"><div class="card"><h3>Tampilan publik</h3><p class="note" style="margin-bottom:8px">Hanya nama dan jabatan pengurus aktif. Nomor HP dan alamat tidak ditampilkan.</p><div id="pub"></div></div>
      <div class="card"><h3>Ringkasan</h3><div id="ch"></div></div></div>
      <div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><h3>Data pengurus <span class="demo-badge">DEMO</span></h3><button class="btn ghost" id="tg">Tampilkan nomor HP dan alamat</button></div><div id="tb"></div></div>`;
    const refresh = MDP.ui.crud({el: view.querySelector('#tb'), key:'pengurus', noun:'pengurus', filter:{name:'jabatan',label:'jabatan',options:JAB},
      fields:[{name:'nama',label:'Nama',required:true},{name:'jabatan',label:'Jabatan',type:'select',options:JAB},{name:'hp',label:'Nomor HP',type:'tel',fmt:maskHp},{name:'alamat',label:'Alamat',type:'textarea',fmt:maskAl},{name:'periode',label:'Periode jabatan'},{name:'status',label:'Status',type:'select',options:['Aktif','Tidak aktif']}],
      onChange: all => {
        const akt = all.filter(x => x.status !== 'Tidak aktif').sort((a,b) => JAB.indexOf(a.jabatan) - JAB.indexOf(b.jabatan));
        view.querySelector('#pub').innerHTML = akt.length ? `<ul class="list">${akt.map(x => `<li><b>${esc(x.nama)}</b><span>${esc(x.jabatan)}</span></li>`).join('')}</ul>` : '<div class="empty">Belum ada pengurus aktif. Klik Tambah pengurus di bawah.</div>';
        MDP.chart.bars(view.querySelector('#ch'), [{label:'Aktif', value: akt.length, color:'#047857'},{label:'Tidak aktif', value: all.length - akt.length, color:'#5B7068'}]);
      }});
    toggle(view.querySelector('#tg'), refresh);
  };
})();
