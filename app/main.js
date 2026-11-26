// DompetKeluarga — hash router + in-memory state.
// State is seeded from DATA on every load, so the site is identical on
// every fresh visit; edits live only while the page is open.
import { DATA } from "./data.js";
import {
  viewHome, viewBudget, viewTransactions, viewBills, viewGoals,
  viewReport, viewGuide, wire, monthLabel,
} from "./views.js";

const state = {
  month: "2026-11",
  cats: JSON.parse(JSON.stringify(DATA.categories)),
  bills: JSON.parse(JSON.stringify(DATA.bills)),
  goals: JSON.parse(JSON.stringify(DATA.goals)),
  txns: JSON.parse(JSON.stringify(DATA.transactions)),
  txQuery: "",
  txType: "all",
  txCat: "all",
  txSort: { key: "d", dir: -1 },
};

const ROUTES = {
  "": { title: "Beranda", render: viewHome },
  anggaran: { title: "Anggaran", render: viewBudget },
  transaksi: { title: "Transaksi", render: viewTransactions },
  tagihan: { title: "Tagihan", render: viewBills },
  tabungan: { title: "Tabungan", render: viewGoals },
  laporan: { title: "Laporan", render: viewReport },
  panduan: { title: "Panduan", render: viewGuide },
};

const NAV = [
  ["", "Beranda"],
  ["anggaran", "Anggaran"],
  ["transaksi", "Transaksi"],
  ["tagihan", "Tagihan"],
  ["tabungan", "Tabungan"],
  ["laporan", "Laporan"],
  ["panduan", "Panduan"],
];

function currentPage() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return ROUTES[hash] ? hash : "";
}

function render(preserveSearch = false) {
  const page = currentPage();
  const view = document.getElementById("view");
  const savedFocus = preserveSearch ? document.activeElement?.id : null;
  const savedValue = preserveSearch && savedFocus ? document.activeElement.value : null;
  view.innerHTML = ROUTES[page].render(state);
  document.title = `DompetKeluarga — ${ROUTES[page].title}`;
  document.querySelectorAll("#nav a").forEach((a) => {
    const href = a.getAttribute("href").replace(/^#\/?/, "");
    a.classList.toggle("active", href === page);
    if (href === page) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const sel = document.getElementById("month-select");
  if (sel) sel.value = state.month;
  wire(page, state, (keep) => render(keep));
  if (savedFocus) {
    const el = document.getElementById(savedFocus);
    if (el) {
      el.focus();
      if (savedValue !== null) el.value = savedValue;
      if (el.setSelectionRange) { try { el.setSelectionRange(el.value.length, el.value.length); } catch { /* ignore */ } }
    }
  }
  window.__shotReady = true;
}

function buildNav() {
  const nav = document.getElementById("nav");
  nav.innerHTML = NAV.map(([slug, label]) =>
    `<a href="#/${slug}">${label}</a>`).join("");
  const sel = document.getElementById("month-select");
  DATA.months.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = monthLabel(m.id);
    sel.appendChild(opt);
  });
  sel.value = state.month;
  sel.addEventListener("change", () => {
    state.month = sel.value;
    render();
  });
}

buildNav();
window.addEventListener("hashchange", () => {
  window.scrollTo(0, 0);
  render();
});
render();
