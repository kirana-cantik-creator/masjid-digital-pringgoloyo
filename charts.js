/* Grafik batang SVG tanpa pustaka luar. data: [{label,value,color}] */
MDP.chart = {
  groups(el, labels, a, b){
    const max = Math.max(1, ...a, ...b), w = 360, gw = w / labels.length, f = n => Number(n).toLocaleString('id-ID');
    el.innerHTML = `<svg viewBox="0 0 ${w} 170" role="img" aria-label="Grafik kas masuk dan keluar per bulan" style="width:100%;height:auto">` + labels.map((l, i) => {
      const x = i*gw + gw*.12, bw = gw*.38, ha = Math.round(a[i]/max*120), hb = Math.round(b[i]/max*120);
      return `<rect x="${x}" y="${140-ha}" width="${bw}" height="${ha}" rx="2" fill="#047857"><title>${l} masuk: Rp ${f(a[i])}</title></rect><rect x="${x+bw+1}" y="${140-hb}" width="${bw}" height="${hb}" rx="2" fill="#C9A227"><title>${l} keluar: Rp ${f(b[i])}</title></rect><text x="${x+bw}" y="158" text-anchor="middle" font-size="9" fill="#5B7068">${l}</text>`;
    }).join('') + '</svg>';
  },
  bars(el, data){
    const max = Math.max(1, ...data.map(d => d.value)), w = 320, h = 170, bw = w / data.length;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Grafik batang" style="width:100%;height:auto">` + data.map((d, i) => {
      const bh = Math.round((d.value / max) * 110), x = i * bw + bw * .2, y = 130 - bh;
      return `<rect x="${x}" y="${y}" width="${bw*.6}" height="${bh}" rx="6" fill="${d.color || '#047857'}"/><text x="${x+bw*.3}" y="${y-6}" text-anchor="middle" font-size="13" font-weight="700" fill="#0F2A22">${d.text != null ? d.text : d.value}</text><text x="${x+bw*.3}" y="152" text-anchor="middle" font-size="11" fill="#5B7068">${MDP.esc(d.label)}</text>`;
    }).join('') + '</svg>';
  }
};
