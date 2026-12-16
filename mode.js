/* Mode jamaah: tampilan hanya-baca dari data umum yang diterbitkan pengurus. */
(function(){
  if (MDP.mode === 'pengurus') return;
  const esc = MDP.esc, JAB = ['Ketua','Wakil ketua','Sekretaris','Bendahara','Imam','Muazin','Seksi kegiatan','Seksi pembangunan','Seksi sosial','Anggota'];
  const wrap = (id, fn) => { const o = MDP.pages[id]; if (o) MDP.pages[id] = v => { o(v); fn(v); }; };
  wrap('jadwal', v => { const f = v.querySelector('#cf'); if (f) f.closest('.card').hidden = true; });
  wrap('pengumuman', v => { const s = v.querySelector('#tvk'); if (s) s.closest('.card').hidden = true; });
  MDP.pages.profil = v => { const p = MDP.getProfil(); v.innerHTML = `<div class="card"><h3>${esc(p.nama)}</h3><p>${esc(p.alamat)}</p>${p.telepon ? `<p>Kontak: ${esc(p.telepon)}</p>` : ''}${p.tahun ? `<p>Berdiri: ${esc(p.tahun)}</p>` : ''}${p.sejarah ? `<p style="margin-top:10px">${esc(p.sejarah)}</p>` : ''}<p style="margin-top:12px">${MDP.mapLink()}</p></div>`; };
  MDP.pages.pengurus = v => { const a = MDP.storage.get('pengurus', []).slice().sort((x, y) => JAB.indexOf(x.jabatan) - JAB.indexOf(y.jabatan)); v.innerHTML = `<div class="card"><h3>Struktur pengurus</h3>${a.length ? `<ul class="list">${a.map(x => `<li><b>${esc(x.nama)}</b><span>${esc(x.jabatan)}${x.periode ? ' · ' + esc(x.periode) : ''}</span></li>`).join('')}</ul>` : '<div class="empty">Belum ada data pengurus yang diterbitkan.</div>'}</div>`; };
})();
