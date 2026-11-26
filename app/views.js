// DompetKeluarga — one render function per page + control wiring.
// Every figure is computed from DATA through the in-memory state, so the
// month selector, edits and added rows update every page consistently.
import { DATA } from "./data.js";
import { barChart, lineChart, donut, hbars } from "./charts.js";

export const fmtIDR = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");
export const fmtJt = (n) => (Math.round(n * 100) / 100).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " jt";
const pctOf = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

export function monthIncome(state, m) {
  const inc = DATA.income[m];
  return inc.salary + inc.side;
}
export function monthSpent(state, m) {
  return state.cats.reduce((a, c) => a + (c.spent[m] || 0), 0);
}
export function monthSavings(state, m) {
  const s = state.cats.find((c) => c.id === "tabungan");
  return s ? s.spent[m] || 0 : 0;
}
export function monthPlanned(state, m) {
  return state.cats.reduce((a, c) => a + (c.planned[m] || 0), 0);
}
export function monthLabel(m) {
  const found = DATA.months.find((x) => x.id === m);
  return found ? found.label : m;
}
export function groupSpent(state, m, group) {
  return state.cats.filter((c) => c.group === group).reduce((a, c) => a + (c.spent[m] || 0), 0);
}

function kpi(label, value, sub) {
  return `<div class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`;
}

function txnRows(list) {
  return list.map((t) => {
    const cls = t.amount >= 0 ? "in" : "out";
    const sign = t.amount >= 0 ? "+" : "−";
    return `<tr><td>${t.d}</td><td>${t.note}</td><td>${t.cat}</td><td class="num ${cls}">${sign}${fmtIDR(Math.abs(t.amount))}</td></tr>`;
  }).join("");
}

export function viewHome(state) {
  const m = state.month;
  const income = monthIncome(state, m);
  const spent = monthSpent(state, m);
  const saved = monthSavings(state, m);
  const remaining = income - spent;
  const needs = groupSpent(state, m, "needs");
  const wants = groupSpent(state, m, "wants");
  const bars = state.cats.map((c) => ({
    label: c.name, value: c.spent[m] || 0, max: c.planned[m] || 0,
    color: (c.spent[m] || 0) > (c.planned[m] || 0) ? "#D96C3F" : "#1E6B4A",
  }));
  const ringParts = [
    { label: "Kebutuhan", value: needs, color: "#1E6B4A" },
    { label: "Keinginan", value: wants, color: "#E9B44C" },
    { label: "Tabungan", value: saved, color: "#D96C3F" },
  ];
  const recent = [...state.txns].filter((t) => t.d.startsWith(m)).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5);
  const topGoal = [...state.goals].sort((a, b) => b.saved / b.target - a.saved / a.target)[0];
  const topPct = pctOf(topGoal.saved, topGoal.target);
  return `
  <section class="hero">
    <h1>Anggaran ${monthLabel(m)} keluarga ${DATA.household}</h1>
    <p class="lede">${DATA.household}, ${DATA.city} — ${DATA.members} orang. ${DATA.note}</p>
  </section>
  <section class="kpis">
    ${kpi("Pemasukan", fmtIDR(income), "Gaji " + fmtIDR(DATA.income[m].salary) + " + sampingan " + fmtIDR(DATA.income[m].side))}
    ${kpi("Pengeluaran", fmtIDR(spent), pctOf(spent, income) + "% dari pemasukan")}
    ${kpi("Tabungan", fmtIDR(saved), pctOf(saved, income) + "% dari pemasukan")}
    ${kpi("Sisa", fmtIDR(remaining), remaining >= 0 ? "Arus kas positif" : "Arus kas negatif — waspada")}
  </section>
  <div class="grid2">
    <section class="card wide">
      <h2>Anggaran vs terpakai — ${monthLabel(m)}</h2>
      ${hbars(bars, { format: fmtIDR })}
      <p class="card-link"><a href="#/anggaran">Lihat dan ubah anggaran →</a></p>
    </section>
    <section class="card">
      <h2>Aturan 50/30/20 — ${monthLabel(m)}</h2>
      ${donut(ringParts, { size: 220, center: pctOf(saved, income) + "%", centerSub: "ditabung" })}
      <p class="muted">Kebutuhan ${fmtIDR(needs)} · Keinginan ${fmtIDR(wants)} · Tabungan ${fmtIDR(saved)}. Keluarga contoh ini masih di atas garis 50% kebutuhan — lihat panduannya.</p>
      <p class="card-link"><a href="#/panduan">Baca panduan 50/30/20 →</a></p>
    </section>
  </div>
  <div class="grid2">
    <section class="card">
      <h2>Transaksi terbaru — ${monthLabel(m)}</h2>
      <table class="tbl"><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="num">Jumlah</th></tr></thead>
      <tbody>${txnRows(recent)}</tbody></table>
      <p class="card-link"><a href="#/transaksi">Semua transaksi →</a></p>
    </section>
    <section class="card">
      <h2>Tujuan tabungan terdepan</h2>
      <p><strong>${topGoal.name}</strong> — ${fmtIDR(topGoal.saved)} dari ${fmtIDR(topGoal.target)} (${topPct}%)</p>
      <div class="hbar-track"><div class="hbar-fill" style="width:${topPct}%;background:#E9B44C"></div></div>
      <p class="muted">${topGoal.note}.</p>
      <p class="card-link"><a href="#/tabungan">Semua tujuan tabungan →</a></p>
    </section>
  </div>`;
}

