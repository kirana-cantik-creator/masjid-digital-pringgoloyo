/* Lapisan data. Semua halaman memakai MDP.storage, jadi nanti cukup mengganti file ini saat backend siap. */
window.MDP = window.MDP || {};
/* Mode: pengurus (data sendiri + token GitHub) atau jamaah (hanya data umum yang diterbitkan). */
MDP.mode = (() => { try { const f = localStorage.getItem('mdp:mode'); if (f === 'pengurus' || f === 'jamaah') return f; return localStorage.getItem('mdp:sync:cfg') ? 'pengurus' : 'jamaah'; } catch (e) { return 'jamaah'; } })();
MDP.setMode = m => { try { localStorage.setItem('mdp:mode', m); } catch (e) {} };
MDP.masjidId = MDP.mode === 'pengurus' ? 'masjid-1' : 'publik-1'; // data jamaah dipisah dari data pengurus
MDP.profilDefault = {nama:'Masjid Pringgoloyo', alamat:'Jalan Sulawesi, Dusun Bentong, Kecamatan Kauman, Kabupaten Ponorogo, Jawa Timur 63451', peta:'https://share.google/4LVbZurU6oBgGOz3S'};
MDP.mapLink = () => { const u = MDP.getProfil().peta || ''; return /^https?:\/\//.test(u) ? '<a class="maplink" href="' + MDP.esc(u) + '" target="_blank" rel="noopener">📍 Lihat lokasi di Google Maps</a>' : ''; };
MDP.getProfil = () => Object.assign({}, MDP.profilDefault, MDP.storage.get('profil', {}));
MDP.storage = {
  key(name){ return 'mdp:' + MDP.masjidId + ':' + name; },
  get(name, fallback){
    try { const v = localStorage.getItem(this.key(name)); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  },
  set(name, value){
    try { localStorage.setItem(this.key(name), JSON.stringify(value)); if (name !== 'qris_img' && MDP.sync) MDP.sync.changed(); if (name === 'app_cfg' && MDP.applyDemo) MDP.applyDemo(); return true; }
    catch (e) { return false; }
  },
  remove(name){ try { localStorage.removeItem(this.key(name)); if (name !== 'qris_img' && MDP.sync) MDP.sync.changed(); } catch (e) {} }
};
MDP.applyDemo = () => { const c = Object.assign({demo:true}, MDP.storage.get('app_cfg', {})); MDP.demo = c.demo !== false; document.documentElement.classList.toggle('nodemo', !MDP.demo); window.dispatchEvent(new Event('mdp-demo')); };
MDP.applyDemo();
/* Tanggal Hijriah (Umm al-Qura, perkiraan). Nama bulan ditulis sendiri karena sebagian HP tidak punya nama bulan Hijriah berbahasa Indonesia. */
MDP.hijri = (d, off) => {
  try {
    const x = new Date(d.getTime() + (Number(off) || 0) * 864e5), p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {day:'numeric', month:'numeric', year:'numeric'}).formatToParts(x);
    const g = t => parseInt((p.find(q => q.type === t) || {}).value, 10), day = g('day'), mo = g('month'), yr = g('year');
    const N = ['Muharram','Safar','Rabiulawal','Rabiulakhir','Jumadilawal','Jumadilakhir','Rajab','Syakban','Ramadan','Syawal','Zulkaidah','Zulhijah'];
    return day && yr && mo >= 1 && mo <= 12 ? day + ' ' + N[mo - 1] + ' ' + yr + ' H' : '';
  } catch (e) { return ''; }
};
