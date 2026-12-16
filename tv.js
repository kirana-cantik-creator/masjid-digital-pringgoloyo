/* Tahap 7: layar TV masjid. Membaca data dari LocalStorage yang sama dengan aplikasi. */
(function(){
  const $ = s => document.querySelector(s), esc = MDP.esc, pad = n => String(n).padStart(2,'0');
  const N = {subuh:'Subuh',terbit:'Terbit',zuhur:'Zuhur',asar:'Asar',magrib:'Magrib',isya:'Isya'}, SALAT = ['subuh','zuhur','asar','magrib','isya'];
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate());
  const at = (hm, base) => { const p = String(hm).split(':'); return new Date(base.getFullYear(), base.getMonth(), base.getDate(), +p[0], +p[1], 0); };
  const hms = ms => { const s = Math.max(0, Math.floor(ms/1000)); return pad(Math.floor(s/3600)) + ':' + pad(Math.floor(s%3600/60)) + ':' + pad(s%60); };
  let cfg = {iqamah:{}}, today = null, tomorrow = null;

  function load(){
    const now = new Date(), tm = new Date(now); tm.setDate(tm.getDate() + 1);
    cfg = Object.assign({iqamah:{}}, MDP.storage.get('jadwal_cfg', {}));
    today = MDP.jadwalHariIni(cfg, ymd(now)); tomorrow = MDP.jadwalHariIni(cfg, ymd(tm));
    const p = MDP.getProfil(); $('#name').textContent = p.nama; $('#addr').textContent = p.alamat;
    $('#src').textContent = today ? (cfg.mode === 'manual' ? 'Jadwal diisi manual oleh pengurus.' : 'Jadwal hasil perhitungan (perkiraan).') + (MDP.demo ? ' DEMO.' : '') : 'Atur jadwal di aplikasi: menu Jadwal salat.';
    const tc = Object.assign({kecepatan:'Sedang'}, MDP.storage.get('tv_cfg', {})), hari = ymd(now);
    const info = MDP.storage.get('pengumuman', []).filter(x => !x.berakhir || x.berakhir >= hari).sort((a,b) => (a.tingkat === 'Penting' ? 0 : 1) - (b.tingkat === 'Penting' ? 0 : 1) || String(b.tanggal).localeCompare(String(a.tanggal))).slice(0, 10);
    const run = $('#run'), txt = info.length ? info.map(x => x.judul + (x.isi ? ': ' + x.isi : '')).join('   •   ') : 'Belum ada pengumuman.', key = txt + '|' + tc.kecepatan;
    if (run.dataset.k !== key) { run.dataset.k = key; run.textContent = txt; const sp = {Lambat:[45, .3], Sedang:[28, .2], Cepat:[14, .12]}[tc.kecepatan] || [28, .2]; run.style.animationDuration = (sp[0] + txt.length * sp[1]) + 's'; }
    const t0 = ymd(now), ev = MDP.storage.get('kegiatan', []).filter(x => x.tanggal >= t0).sort((a,b) => (a.tanggal + (a.jam||'')).localeCompare(b.tanggal + (b.jam||''))).slice(0, 4);
    $('#kj').innerHTML = ev.length ? ev.map(x => `<div class="kc"><b>${esc(x.judul)}</b><small>${esc(x.jenis)} · ${esc(x.tanggal)} ${esc(x.jam || '')}${x.pemateri ? ' · ' + esc(x.pemateri) : ''}</small></div>`).join('') : '<div class="kc">Belum ada jadwal kegiatan.</div>';
  }

  function tick(){
    const now = new Date();
    $('#clock').textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    $('#date').textContent = now.toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
    try { $('#hijri').textContent = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {day:'numeric', month:'long', year:'numeric'}).format(now) + ' (perkiraan)'; } catch (e) {}
    if (!today) { $('#rows').innerHTML = '<div class="row">Jadwal belum diatur</div>'; $('#cdl').textContent = 'Jadwal belum diatur'; $('#cd').textContent = '--:--:--'; return; }
    const ev = SALAT.map(k => ({k, t: at(today[k], now), iq: Number(cfg.iqamah[k]) || 0}));
    let phase = ev.find(e => e.iq > 0 && now >= e.t && now < new Date(e.t.getTime() + e.iq*60000)), next = ev.find(e => e.t > now);
    if (!next && tomorrow) { const d = new Date(now); d.setDate(d.getDate() + 1); next = {k:'subuh', t: at(tomorrow.subuh, d), iq: Number(cfg.iqamah.subuh) || 0}; }
    const jum = now.getDay() === 5, nm = k => k === 'zuhur' && jum ? 'Jumat' : N[k], on = phase ? phase.k : next && next.k;
    const box = $('.cdbox'); box.classList.toggle('iq', !!phase);
    if (phase) { $('#cdl').textContent = 'Menuju iqamah ' + nm(phase.k); $('#cd').textContent = hms(phase.t.getTime() + phase.iq*60000 - now); }
    else if (next) { $('#cdl').textContent = 'Menuju azan ' + nm(next.k); $('#cd').textContent = hms(next.t - now); }
    $('#rows').innerHTML = ['subuh','terbit','zuhur','asar','magrib','isya'].map(k => {
      const iq = Number(cfg.iqamah[k]) || 0, iqt = iq && k !== 'terbit' ? (() => { const d = new Date(at(today[k], now).getTime() + iq*60000); return pad(d.getHours()) + ':' + pad(d.getMinutes()); })() : '';
      return `<div class="row${k === on ? ' on' : ''}${k === 'terbit' ? ' dim' : ''}"><span>${nm(k)}</span><b>${esc(today[k])}${iqt ? `<small>iqamah ${iqt}</small>` : ''}</b></div>`;
    }).join('');
  }

  const fs = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
  $('#fs').onclick = fs; document.addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F') fs(); });
  window.addEventListener('storage', load);
  if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {});
  load(); tick(); setInterval(tick, 1000); setInterval(load, 30000);
  window.addEventListener('mdp-synced', () => { load(); tick(); });
  if (MDP.sync && MDP.sync.ready()) { MDP.sync.pull({silent:true}); setInterval(() => MDP.sync.pull({silent:true}), 60000); }
})();