export function viewBudget(state) {
  const m = state.month;
  const rows = state.cats.map((c) => {
    const planned = c.planned[m] || 0, spent = c.spent[m] || 0, rest = planned - spent;
    const p = pctOf(spent, planned);
    return `<tr><td>${c.name}</td>
      <td class="num"><input type="number" class="amt" data-cat="${c.id}" value="${planned}" min="0" step="50000" aria-label="Anggaran ${c.name}"></td>
      <td class="num">${fmtIDR(spent)}</td>
      <td class="num ${rest < 0 ? "out" : "in"}">${rest < 0 ? "−" + fmtIDR(-rest) : fmtIDR(rest)}</td>
      <td><div class="hbar-track slim"><div class="hbar-fill${spent > planned ? " over" : ""}" style="width:${Math.min(100, p)}%;background:${spent > planned ? "#D96C3F" : "#1E6B4A"}"></div></div><span class="muted">${p}%</span></td></tr>`;
  }).join("");
  const planned = monthPlanned(state, m), spent = monthSpent(state, m);
  const options = state.cats.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
  return `
  <section class="hero"><h1>Anggaran ${monthLabel(m)}</h1>
  <p class="lede">Ubah angka anggaran di kolom kedua — total dan sisa langsung berubah. Kategori baru bisa ditambahkan di bawah.</p></section>
  <section class="card">
  <table class="tbl"><thead><tr><th>Kategori</th><th class="num">Anggaran</th><th class="num">Terpakai</th><th class="num">Sisa</th><th>Kemajuan</th></tr></thead>
  <tbody>${rows}</tbody>
  <tfoot><tr><td><strong>Total</strong></td><td class="num"><strong>${fmtIDR(planned)}</strong></td><td class="num"><strong>${fmtIDR(spent)}</strong></td><td class="num"><strong>${fmtIDR(planned - spent)}</strong></td><td><strong>${pctOf(spent, planned)}% terpakai</strong></td></tr></tfoot></table>
  <p class="muted">Pemasukan bulan ini ${fmtIDR(monthIncome(state, m))}. Anggaran yang direncanakan ${fmtIDR(planned)}.</p>
  </section>
  <section class="card">
    <h2>Tambah kategori</h2>
    <form id="add-cat" class="formrow">
      <label>Nama <input type="text" id="cat-name" required maxlength="60" placeholder="cth: Langganan gym"></label>
      <label>Anggaran (Rp) <input type="number" id="cat-amount" required min="0" step="10000" value="200000"></label>
      <label>Kelompok <select id="cat-group"><option value="needs">Kebutuhan</option><option value="wants">Keinginan</option><option value="savings">Tabungan</option></select></label>
      <button type="submit">Tambah kategori</button>
    </form>
    <p><button id="reset-budget" type="button" class="ghost">Kembalikan ke contoh</button></p>
  </section>`;
}

