/* Tahap 5: jadwal salat (manual atau otomatis), petugas, kegiatan, kalender, pengumuman. */
(function(){
  const esc = MDP.esc, K = ['subuh','terbit','zuhur','asar','magrib','isya'], N = {subuh:'Subuh',terbit:'Terbit',zuhur:'Zuhur',asar:'Asar',magrib:'Magrib',isya:'Isya'};
  const R = Math.PI/180, sin = d => Math.sin(d*R), cos = d => Math.cos(d*R), tan = d => Math.tan(d*R), asin = x => Math.asin(x)/R, acos = x => Math.acos(x)/R, atan2 = (y,x) => Math.atan2(y,x)/R, acot = x => Math.atan(1/x)/R;
  const fx = (a,b) => { a = a - b*Math.floor(a/b); return a < 0 ? a + b : a; };
  const pad = n => String(n).padStart(2,'0');
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);

  /* Perhitungan waktu salat dari koordinat (rumus astronomi umum). Subuh 20 derajat, Isya 18 derajat, ihtiyati 2 menit. Hasil berupa perkiraan. */
  function jul(y,m,d){ if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y/100), B = 2 - A + Math.floor(A/4); return Math.floor(365.25*(y+4716)) + Math.floor(30.6001*(m+1)) + d + B - 1524.5; }
  function sunPos(jd){ const D = jd - 2451545, g = fx(357.529 + 0.98560028*D, 360), q = fx(280.459 + 0.98564736*D, 360), L = fx(q + 1.915*sin(g) + 0.02*sin(2*g), 360), e = 23.439 - 0.00000036*D, RA = fx(atan2(cos(e)*sin(L), cos(L))/15, 24); return {decl: asin(sin(e)*sin(L)), eqt: q/15 - RA}; }
  function hitung(y,m,d,lat,lng,tz){
    const jd = jul(y,m,d) - lng/360, mid = t => fx(12 - sunPos(jd+t).eqt, 24);
    const sat = (a,t,ccw) => { const dc = sunPos(jd+t).decl, x = (-sin(a) - sin(dc)*sin(lat)) / (cos(dc)*cos(lat)); if (Math.abs(x) > 1) return NaN; const h = acos(x)/15; return mid(t) + (ccw ? -h : h); };
    const asr = t => sat(-acot(1 + tan(Math.abs(lat - sunPos(jd+t).decl))), t);
    let T = {subuh:5,terbit:6,zuhur:12,asar:13,magrib:18,isya:18};
    for (let i = 0; i < 2; i++) { const p = {}; K.forEach(k => p[k] = T[k]/24); T = {subuh:sat(20,p.subuh,1), terbit:sat(0.833,p.terbit,1), zuhur:mid(p.zuhur), asar:asr(p.asar), magrib:sat(0.833,p.magrib), isya:sat(18,p.isya)}; }
    const off = tz - lng/15, out = {};
    K.forEach(k => { const h = T[k] + off + (k === 'terbit' ? 0 : 2/60), t = Math.round(fx(h,24)*60); out[k] = isNaN(h) ? '--:--' : pad(Math.floor(t/60)%24) + ':' + pad(t%60); });
    return out;
  }
  MDP.hitungSalat = hitung;

  const cfg = () => Object.assign({mode:'manual', lat:'', lng:'', tz:7, manual:{}, koreksi:{}, hijri:0, iqamah:{subuh:10,zuhur:10,asar:10,magrib:10,isya:10}}, MDP.storage.get('jadwal_cfg', {}));
  function kor(t, c){
    const o = {}; K.forEach(k => { const m = Number((c.koreksi || {})[k]) || 0; if (!m || !/^\d\d:\d\d$/.test(t[k])) { o[k] = t[k]; return; } const v = (((+t[k].slice(0,2))*60 + (+t[k].slice(3)) + m) % 1440 + 1440) % 1440; o[k] = pad(Math.floor(v/60)) + ':' + pad(v%60); });
    return o;
  }
  function hariIni(c, tgl){
    c = c || cfg(); tgl = tgl || today();
    if (c.mode === 'manual') return K.every(k => c.manual[k]) ? c.manual : null;
    const lat = parseFloat(c.lat), lng = parseFloat(c.lng); if (isNaN(lat) || isNaN(lng)) return null;
    const p = tgl.split('-').map(Number); return kor(hitung(p[0], p[1], p[2], lat, lng, Number(c.tz) || 7), c);
  }
  MDP.jadwalHariIni = hariIni;
  const timesHtml = t => `<div class="times">${K.map(k => `<div class="time-box"><span>${N[k]}</span><b>${esc(t[k])}</b></div>`).join('')}</div>`;
  MDP.jadwalCard = () => { const c = cfg(), t = hariIni(c); return t ? timesHtml(t) + `<p class="note" style="margin-top:8px">${c.mode === 'manual' ? 'Diisi manual oleh pengurus.' : 'Hasil perhitungan, perkiraan.'} <span class="demo-badge">DEMO</span></p>` : '<div class="empty">' + (MDP.mode === 'pengurus' ? 'Jadwal belum diatur. Buka menu Jadwal salat untuk memilih input manual atau otomatis.' : 'Jadwal belum tersedia.') + '</div>'; };

  MDP.pages.jadwal = view => {
    const c = cfg();
    view.innerHTML = `<div class="note-box demo-note"><b>JADWAL DEMO.</b></div><div class="note-box">Cocokkan dengan jadwal resmi (Kemenag atau kesepakatan pengurus) sebelum dipakai. Aplikasi tidak mengisi jam bawaan.</div>
      <div class="card"><h3>Sumber jadwal</h3><form id="cf"><label class="fld"><span>Cara pengisian</span><select name="mode"><option value="manual">Input manual oleh pengurus</option><option value="otomatis">Otomatis dari koordinat masjid</option></select></label>
        <div id="bm" class="grid cards" style="margin:0 0 12px">${K.map(k => `<label class="fld"><span>${N[k]}</span><input type="time" name="m_${k}" value="${esc(c.manual[k] || '')}"></label>`).join('')}</div>
        <div id="bo"><div class="grid cards" style="margin:0 0 12px"><label class="fld"><span>Lintang (contoh -7.87)</span><input name="lat" inputmode="decimal" value="${esc(c.lat)}"></label><label class="fld"><span>Bujur (contoh 111.46)</span><input name="lng" inputmode="decimal" value="${esc(c.lng)}"></label><label class="fld"><span>Zona waktu (WIB = 7)</span><input name="tz" type="number" value="${esc(c.tz)}"></label></div><p class="note" style="margin-bottom:12px">Koordinat diambil dari Google Maps: tekan lama pada titik masjid, lalu salin dua angkanya. Isi sesuai lokasi sebenarnya.</p><h3 style="font-size:16px">Koreksi menit (opsional)</h3><p class="note">Tambah atau kurangi menit agar sama dengan jadwal masjid. Contoh: 2 atau -3. Kosongkan jika tidak perlu.</p><div class="grid cards" style="margin:8px 0 12px">${K.map(k => `<label class="fld"><span>${N[k]}</span><input type="number" step="1" name="k_${k}" value="${esc((c.koreksi || {})[k] || '')}"></label>`).join('')}</div></div>
        <label class="fld"><span>Koreksi tanggal Hijriah (hari, -3 sampai 3)</span><input type="number" step="1" min="-3" max="3" name="hj" value="${esc(c.hijri || 0)}"></label><p class="note" style="margin:-6px 0 12px">Tanggal Hijriah dihitung otomatis dan bisa beda 1 sampai 2 hari dari penetapan Kemenag. Isi 1 atau -1 bila perlu.</p><h3 style="font-size:16px">Jeda azan ke iqamah (menit)</h3><div class="grid cards" style="margin:8px 0 12px">${['subuh','zuhur','asar','magrib','isya'].map(k => `<label class="fld"><span>${N[k]}</span><input type="number" min="0" name="i_${k}" value="${esc(c.iqamah[k])}"></label>`).join('')}</div>
        <button class="btn">Simpan pengaturan</button></form></div>
      <div class="card" style="margin-top:14px"><h3>Jadwal hari ini <span class="demo-badge">DEMO</span></h3><div id="hi"></div></div>
      <div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between;align-items:center"><h3>Jadwal sebulan</h3><input type="month" id="bl" value="${today().slice(0,7)}" aria-label="Pilih bulan"></div><div id="sb" class="tablewrap" style="margin-top:10px"></div></div>
      <div class="card" style="margin-top:14px"><h3>Jadwal imam, muazin, dan Jumat <span class="demo-badge">DEMO</span></h3><div id="pt"></div></div>`;
    const f = view.querySelector('#cf'); f.mode.value = c.mode;
    const sw = () => { view.querySelector('#bm').hidden = f.mode.value !== 'manual'; view.querySelector('#bo').hidden = f.mode.value !== 'otomatis'; };
    function draw(){
      const cc = cfg(), t = hariIni(cc);
      view.querySelector('#hi').innerHTML = t ? timesHtml(t) : '<div class="empty">Belum bisa ditampilkan. Lengkapi pengaturan di atas lalu simpan.</div>';
      const sb = view.querySelector('#sb'), bl = view.querySelector('#bl').value;
      if (cc.mode !== 'otomatis') { sb.innerHTML = '<div class="empty">Mode manual memakai jam yang sama setiap hari. Jadwal sebulan tersedia pada mode otomatis.</div>'; return; }
      if (!hariIni(cc)) { sb.innerHTML = '<div class="empty">Isi koordinat yang valid dulu.</div>'; return; }
      const [y,m] = bl.split('-').map(Number), n = new Date(y,m,0).getDate(); let r = '';
      for (let d = 1; d <= n; d++) { const t2 = hariIni(cc, y + '-' + pad(m) + '-' + pad(d)); r += `<tr><td>${d}</td>${K.map(k => `<td>${t2[k]}</td>`).join('')}</tr>`; }
      sb.innerHTML = `<table><thead><tr><th>Tgl</th>${K.map(k => `<th>${N[k]}</th>`).join('')}</tr></thead><tbody>${r}</tbody></table>`;
    }
    f.mode.onchange = sw; view.querySelector('#bl').onchange = draw;
    f.onsubmit = e => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(f)), n = { mode:d.mode, lat:d.lat, lng:d.lng, tz:d.tz, manual:{}, koreksi:{}, hijri:Math.max(-3, Math.min(3, parseInt(d.hj, 10) || 0)), iqamah:{} };
      K.forEach(k => { const v = parseInt(d['k_'+k], 10); n.koreksi[k] = isNaN(v) ? 0 : Math.max(-120, Math.min(120, v)); });
      K.forEach(k => { if (d['m_'+k]) n.manual[k] = d['m_'+k]; }); ['subuh','zuhur','asar','magrib','isya'].forEach(k => n.iqamah[k] = Number(d['i_'+k]) || 0);
      if (n.mode === 'otomatis' && (isNaN(parseFloat(n.lat)) || isNaN(parseFloat(n.lng)) || Math.abs(parseFloat(n.lat)) > 90 || Math.abs(parseFloat(n.lng)) > 180)) return MDP.toast('Koordinat tidak valid.', true);
      if (n.mode === 'manual' && !K.every(k => n.manual[k])) return MDP.toast('Isi keenam jam salat dulu.', true);
      if (!MDP.storage.set('jadwal_cfg', n)) return MDP.toast('Gagal menyimpan. Penyimpanan peramban tidak tersedia.', true); MDP.toast('Pengaturan jadwal disimpan.'); draw();
    };
    sw(); draw();
    MDP.ui.crud({el: view.querySelector('#pt'), key:'petugas', noun:'petugas', filter:{name:'salat',label:'salat',options:['Subuh','Zuhur','Asar','Magrib','Isya','Jumat']}, sort:(a,b) => String(a.tanggal).localeCompare(String(b.tanggal)),
      fields:[{name:'tanggal',label:'Tanggal',type:'date',required:true,def:today},{name:'salat',label:'Salat',type:'select',options:['Subuh','Zuhur','Asar','Magrib','Isya','Jumat']},{name:'imam',label:'Imam'},{name:'muazin',label:'Muazin'},{name:'khatib',label:'Khatib (untuk Jumat)'}]});
  };

  const JENIS = ['Kajian','Pengajian','Ramadan','Hari besar Islam','Kerja bakti','Lainnya'];
  MDP.pages.kegiatan = view => {
    const now = new Date(); let ym = [now.getFullYear(), now.getMonth()], items = [];
    const BL = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    view.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><button class="btn ghost" id="pv">&lsaquo; Sebelumnya</button><h3 id="jb"></h3><button class="btn ghost" id="nx">Berikutnya &rsaquo;</button></div><div id="cal" class="cal"></div></div>
      <div class="card" style="margin-top:14px"><h3>Daftar kegiatan <span class="demo-badge">DEMO</span></h3><div id="tb"></div></div>`;
    function cal(){
      const [y,m] = ym, n = new Date(y,m+1,0).getDate(), off = (new Date(y,m,1).getDay() + 6) % 7, t = today();
      view.querySelector('#jb').textContent = BL[m] + ' ' + y;
      let h = ['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d => `<div class="ch">${d}</div>`).join('') + '<div></div>'.repeat(off);
      for (let d = 1; d <= n; d++) { const s = y + '-' + pad(m+1) + '-' + pad(d), ev = items.filter(x => x.tanggal === s); h += `<div class="cd${ev.length ? ' has' : ''}${s === t ? ' now' : ''}"${ev.length ? ' title="' + esc(ev.map(x => x.judul).join(', ')) + '"' : ''}>${d}${ev.length ? '<i>' + ev.length + '</i>' : ''}</div>`; }
      view.querySelector('#cal').innerHTML = h;
    }
    view.querySelector('#pv').onclick = () => { ym = ym[1] === 0 ? [ym[0]-1, 11] : [ym[0], ym[1]-1]; cal(); };
    view.querySelector('#nx').onclick = () => { ym = ym[1] === 11 ? [ym[0]+1, 0] : [ym[0], ym[1]+1]; cal(); };
    MDP.ui.crud({el: view.querySelector('#tb'), key:'kegiatan', noun:'kegiatan', filter:{name:'jenis',label:'jenis',options:JENIS}, sort:(a,b) => String(a.tanggal).localeCompare(String(b.tanggal)),
      fields:[{name:'judul',label:'Nama kegiatan',required:true},{name:'jenis',label:'Jenis',type:'select',options:JENIS},{name:'tanggal',label:'Tanggal',type:'date',required:true,def:today},{name:'jam',label:'Jam',type:'time'},{name:'pemateri',label:'Pemateri atau penanggung jawab'},{name:'catatan',label:'Catatan',type:'textarea'}],
      onChange: all => { items = all; cal(); }});
  };

  MDP.pages.pengumuman = view => {
    const tc = Object.assign({kecepatan:'Sedang'}, MDP.storage.get('tv_cfg', {}));
    view.innerHTML = `<div class="card"><h3>Teks berjalan di layar TV</h3><p class="note" style="margin-bottom:8px">Pengumuman berjalan di bagian bawah layar TV. Yang Penting tampil lebih dulu, dan yang sudah lewat tanggal Tampil sampai otomatis hilang.</p><label class="fld"><span>Kecepatan</span><select id="tvk"><option>Lambat</option><option>Sedang</option><option>Cepat</option></select></label></div><div class="card" style="margin-top:14px"><h3>Pengumuman <span class="demo-badge">DEMO</span></h3><div id="tb"></div></div>`;
    view.querySelector('#tvk').value = tc.kecepatan; view.querySelector('#tvk').onchange = e => { MDP.storage.set('tv_cfg', {kecepatan:e.target.value}); MDP.toast('Kecepatan teks berjalan disimpan.'); };
    MDP.ui.crud({el: view.querySelector('#tb'), key:'pengumuman', noun:'pengumuman', filter:{name:'tingkat',label:'tingkat',options:['Biasa','Penting']}, sort:(a,b) => String(b.tanggal).localeCompare(String(a.tanggal)),
      fields:[{name:'judul',label:'Judul',required:true},{name:'isi',label:'Isi pengumuman',type:'textarea'},{name:'tanggal',label:'Tanggal',type:'date',required:true,def:today},{name:'berakhir',label:'Tampil sampai (boleh kosong)',type:'date'},{name:'tingkat',label:'Tingkat',type:'select',options:['Biasa','Penting'],fmt:v => `<span class="tag" style="${v === 'Penting' ? 'background:#F6EBC4' : ''}">${esc(v)}</span>`}]});
  };
})();
