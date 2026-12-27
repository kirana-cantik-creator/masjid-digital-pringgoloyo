/* Komponen bersama: modal, konfirmasi, tabel CRUD dengan cari dan filter. */
(function(){
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  MDP.esc = esc;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = document.querySelectorAll('.modal-wrap'); if (m.length) m[m.length-1].remove(); } });

  function modal(title, body, onSubmit, label){
    const w = document.createElement('div'); w.className = 'modal-wrap';
    w.innerHTML = `<form class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><div class="modal-body">${body}</div><div class="modal-act"><button type="button" class="btn ghost" data-x>Batal</button><button class="btn">${esc(label || 'Simpan')}</button></div></form>`;
    w.querySelector('[data-x]').onclick = () => w.remove();
    w.addEventListener('mousedown', e => { if (e.target === w) w.remove(); });
    w.querySelector('form').onsubmit = e => { e.preventDefault(); if (onSubmit(Object.fromEntries(new FormData(e.target))) !== false) w.remove(); };
    document.body.appendChild(w);
    const f = w.querySelector('input,select,textarea'); if (f) f.focus();
  }
  const confirmBox = (msg, yes, label) => modal('Konfirmasi', `<p>${esc(msg)}</p>`, () => { yes(); }, label || 'Ya, lanjutkan');

  function field(f, v){
    const val = v == null ? (f.def == null ? '' : typeof f.def === 'function' ? f.def() : f.def) : v, req = f.required ? ' required' : '';
    let inp;
    if (f.type === 'select') inp = `<select name="${f.name}">${(typeof f.options === 'function' ? f.options() : f.options).map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    else if (f.type === 'textarea') inp = `<textarea name="${f.name}" rows="3"${req}${f.max ? ' maxlength="' + f.max + '"' : ''}${f.dir ? ' dir="'+f.dir+'"' : ''}>${esc(val)}</textarea>`;
    else inp = `<input name="${f.name}" type="${f.type || 'text'}" value="${esc(val)}"${req}${f.max ? ' maxlength="' + f.max + '"' : ''}${f.type === 'number' ? ' min="0" step="any"' : ''}>`;
    return `<label class="fld"><span>${esc(f.label)}</span>${inp}</label>`;
  }
  const form = (fields, data) => fields.map(f => field(f, data && data[f.name])).join('');

  /* o: {el,key,noun,fields,filter:{name,options},onChange} */
  function crud(o){
    let q = '', fv = ''; const ro = MDP.mode !== 'pengurus';
    const load = () => MDP.storage.get(o.key, []);
    const save = a => MDP.storage.set(o.key, a) || MDP.toast('Gagal menyimpan. Penyimpanan peramban penuh atau dinonaktifkan.', true);
    o.el.innerHTML = `<div class="toolbar"><input type="search" class="search" placeholder="Cari ${o.noun}..." aria-label="Cari ${o.noun}">${o.filter ? `<select class="filter" aria-label="Filter"><option value="">Semua ${esc(o.filter.label)}</option>${o.filter.options.map(x => `<option>${esc(x)}</option>`).join('')}</select>` : ''}${ro ? '' : `<button class="btn gold add">+ Tambah ${o.noun}</button>`}</div><div class="tablewrap"></div>`;
    const wrap = o.el.querySelector('.tablewrap');
    function render(){
      const all = load();
      const rows = all.filter(it => (!fv || it[o.filter.name] === fv) && (!q || o.fields.some(f => String(it[f.name] || '').toLowerCase().includes(q))));
      if (o.sort) rows.sort(o.sort);
      if (!rows.length) wrap.innerHTML = `<div class="empty">${all.length ? 'Tidak ada data yang cocok dengan pencarian atau filter.' : 'Belum ada ' + o.noun + (ro ? '.' : '. Klik Tambah untuk mencatat data pertama.')}</div>`;
      else if (o.card) wrap.innerHTML = '<div>' + rows.map(it => `<div class="itemcard">${o.card(it)}${ro ? '' : `<div class="row" style="margin-top:8px"><button class="btn sm" data-e="${it.id}">Edit</button> <button class="btn sm danger" data-d="${it.id}">Hapus</button></div>`}</div>`).join('') + '</div>';
      else wrap.innerHTML = `<table><thead><tr>${o.fields.map(f => `<th>${esc(f.label)}</th>`).join('')}${ro ? '' : '<th>Aksi</th>'}</tr></thead><tbody>${rows.map(it => `<tr>${o.fields.map(f => `<td>${f.fmt ? f.fmt(it[f.name], it) : esc(it[f.name])}</td>`).join('')}${ro ? '' : `<td class="act"><button class="btn sm" data-e="${it.id}">Edit</button> <button class="btn sm danger" data-d="${it.id}">Hapus</button></td>`}</tr>`).join('')}</tbody></table>`;
      o.onChange && o.onChange(all);
    }
    function edit(id){
      const all = load(), cur = all.find(x => x.id == id);
      modal((cur ? 'Edit ' : 'Tambah ') + o.noun, form(o.fields, cur), d => {
        const er = o.validate && o.validate(d); if (er) { MDP.toast(er, true); return false; }
        if (cur) Object.assign(cur, d); else all.push(Object.assign({id: Date.now()}, d));
        save(all); render(); MDP.toast(cur ? 'Perubahan disimpan.' : 'Data ' + o.noun + ' ditambahkan.');
      });
    }
    const ad = o.el.querySelector('.add'); if (ad) ad.onclick = () => edit();
    o.el.querySelector('.search').oninput = e => { q = e.target.value.trim().toLowerCase(); render(); };
    const fe = o.el.querySelector('.filter'); if (fe) fe.onchange = e => { fv = e.target.value; render(); };
    wrap.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.e) edit(b.dataset.e);
      if (b.dataset.d) confirmBox('Hapus data ini? Tindakan ini tidak bisa dibatalkan.', () => { save(load().filter(x => x.id != b.dataset.d)); render(); MDP.toast('Data dihapus.'); }, 'Ya, hapus');
    });
    render();
    return render;
  }
  MDP.safeUrl = u => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
  function sheet(title, body, bind){
    const w = document.createElement('div'); w.className = 'modal-wrap';
    w.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><div class="modal-body">${body}</div><div class="modal-act"><button type="button" class="btn ghost" data-x>Tutup</button></div></div>`;
    w.querySelector('[data-x]').onclick = () => w.remove(); w.addEventListener('mousedown', e => { if (e.target === w) w.remove(); });
    document.body.appendChild(w); if (bind) bind(w);
  }
  MDP.ui = {modal, confirm: confirmBox, form, crud, sheet};
})();