export function viewTransactions(state) {
  const m = state.month;
  const q = (state.txQuery || "").toLowerCase();
  let list = state.txns.filter((t) => t.d.startsWith(m));
  if (state.txType && state.txType !== "all") {
    list = list.filter((t) => (state.txType === "in" ? t.amount > 0 : t.amount < 0));
  }
  if (state.txCat && state.txCat !== "all") list = list.filter((t) => t.cat === state.txCat);
  if (q) list = list.filter((t) => (t.note + " " + t.cat).toLowerCase().includes(q));
  const key = state.txSort.key, dir = state.txSort.dir;
  list = [...list].sort((a, b) => {
    let va = a[key], vb = b[key];
    if (typeof va === "string") { va = va.toLowerCase(); vb = String(vb).toLowerCase(); }
    return (va < vb ? -1 : va > vb ? 1 : 0) * dir;
  });
  const arrow = (k) => (state.txSort.key === k ? (dir === 1 ? " ▲" : " ▼") : "");
  const totalIn = list.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0);
  const totalOut = list.filter((t) => t.amount < 0).reduce((a, t) => a + t.amount, 0);
  const cats = [...new Set(state.txns.map((t) => t.cat))];
  const catOpts = `<option value="all">Semua kategori</option>` + cats.map((c) => `<option value="${c}"${state.txCat === c ? " selected" : ""}>${c}</option>`).join("");
  return `
  <section class="hero"><h1>Transaksi ${monthLabel(m)}</h1>
  <p class="lede">Cari, saring, dan urutkan semua transaksi bulan ini. Tambahkan transaksi baru lewat formulir di bawah.</p></section>
  <section class="card">
    <div class="formrow">
      <label>Cari <input type="search" id="tx-search" value="${state.txQuery || ""}" placeholder="cth: pasar, listrik"></label>
      <label>Jenis <select id="tx-type"><option value="all"${state.txType === "all" ? " selected" : ""}>Semua</option><option value="in"${state.txType === "in" ? " selected" : ""}>Pemasukan</option><option value="out"${state.txType === "out" ? " selected" : ""}>Pengeluaran</option></select></label>
      <label>Kategori <select id="tx-cat">${catOpts}</select></label>
    </div>
    <p class="muted">${list.length} transaksi · Pemasukan ${fmtIDR(totalIn)} · Pengeluaran ${fmtIDR(Math.abs(totalOut))}</p>
    <table class="tbl"><thead><tr>
      <th><button class="thbtn" data-sort="d">Tanggal${arrow("d")}</button></th>
      <th><button class="thbtn" data-sort="note">Keterangan${arrow("note")}</button></th>
      <th><button class="thbtn" data-sort="cat">Kategori${arrow("cat")}</button></th>
      <th class="num"><button class="thbtn" data-sort="amount">Jumlah${arrow("amount")}</button></th>
    </tr></thead><tbody>${txnRows(list)}</tbody></table>
  </section>
  <section class="card">
    <h2>Tambah transaksi</h2>
    <form id="add-tx" class="formrow">
      <label>Tanggal <input type="date" id="tx-date" required value="${m}-26"></label>
      <label>Keterangan <input type="text" id="tx-note" required maxlength="80" placeholder="cth: Belanja pasar"></label>
      <label>Kategori <select id="tx-newcat">${cats.map((c) => `<option>${c}</option>`).join("")}</select></label>
      <label>Jenis <select id="tx-kind"><option value="out">Pengeluaran</option><option value="in">Pemasukan</option></select></label>
      <label>Jumlah (Rp) <input type="number" id="tx-amount" required min="1000" step="1000" value="100000"></label>
      <button type="submit">Tambah transaksi</button>
    </form>
    <p class="muted">Transaksi baru langsung masuk tabel dan mengubah total di atas. Data hanya tersimpan selama halaman ini dibuka.</p>
  </section>`;
}

