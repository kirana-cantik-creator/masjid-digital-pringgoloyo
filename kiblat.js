/* Arah kiblat: dihitung dari koordinat ke Ka'bah, plus kompas dari sensor HP bila tersedia. */
(function(){
  const KA = {lat:21.422487, lng:39.826206}, R = Math.PI / 180, esc = MDP.esc;
  const ARAH = ['Utara','Utara Timur Laut','Timur Laut','Timur Timur Laut','Timur','Timur Tenggara','Tenggara','Selatan Tenggara','Selatan','Selatan Barat Daya','Barat Daya','Barat Barat Daya','Barat','Barat Barat Laut','Barat Laut','Utara Barat Laut'];
  MDP.kiblat = (lat, lng) => {
    const p1 = lat * R, p2 = KA.lat * R, dl = (KA.lng - lng) * R;
    let b = Math.atan2(Math.sin(dl), Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl)) / R; b = (b + 360) % 360;
    const a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    return {derajat:b, km:2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a))), mata:ARAH[Math.round(b / 22.5) % 16]};
  };
  let stop = null; window.addEventListener('hashchange', () => { if (stop) { stop(); stop = null; } });

  MDP.pages.kiblat = view => {
    const c = MDP.storage.get('jadwal_cfg', {}), la = parseFloat(c.lat), ln = parseFloat(c.lng);
    let pos = !isNaN(la) && !isNaN(ln) ? {lat:la, lng:ln, ket:'Lokasi masjid'} : null, heading = null;
    view.innerHTML = `<div class="card"><h3>Arah kiblat</h3><div id="hs"></div>
      <div class="kib"><svg viewBox="-110 -110 220 220" role="img" aria-label="Kompas arah kiblat" id="kv"><g id="dial"><circle r="100" fill="#ECFDF5" stroke="#065F46" stroke-width="3"/>${[['U',0],['T',90],['S',180],['B',270]].map(t => `<text x="0" y="-80" text-anchor="middle" font-size="16" font-weight="700" fill="#065F46" transform="rotate(${t[1]})">${t[0]}</text>`).join('')}<g id="kb"><line x1="0" y1="0" x2="0" y2="-70" stroke="#C9A227" stroke-width="4"/><text x="0" y="-74" text-anchor="middle" font-size="20" transform="rotate(0)">🕋</text></g></g><polygon points="0,-108 -9,-92 9,-92" fill="#B42318"/></svg></div>
      <p id="ks" class="note" role="status"></p><div class="row"><button type="button" class="btn" id="ka">Aktifkan kompas</button><button type="button" class="btn ghost" id="kl">Pakai lokasi saya</button></div></div>
      <div class="card" style="margin-top:14px"><h3 style="font-size:16px">Isi koordinat sendiri</h3><form id="kf" class="row" style="align-items:flex-end"><label class="fld" style="margin:0"><span>Lintang (contoh -7.1234)</span><input name="lat" inputmode="decimal"></label><label class="fld" style="margin:0"><span>Bujur (contoh 111.1234)</span><input name="lng" inputmode="decimal"></label><button class="btn">Hitung</button></form>
      <p class="note" style="margin-top:12px">Arah dihitung dari rumus lingkaran besar ke Ka'bah (21,4225° LU, 39,8262° BT) dan diukur dari utara sejati searah jarum jam. Sensor kompas HP bisa meleset. Kalibrasi dengan menggerakkan HP membentuk angka 8, jauhkan dari logam dan magnet, dan cocokkan dengan arah saf masjid.</p></div>`;
    const hs = view.querySelector('#hs'), ks = view.querySelector('#ks'), dial = view.querySelector('#dial'), kb = view.querySelector('#kb');
    function show(){
      if (!pos) { hs.innerHTML = '<div class="empty">Lokasi belum ada. Tekan Pakai lokasi saya, atau isi koordinat di bawah.</div>'; kb.setAttribute('transform', 'rotate(0)'); return; }
      const k = MDP.kiblat(pos.lat, pos.lng);
      hs.innerHTML = `<p style="font-size:22px;font-weight:700;color:var(--emerald-800)">${k.derajat.toFixed(1).replace('.', ',')}° dari utara</p><p>Menghadap ke <b>${esc(k.mata)}</b>. Jarak ke Ka'bah sekitar ${Math.round(k.km).toLocaleString('id-ID')} km.</p><p class="note">${esc(pos.ket)}: ${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}</p>`;
      kb.setAttribute('transform', 'rotate(' + k.derajat + ')');
      dial.setAttribute('transform', 'rotate(' + (heading === null ? 0 : -heading) + ')');
    }
    show();
    view.querySelector('#kl').onclick = () => { if (!navigator.geolocation) return MDP.toast('Perangkat ini tidak mendukung lokasi.', true); ks.textContent = 'Mencari lokasi…'; navigator.geolocation.getCurrentPosition(p => { pos = {lat:p.coords.latitude, lng:p.coords.longitude, ket:'Lokasi Anda'}; ks.textContent = ''; show(); }, () => { ks.textContent = 'Lokasi tidak bisa diambil. Izinkan akses lokasi, atau isi koordinat sendiri.'; }, {enableHighAccuracy:true, timeout:15000}); };
    view.querySelector('#kf').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target), a = parseFloat(String(f.get('lat')).replace(',', '.')), b = parseFloat(String(f.get('lng')).replace(',', '.')); if (isNaN(a) || isNaN(b) || Math.abs(a) > 90 || Math.abs(b) > 180) return MDP.toast('Koordinat tidak valid.', true); pos = {lat:a, lng:b, ket:'Koordinat yang Anda isi'}; show(); };
    view.querySelector('#ka').onclick = async () => {
      try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') { if (await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0; } } catch (e) { ks.textContent = 'Izin sensor ditolak.'; return; }
      let got = false;
      const on = e => { let h = null; if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading; else if (e.absolute && typeof e.alpha === 'number') h = (360 - e.alpha) % 360; if (h === null) return; got = true; heading = heading === null ? h : (heading + ((h - heading + 540) % 360 - 180) * 0.3 + 360) % 360; show(); ks.textContent = 'Putar HP sampai 🕋 sejajar dengan panah merah di atas.'; };
      if (stop) stop(); window.addEventListener('deviceorientationabsolute', on, true); window.addEventListener('deviceorientation', on, true); stop = () => { window.removeEventListener('deviceorientationabsolute', on, true); window.removeEventListener('deviceorientation', on, true); };
      ks.textContent = 'Menunggu sensor…'; setTimeout(() => { if (!got) ks.textContent = 'Sensor kompas tidak terdeteksi di perangkat ini. Pakailah angka derajat di atas bersama kompas lain.'; }, 2500);
    };
  };
})();
