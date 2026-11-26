// DompetKeluarga — hand-rolled SVG charts. No dependencies, no network.
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function axisLabels(values, fmt) {
  return values.map((v) => fmt(v)).join(" ");
}

// Vertical bar chart. series: [{label, value}], opts: {height, color, format}
export function barChart(series, opts = {}) {
  const W = 640, H = opts.height || 260, PAD = { l: 64, r: 12, t: 16, b: 34 };
  const max = Math.max(...series.map((s) => s.value), 1);
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const bw = Math.min(64, (iw / series.length) * 0.6);
  const fmt = opts.format || ((v) => String(v));
  let out = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagram batang" class="chart">`;
  for (let g = 0; g <= 4; g++) {
    const y = PAD.t + (ih * g) / 4;
    const val = (max * (4 - g)) / 4;
    out += `<line x1="${PAD.l}" y1="${y}" x2="${W - PAD.r}" y2="${y}" stroke="#E3DCCB" stroke-width="1"/>`;
    out += `<text x="${PAD.l - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6B7280">${esc(fmt(val))}</text>`;
  }
  series.forEach((s, i) => {
    const x = PAD.l + (iw * (i + 0.5)) / series.length - bw / 2;
    const h = (ih * s.value) / max;
    const y = PAD.t + ih - h;
    out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${opts.color || "#1E6B4A"}"/>`;
    out += `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="#1E2A22">${esc(fmt(s.value))}</text>`;
    out += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#4B5563">${esc(s.label)}</text>`;
  });
  return out + "</svg>";
}

// Multi-line chart. lines: [{name, color, values: [..]}], labels: [..].
export function lineChart(lines, labels, opts = {}) {
  const W = 640, H = opts.height || 260, PAD = { l: 64, r: 12, t: 16, b: 34 };
  const all = lines.flatMap((l) => l.values);
  const max = Math.max(...all, 1), min = Math.min(...all, 0);
  const span = max - min || 1;
  const iw = W - PAD.l - PAD.r, ih = H - PAD.t - PAD.b;
  const fmt = opts.format || ((v) => String(v));
  const xAt = (i) => PAD.l + (iw * i) / (labels.length - 1);
  const yAt = (v) => PAD.t + ih - ((v - min) / span) * ih;
  let out = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagram garis" class="chart">`;
  for (let g = 0; g <= 4; g++) {
    const y = PAD.t + (ih * g) / 4;
    const val = min + (span * (4 - g)) / 4;
    out += `<line x1="${PAD.l}" y1="${y}" x2="${W - PAD.r}" y2="${y}" stroke="#E3DCCB" stroke-width="1"/>`;
    out += `<text x="${PAD.l - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6B7280">${esc(fmt(val))}</text>`;
  }
  labels.forEach((lab, i) => {
    out += `<text x="${xAt(i).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#4B5563">${esc(lab)}</text>`;
  });
  lines.forEach((line) => {
    const pts = line.values.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(" ");
    out += `<polyline points="${pts}" fill="none" stroke="${line.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    line.values.forEach((v, i) => {
      out += `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(v).toFixed(1)}" r="3.5" fill="${line.color}"/>`;
    });
  });
  let legend = `<div class="legend">`;
  lines.forEach((line) => {
    legend += `<span><i style="background:${line.color}"></i>${esc(line.name)}</span>`;
  });
  return out + "</svg>" + legend + "</div>";
}

// Donut chart. parts: [{label, value, color}].
export function donut(parts, opts = {}) {
  const size = opts.size || 220, r = 88, cx = size / 2, cy = size / 2;
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const C = 2 * Math.PI * r;
  let offset = 0;
  let out = `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Diagram donat" class="donut">`;
  out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EFEAE0" stroke-width="30"/>`;
  parts.forEach((p) => {
    const frac = p.value / total;
    out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${p.color}" stroke-width="30" stroke-dasharray="${(frac * C).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-offset * C).toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;
    offset += frac;
  });
  out += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="15" font-weight="700" fill="#1E2A22">${esc(opts.center || "")}</text>`;
  out += `<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" fill="#6B7280">${esc(opts.centerSub || "")}</text>`;
  out += "</svg>";
  let legend = `<div class="legend col">`;
  parts.forEach((p) => {
    const pct = Math.round((p.value / total) * 100);
    legend += `<span><i style="background:${p.color}"></i>${esc(p.label)} — ${pct}%</span>`;
  });
  return out + legend + "</div>";
}

// Horizontal bars: rows [{label, value, max, color}]. Used for budget vs actual.
export function hbars(rows, opts = {}) {
  const fmt = opts.format || ((v) => String(v));
  let out = `<div class="hbars">`;
  rows.forEach((row) => {
    const pct = row.max > 0 ? Math.min(100, Math.round((row.value / row.max) * 100)) : 0;
    const over = row.value > row.max;
    out += `<div class="hbar-row"><div class="hbar-head"><span>${esc(row.label)}</span><span>${esc(fmt(row.value))} / ${esc(fmt(row.max))}</span></div>`;
    out += `<div class="hbar-track"><div class="hbar-fill${over ? " over" : ""}" style="width:${pct}%;background:${row.color || "#1E6B4A"}"></div></div>`;
    out += `<div class="hbar-note">${over ? "Melebihi anggaran " + esc(fmt(row.value - row.max)) : "Sisa " + esc(fmt(row.max - row.value))} · ${pct}% terpakai</div></div>`;
  });
  return out + "</div>";
}

// Ring (single donut with one fraction) for the 50/30/20 split.
export function ring(parts, center, centerSub) {
  return donut(parts, { size: 220, center, centerSub });
}