export function viewBills(state) {
  const sorted = [...state.bills].sort((a, b) => a.due - b.due);
  const unpaid = sorted.filter((b) => !b.paid);
  const unpaidTotal = unpaid.reduce((a, b) => a + b.amount, 0);
  const paidTotal = sorted.filter((b) => b.paid).reduce((a, b) => a + b.amount, 0);
  const next = unpaid[0];
  const rows = sorted.map((b) => `
    <tr class="${!b.paid && next === b ? "nextdue" : ""}">
      <td><label><input type="checkbox" class="bill-check" data-bill="${b.name}"${b.paid ? " checked" : ""}> ${b.paid ? "Lunas" : "Belum"}</label></td>
      <td>${b.name}</td><td class="num">${fmtIDR(b.amount)}</td><td class="num">Tgl ${b.due}</td>
      <td>${!b.paid && next === b ? "<strong>Jatuh tempo berikutnya</strong>" : ""}</td>
    </tr>`).join("");
  return `
  <section class="hero"><h1>Tagihan &amp; jadwal</h1>
  <p class="lede">Tagihan rutin keluarga setiap bulan. Centang saat sudah dibayar — total yang belum dibayar langsung berubah.</p></section>
  <section class="kpis">
    ${kpi("Belum dibayar", fmtIDR(unpaidTotal), unpaid.length + " tagihan")}
    ${kpi("Sudah dibayar", fmtIDR(paidTotal), (sorted.length - unpaid.length) + " tagihan")}
    ${kpi("Jatuh tempo berikutnya", next ? next.name : "—", next ? fmtIDR(next.amount) + " · tgl " + next.due : "Semua lunas")}
  </section>
  <section class="card">
  <table class="tbl"><thead><tr><th>Status</th><th>Tagihan</th><th class="num">Jumlah</th><th class="num">Jatuh tempo</th><th></th></tr></thead>
  <tbody>${rows}</tbody></table>
  <p class="muted">Total tagihan rutin ${fmtIDR(unpaidTotal + paidTotal)} per bulan. Tagihan yang dicentang dianggap sudah dibayar bulan ini.</p>
  </section>`;
}

export function viewGoals(state) {
  const cards = state.goals.map((g) => {
    const p = pctOf(g.saved, g.target);
    return `<section class="card"><h2>${g.name}</h2>
      <p>${fmtIDR(g.saved)} dari ${fmtIDR(g.target)} (${p}%)</p>
      <div class="hbar-track"><div class="hbar-fill" style="width:${Math.min(100, p)}%;background:#E9B44C"></div></div>
      <p class="muted">${g.note}. Kurang ${fmtIDR(Math.max(0, g.target - g.saved))} lagi.</p>
      <form class="formrow goal-add" data-goal="${g.id}">
        <label>Tambah (Rp) <input type="number" min="10000" step="10000" value="100000" required></label>
        <button type="submit">Tambah tabungan</button>
      </form></section>`;
  }).join("");
  const totalSaved = state.goals.reduce((a, g) => a + g.saved, 0);
  const totalTarget = state.goals.reduce((a, g) => a + g.target, 0);
  return `
  <section class="hero"><h1>Tabungan &amp; tujuan</h1>
  <p class="lede">Empat tujuan tabungan keluarga. Total terkumpul ${fmtIDR(totalSaved)} dari ${fmtIDR(totalTarget)} (${pctOf(totalSaved, totalTarget)}%). Tambahkan setoran lewat formulir di tiap kartu.</p></section>
  <div class="grid2">${cards}</div>`;
}

