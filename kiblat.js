/* Batch 4: arah kiblat dari koordinat (rumus lingkaran besar) dan kompas HP. */
(function(){
  const esc = MDP.esc, R = Math.PI / 180, KAABAH = {lat:21.422487, lng:39.826206};
  const bearing = (lat, lng) => { const p1 = lat*R, p2 = KAABAH.lat*R, dl = (KAABAH.lng - lng)*R; return (Math.atan2(Math.sin(dl)*Math.cos(p2), Math.cos(p1)*Math.sin(p2) - Math.sin(p1)*Math.cos(p2)*Math.cos(dl))/R + 360) % 360; };
  const distKm = (lat, lng) => { const p1 = lat*R, p2 = KAABAH.lat*R, dp = p2 - p1, dl = (KAABAH.lng - lng)*R, a = Math.sin(dp/2)**2 + Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2; return 2 * 6371.0088 * Math.asin(Math.sqrt(a)); };
  function describe(b){
    const C = [['Utara', 0], ['Timur', 90], ['Selatan', 180], ['Barat', 270]]; let best = C[0], bd = 999;
    C.forEach(c => { const d = Math.abs(((b - c[1] + 540) % 360) - 180); if (d < bd) { bd = d; best = c; } });
    const delta = ((b - best[1] + 540) % 360) - 180, next = C[(C.indexOf(best) + (delta >= 0 ? 1 : 3)) % 4][0];
    return Math.abs(delta) < 0.05 ? 'tepat ke ' + best[0] : Math.abs(delta).toFixed(1) + '° dari ' + best[0] + ' ke ' + next;
  }
  MDP.kiblat = {bearing, distKm, describe, KAABAH};
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
  const okLL = (la, ln) => la !== null && ln !== null && Math.abs(la) <= 90 && Math.abs(ln) <= 180;

  function dialSvg(b){
    let t = ''; for (let i = 0; i < 72; i++) { const l = i % 9 === 0 ? 12 : 6; t += `<line x1="0" y1="-100" x2="0" y2="${-100 + l}" transform="rotate(${i*5})" stroke="#5B7068" stroke-width="${i % 9 === 0 ? 2 : 1}"/>`; }
    return `<svg viewBox="-115 -115 230 230" role="img" aria-label="Kompas kiblat" style="width:100%;height:auto"><g id="kd-rot"><circle r="100" fill="#ECFDF5" stroke="#047857" stroke-width="3"/>${t}
      <text y="-72" text-anchor="middle" font-size="16" font-weight="700" fill="#065F46">U</text><text x="76" y="6" text-anchor="middle" font-size="14" fill="#5B7068">T</text><text y="86" text-anchor="middle" font-size="14" fill="#5B7068">S</text><text x="-76" y="6" text-anchor="middle" font-size="14" fill="#5B7068">B</text>
      <g id="kd-q" transform="rotate(${b})"><line x1="0" y1="0" x2="0" y2="-82" stroke="#C9A227" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-88" r="9" fill="#C9A227"/><text y="-84" text-anchor="middle" font-size="11">🕋</text></g></g>
      <polygon points="0,-112 -7,-100 7,-100" fill="#B42318"/><circle r="4" fill="#065F46"/></svg>`;
  }

  MDP.pages.kiblat = view => {
    const cfg = MDP.storage.get('jadwal_cfg', {}), mLat = num(cfg.lat), mLng = num(cfg.lng), hasM = okLL(mLat, mLng);
    view.innerHTML = `<div class="card"><h3>Arah kiblat</h3>
      <div class="row" style="margin-bottom:10px"><button type="button" class="btn" id="kb-m">🕌 Dari masjid</button><button type="button" class="btn ghost" id="kb-g">📍 Dari lokasi saya</button></div>
      <details style="margin-bottom:10px"><summary>Isi koordinat sendiri</summary><div class="grid cards" style="margin:8px 0"><label class="fld"><span>Lintang (contoh -7.87)</span><input id="kb-la" inputmode="decimal"></label><label class="fld"><span>Bujur (contoh 111.46)</span><input id="kb-lo" inputmode="decimal"></label></div><button type="button" class="btn sm" id="kb-h">Hitung</button></details>
      <div id="kb-out" role="status"></div><div class="dial" id="kb-dial" style="max-width:280px;margin:12px auto"></div>
      <div class="row" style="margin-top:8px"><button type="button" class="btn gold" id="kb-c">🧭 Aktifkan kompas HP</button></div><p class="note" id="kb-st" role="status" style="margin-top:8px"></p></div>
      <div class="note-box" style="margin-top:14px">Arah ini dihitung dari koordinat ke Ka'bah dan hanya perkiraan. Kompas HP bisa meleset beberapa derajat, terutama dekat logam atau magnet. Letakkan HP mendatar, lalu gerakkan membentuk angka 8 untuk kalibrasi. Untuk menentukan arah saf masjid, rujuk ketetapan Kemenag atau ahli falak setempat.</div>`;
    const out = view.querySelector('#kb-out'), dial = view.querySelector('#kb-dial'), st = view.querySelector('#kb-st');
    let cur = null, heading = null;
    function use(lat, lng, label){
      cur = bearing(lat, lng); dial.innerHTML = dialSvg(cur);
      out.innerHTML = `<p><b>${esc(label)}</b></p><p style="font-size:26px;font-family:var(--font-head);color:var(--emerald-800)" id="kb-b">${cur.toFixed(1)}°</p><p>searah jarum jam dari Utara (${esc(describe(cur))}). Jarak ke Ka'bah sekitar ${Math.round(distKm(lat, lng)).toLocaleString('id-ID')} km.</p>`;
      if (heading !== null) rot(heading);
    }
    function rot(h){
      heading = h; const g = view.querySelector('#kd-rot'); if (!g) return; g.setAttribute('transform', 'rotate(' + (-h).toFixed(1) + ')');
      const diff = Math.abs(((cur - h + 540) % 360) - 180); st.style.color = diff <= 3 ? '#065F46' : ''; st.textContent = diff <= 3 ? '✓ Anda menghadap kiblat.' : 'Putar HP sampai penanda merah menunjuk ke 🕋 (selisih ' + Math.round(diff) + '°).';
    }
    view.querySelector('#kb-m').onclick = () => hasM ? use(mLat, mLng, 'Arah kiblat dari masjid') : (out.innerHTML = '<div class="empty">Koordinat masjid belum diisi. Pengurus mengisinya di menu Jadwal salat (mode Otomatis). Anda juga bisa memakai lokasi sendiri.</div>', dial.innerHTML = '');
    view.querySelector('#kb-g').onclick = () => {
      if (!navigator.geolocation) return (st.style.color = '#B42318', st.textContent = 'Peramban ini tidak mendukung lokasi.');
      st.style.color = ''; st.textContent = 'Mencari lokasi…';
      navigator.geolocation.getCurrentPosition(p => { st.textContent = ''; use(p.coords.latitude, p.coords.longitude, 'Arah kiblat dari lokasi Anda (akurasi sekitar ' + Math.round(p.coords.accuracy || 0) + ' m)'); },
        e => { st.style.color = '#B42318'; st.textContent = e.code === 1 ? 'Izin lokasi ditolak. Izinkan lokasi di pengaturan peramban, atau isi koordinat sendiri.' : 'Lokasi tidak ditemukan. Coba lagi di tempat terbuka, atau isi koordinat sendiri.'; }, {enableHighAccuracy:true, timeout:15000});
    };
    view.querySelector('#kb-h').onclick = () => { const la = num(view.querySelector('#kb-la').value), lo = num(view.querySelector('#kb-lo').value); if (!okLL(la, lo)) return (st.style.color = '#B42318', st.textContent = 'Koordinat tidak valid.'); st.textContent = ''; use(la, lo, 'Arah kiblat dari koordinat Anda'); };
    let on = false, got = false;
    function onOri(e){
      let h = null;
      if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
      else if ((e.absolute === true || e.type === 'deviceorientationabsolute') && typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
      if (h === null || cur === null) return; got = true; rot(h);
    }
    view.querySelector('#kb-c').onclick = async () => {
      if (cur === null) return (st.style.color = '#B42318', st.textContent = 'Pilih dulu sumber lokasi: dari masjid atau lokasi saya.');
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return (st.style.color = '#B42318', st.textContent = 'Izin sensor ditolak, jadi kompas tidak bisa dipakai.'); } catch (e) { return (st.style.color = '#B42318', st.textContent = 'Izin sensor gagal diminta.'); }
      }
      if (!on) { on = true; window.addEventListener('deviceorientationabsolute', onOri, true); window.addEventListener('deviceorientation', onOri, true); }
      st.style.color = ''; st.textContent = 'Kompas aktif. Letakkan HP mendatar…';
      setTimeout(() => { if (!got) { st.style.color = '#B42318'; st.textContent = 'Sensor kompas tidak terbaca di perangkat atau peramban ini. Gunakan angka derajat di atas.'; } }, 3000);
    };
    window.addEventListener('hashchange', function off(){ window.removeEventListener('deviceorientationabsolute', onOri, true); window.removeEventListener('deviceorientation', onOri, true); window.removeEventListener('hashchange', off); });
    if (hasM) use(mLat, mLng, 'Arah kiblat dari masjid');
  };
})();
