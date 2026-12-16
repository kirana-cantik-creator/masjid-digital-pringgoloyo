/* Tahap 3: keuangan demo dan laporan. Kunci data: 'kas' dan 'kategori_kas'. */
(function(){
  const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const esc = MDP.esc, BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
  const DEF = [['Infak Jumat','masuk'],['Infak umum','masuk'],['Sedekah','masuk'],['Donasi pembangunan','masuk'],['Operasional','keluar'],['Listrik dan air','keluar'],['Kebersihan','keluar'],['Perbaikan','keluar'],['Kegiatan','keluar'],['Lainnya','keluar']];
  function kategori(){
    let k = MDP.storage.get('kategori_kas', null);
    if (!k) { k = DEF.map((d,i) => ({id:i+1, nama:d[0], jenis:d[1]})); MDP.storage.set('kategori_kas', k); }
    return k;
  }
  const sum = (a, j) => a.filter(x => x.jenis === j).reduce((s,x) => s + Number(x.jumlah||0), 0);
  function csv(rows){
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g,'""') + '"';
    const t = '\ufeff' + (MDP.demo ? '"DATA DEMO - bukan laporan keuangan nyata"\n' : '') + '"Tanggal","Jenis","Kategori","Keterangan","Jumlah"\n' + rows.map(r => [r.tanggal,r.jenis,r.kategori,r.keterangan,r.jumlah].map(q).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], {type:'text/csv'}));
    a.download = 'keuangan' + (MDP.demo ? '-DEMO' : '') + '.csv'; a.click(); MDP.toast('File CSV diunduh.');
  }
  const jenisFmt = v => `<span class="tag" style="${v==='keluar'?'background:#F6EBC4':''}">${esc(v)}</span>`;

  MDP.pages.keuangan = view => {
    const yr = new Date().getFullYear();
    view.innerHTML = `<div class="note-box demo-note"><b>DATA DEMO.</b> Transaksi di halaman ini hanya contoh uji coba, bukan laporan keuangan nyata.</div>
      <div class="grid cards" id="st"></div>
      <div class="grid two"><div class="card"><h3>Kas per bulan ${yr}</h3><div id="ch"></div><p class="note"><span class="tag">hijau: masuk</span> <span class="tag" style="background:#F6EBC4">emas: keluar</span></p></div>
      <div class="card"><h3>Kategori kas</h3><div id="kt"></div></div></div>
      <div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><h3>Riwayat transaksi</h3><button class="btn ghost" id="ex">Ekspor CSV</button></div><div id="tb"></div></div>`;
    MDP.ui.crud({el: view.querySelector('#kt'), key:'kategori_kas', noun:'kategori', fields:[{name:'nama',label:'Nama kategori',required:true},{name:'jenis',label:'Jenis',type:'select',options:['masuk','keluar'],fmt:jenisFmt}]});
    kategori();
    MDP.ui.crud({el: view.querySelector('#tb'), key:'kas', noun:'transaksi', filter:{name:'jenis',label:'jenis',options:['masuk','keluar']},
      sort:(a,b) => String(b.tanggal).localeCompare(String(a.tanggal)),
      fields:[{name:'tanggal',label:'Tanggal',type:'date',required:true,def:today},{name:'jenis',label:'Jenis',type:'select',options:['masuk','keluar'],fmt:jenisFmt},{name:'kategori',label:'Kategori',type:'select',options:() => kategori().map(k => k.nama)},{name:'keterangan',label:'Keterangan'},{name:'jumlah',label:'Jumlah (Rp)',type:'number',required:true,fmt:v => rp(v)}],
      onChange: all => {
        const m = sum(all,'masuk'), k = sum(all,'keluar'), st = (l,v) => `<div class="card stat"><div class="label">${l}</div><div class="value">${rp(v)}</div><div class="note demo-note">DATA DEMO</div></div>`;
        view.querySelector('#st').innerHTML = st('Saldo kas', m-k) + st('Total kas masuk', m) + st('Total kas keluar', k);
        const a = BLN.map(() => 0), b = BLN.map(() => 0);
        all.forEach(x => { if (String(x.tanggal).startsWith(yr + '-')) { const i = Number(String(x.tanggal).slice(5,7)) - 1; (x.jenis === 'masuk' ? a : b)[i] += Number(x.jumlah||0); } });
        MDP.chart.groups(view.querySelector('#ch'), BLN, a, b);
      }});
    view.querySelector('#ex').onclick = () => csv(MDP.storage.get('kas', []));
  };

  MDP.pages.laporan = view => {
    view.innerHTML = `<div class="card no-print"><h3>Laporan keuangan</h3><div class="row"><select id="pr" aria-label="Periode"><option value="harian">Harian</option><option value="bulanan" selected>Bulanan</option><option value="tahunan">Tahunan</option></select><input id="pv" aria-label="Pilih waktu"><button class="btn" id="pt">Cetak laporan</button><button class="btn ghost" id="ex">Ekspor CSV</button></div></div><div class="card print-area" id="rp" style="margin-top:14px"></div>`;
    const pr = view.querySelector('#pr'), pv = view.querySelector('#pv'), rpEl = view.querySelector('#rp');
    let rows = [];
    function setInput(){
      const t = today(); pv.type = {harian:'date',bulanan:'month',tahunan:'number'}[pr.value];
      pv.value = pr.value === 'harian' ? t : pr.value === 'bulanan' ? t.slice(0,7) : t.slice(0,4); draw();
    }
    function draw(){
      const p = MDP.getProfil(), v = String(pv.value || '');
      rows = MDP.storage.get('kas', []).filter(x => String(x.tanggal).startsWith(v)).sort((a,b) => String(a.tanggal).localeCompare(String(b.tanggal)));
      const m = sum(rows,'masuk'), k = sum(rows,'keluar'), cat = {};
      rows.forEach(x => { const c = x.jenis + ': ' + x.kategori; cat[c] = (cat[c]||0) + Number(x.jumlah||0); });
      rpEl.innerHTML = `<h3>Laporan ${pr.value} ${esc(v)}</h3><p>${esc(p.nama)}<br>${esc(p.alamat)}</p><div class="note-box demo-note"><b>DATA DEMO.</b> Bukan laporan keuangan nyata.</div>
        <p>Kas masuk <b>${rp(m)}</b> &middot; Kas keluar <b>${rp(k)}</b> &middot; Saldo periode <b>${rp(m-k)}</b></p>
        ${rows.length ? `<div class="tablewrap" style="margin-top:12px"><table><thead><tr><th>Ringkasan kategori</th><th>Total</th></tr></thead><tbody>${Object.keys(cat).map(c => `<tr><td>${esc(c)}</td><td>${rp(cat[c])}</td></tr>`).join('')}</tbody></table></div>
        <div class="tablewrap" style="margin-top:12px"><table><thead><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Keterangan</th><th>Jumlah</th></tr></thead><tbody>${rows.map(x => `<tr><td>${esc(x.tanggal)}</td><td>${esc(x.jenis)}</td><td>${esc(x.kategori)}</td><td>${esc(x.keterangan)}</td><td>${rp(x.jumlah)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty" style="margin-top:12px">Tidak ada transaksi pada periode ini. Tambahkan di menu Keuangan masjid.</div>'}`;
    }
    pr.onchange = setInput; pv.oninput = draw;
    view.querySelector('#pt').onclick = () => window.print();
    view.querySelector('#ex').onclick = () => rows.length ? csv(rows) : MDP.toast('Tidak ada data pada periode ini.', true);
    setInput();
  };
})();