export function viewReport(state) {
  const m = state.month;
  const trend = DATA.trend;
  const labels = trend.map((t) => t.month.replace(" 2026", ""));
  const line = lineChart([
    { name: "Pemasukan", color: "#1E6B4A", values: trend.map((t) => t.income) },
    { name: "Pengeluaran", color: "#D96C3F", values: trend.map((t) => t.spending) },
  ], labels, { format: (v) => fmtJt(v) });
  const donutParts = state.cats.filter((c) => c.id !== "tabungan").map((c, i) => ({
    label: c.name, value: c.spent[m] || 0,
    color: ["#1E6B4A", "#D96C3F", "#E9B44C", "#2E7D9E", "#7A5C9E", "#4E9A51", "#B07D2B"][i % 7],
  }));
  const rows = DATA.months.map((mo) => {
    const inc = monthIncome(state, mo.id), sp = monthSpent(state, mo.id), sv = monthSavings(state, mo.id);
    return `<tr><td>${mo.label}</td><td class="num">${fmtIDR(inc)}</td><td class="num">${fmtIDR(sp)}</td><td class="num">${fmtIDR(sv)}</td><td class="num">${fmtIDR(inc - sp)}</td><td class="num">${pctOf(sv, inc)}%</td></tr>`;
  }).join("");
  const over = state.cats.filter((c) => (c.spent[m] || 0) > (c.planned[m] || 0));
  const biggest = [...state.cats].sort((a, b) => (b.spent[m] || 0) - (a.spent[m] || 0))[0];
  const prev = DATA.months[DATA.months.indexOf(DATA.months.find((x) => x.id === m)) - 1];
  const prevSpent = prev ? monthSpent(state, prev.id) : null;
  const delta = prevSpent !== null ? monthSpent(state, m) - prevSpent : 0;
  const insights = [
    `Kategori terbesar ${monthLabel(m)} adalah ${biggest.name} (${fmtIDR(biggest.spent[m] || 0)}).`,
    over.length ? `Melebihi anggaran: ${over.map((c) => c.name + " (" + fmtIDR((c.spent[m] || 0) - (c.planned[m] || 0)) + ")").join(", ")}.` : "Tidak ada kategori yang melebihi anggaran bulan ini.",
    prev ? `Pengeluaran ${delta >= 0 ? "naik" : "turun"} ${fmtIDR(Math.abs(delta))} dibanding ${monthLabel(prev.id)}.` : "Bulan pertama dalam data contoh.",
    `Tingkat tabungan ${monthLabel(m)}: ${pctOf(monthSavings(state, m), monthIncome(state, m))}% dari pemasukan.`,
  ];
  return `
  <section class="hero"><h1>Laporan ${monthLabel(m)}</h1>
  <p class="lede">Tren enam bulan terakhir, pembagian pengeluaran bulan ini, dan perbandingan antar bulan.</p></section>
  <div class="grid2">
    <section class="card wide"><h2>Tren pemasukan vs pengeluaran (Rp jt)</h2>${line}</section>
    <section class="card"><h2>Ke mana uang pergi — ${monthLabel(m)}</h2>
      ${donut(donutParts, { size: 220, center: fmtJt(monthSpent(state, m) / 1e6), centerSub: "terpakai" })}
    </section>
  </div>
  <section class="card"><h2>Perbandingan bulanan</h2>
  <table class="tbl"><thead><tr><th>Bulan</th><th class="num">Pemasukan</th><th class="num">Pengeluaran</th><th class="num">Tabungan</th><th class="num">Sisa</th><th class="num">Tingkat tabungan</th></tr></thead>
  <tbody>${rows}</tbody></table></section>
  <section class="card"><h2>Yang terlihat dari data</h2>
  <ul>${insights.map((s) => `<li>${s}</li>`).join("")}</ul></section>`;
}

export function viewGuide(state) {
  const m = state.month;
  const needs = groupSpent(state, m, "needs");
  const wants = groupSpent(state, m, "wants");
  const saved = monthSavings(state, m);
  const total = needs + wants + saved || 1;
  const accs = DATA.definitions.map((d, i) => `
    <div class="acc"><button class="acc-btn" data-acc="${i}" aria-expanded="false">${d.term}</button>
    <div class="acc-body" hidden>${d.def}</div></div>`).join("");
  return `
  <section class="hero"><h1>Panduan anggaran keluarga</h1>
  <p class="lede">Cara sederhana mengatur uang bulanan: bagi penghasilan sebelum dibelanjakan, bukan sesudahnya.</p></section>
  <section class="card"><h2>Metode 50/30/20</h2>
  <p>Aturan bagi sederhana: <strong>50%</strong> penghasilan untuk kebutuhan, <strong>30%</strong> untuk keinginan, <strong>20%</strong> untuk tabungan dan pelunasan utang.</p>
  <p>Posisi keluarga contoh pada ${monthLabel(m)}: kebutuhan ${fmtIDR(needs)} (${pctOf(needs, total)}%), keinginan ${fmtIDR(wants)} (${pctOf(wants, total)}%), tabungan ${fmtIDR(saved)} (${pctOf(saved, total)}%). Keluarga contoh ini masih di atas 50% kebutuhan — wajar untuk keluarga dengan anak sekolah di kota besar; yang penting angkanya terlihat dan disengaja, bukan bocor diam-diam.</p>
  <p><a href="#/anggaran">Sesuaikan anggaran keluarga contoh →</a></p></section>
  <section class="card"><h2>Istilah yang perlu diketahui</h2>${accs}</section>
  <section class="card"><h2>Lima kebiasaan yang menolong</h2>
  <ol>${DATA.tips.map((t) => `<li>${t}</li>`).join("")}</ol></section>`;
}

// Attach a page's controls after its HTML is in the document.
// rerender() re-renders the current page (used after any live change).
export function wire(page, state, rerender) {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  if (page === "anggaran") {
    $$(".amt").forEach((input) => input.addEventListener("change", () => {
      const cat = state.cats.find((c) => c.id === input.dataset.cat);
      if (cat) { cat.planned[state.month] = Math.max(0, Math.round(Number(input.value) || 0)); rerender(); }
    }));
    $("#add-cat")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const name = $("#cat-name").value.trim();
      const amount = Math.max(0, Math.round(Number($("#cat-amount").value) || 0));
      const group = $("#cat-group").value;
      if (!name) return;
      const id = "cat-" + Date.now().toString(36);
      const planned = {}, spent = {};
      DATA.months.forEach((mo) => { planned[mo.id] = mo.id === state.month ? amount : 0; spent[mo.id] = 0; });
      state.cats.push({ id, name, group, planned, spent });
      rerender();
    });
    $("#reset-budget")?.addEventListener("click", () => {
      state.cats = JSON.parse(JSON.stringify(DATA.categories));
      rerender();
    });
  }
  if (page === "transaksi") {
    $("#tx-search")?.addEventListener("input", (ev) => { state.txQuery = ev.target.value; rerender(false); });
    $("#tx-type")?.addEventListener("change", (ev) => { state.txType = ev.target.value; rerender(); });
    $("#tx-cat")?.addEventListener("change", (ev) => { state.txCat = ev.target.value; rerender(); });
    $$(".thbtn").forEach((btn) => btn.addEventListener("click", () => {
      const k = btn.dataset.sort;
      if (state.txSort.key === k) state.txSort.dir *= -1;
      else state.txSort = { key: k, dir: 1 };
      rerender();
    }));
    $("#add-tx")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const kind = $("#tx-kind").value;
      const amount = Math.max(0, Math.round(Number($("#tx-amount").value) || 0));
      state.txns.push({
        d: $("#tx-date").value || state.month + "-01",
        note: $("#tx-note").value.trim() || "Transaksi",
        cat: $("#tx-newcat").value,
        amount: kind === "in" ? amount : -amount,
      });
      rerender();
    });
  }
  if (page === "tagihan") {
    $$(".bill-check").forEach((cb) => cb.addEventListener("change", () => {
      const bill = state.bills.find((b) => b.name === cb.dataset.bill);
      if (bill) { bill.paid = cb.checked; rerender(); }
    }));
  }
  if (page === "tabungan") {
    $$(".goal-add").forEach((form) => form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const goal = state.goals.find((g) => g.id === form.dataset.goal);
      const input = form.querySelector("input");
      const add = Math.max(0, Math.round(Number(input.value) || 0));
      if (goal && add > 0) { goal.saved += add; rerender(); }
    }));
  }
  if (page === "panduan") {
    $$(".acc-btn").forEach((btn) => btn.addEventListener("click", () => {
      const body = btn.nextElementSibling;
      const open = body.hidden;
      body.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
    }));
  }
}
