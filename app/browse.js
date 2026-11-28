// Renders DealHawk: the board (#/) and one deal (#/deal/<id>). Reads its
// starting filters from the hash, so a link can open a pre-filtered board
// (and a screenshot can show a filter working). Classic script: DEALS and the
// filter helpers come from the two classic scripts loaded before this one,
// which keeps the page working from a file:// URL where modules are blocked.

const board = document.getElementById("board");
const statLine = document.getElementById("statline");

const money = (n) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const stamp = (iso) =>
  new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";

function readHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, query] = raw.split("?");
  const params = new URLSearchParams(query ?? "");
  return {
    path,
    q: params.get("q") ?? "",
    category: params.get("cat") ?? "all",
    store: params.get("store") ?? "all",
    minOff: Number(params.get("off") ?? 0),
    sort: params.get("sort") ?? "discount",
  };
}

function stateToHash(s) {
  const p = new URLSearchParams();
  if (s.q) p.set("q", s.q);
  if (s.category !== "all") p.set("cat", s.category);
  if (s.store !== "all") p.set("store", s.store);
  if (s.minOff) p.set("off", String(s.minOff));
  if (s.sort !== "discount") p.set("sort", s.sort);
  const qs = p.toString();
  return "#/" + (qs ? "?" + qs : "");
}

function card(d) {
  return `<article class="card signal-${d.signal}">
    <div class="card-top"><span class="store">${esc(d.store)}</span><span class="cat">${esc(d.category)}</span></div>
    <h3><a href="#/deal/${encodeURIComponent(d.id)}">${esc(d.name)}</a></h3>
    <p class="price">${money(d.sale)} <s>${money(d.list)}</s> <b class="off">−${pctOff(d)}%</b></p>
    <p class="save">You save ${money(saved(d))}</p>
    <p class="verdict"><span class="chip">${signalLabel(d.signal)}</span> ${esc(d.why)}</p>
    <p class="checked">Checked ${stamp(d.checked)} · ${esc(d.source)}</p>
    <p class="go"><a href="${esc(d.link)}" target="_blank" rel="noopener">View at ${esc(d.store)} →</a></p>
  </article>`;
}

function renderBoard(s) {
  const found = sortDeals(applyFilters(DEALS, s), s.sort);
  const best = DEALS.reduce((m, d) => Math.max(m, pctOff(d)), 0);
  const lows = DEALS.filter((d) => d.signal === "new-low").length;
  statLine.textContent = `${DEALS.length} deals · ${storesOf(DEALS).length} stores · up to ${best}% off · ${lows} new lows`;
  board.innerHTML =
    `<p class="count">${found.length} of ${DEALS.length} deals shown</p>` +
    (found.length
      ? `<div class="grid">${found.map(card).join("")}</div>`
      : `<p class="empty">No deal matches those filters. <a href="#/">Clear the filters</a>.</p>`);
}

function renderDeal(d) {
  document.title = `${d.name} | DealHawk`;
  board.innerHTML = `<p class="back"><a href="#/">← All deals</a></p>
  <article class="detail signal-${d.signal}">
    <div class="card-top"><span class="store">${esc(d.store)}</span><span class="cat">${esc(d.category)}</span></div>
    <h2>${esc(d.name)}</h2>
    <p class="price big">${money(d.sale)} <s>${money(d.list)}</s> <b class="off">−${pctOff(d)}%</b></p>
    <p class="save">You save ${money(saved(d))} off the usual price.</p>
    <p class="verdict"><span class="chip">${signalLabel(d.signal)}</span> ${esc(d.why)}</p>
    <dl>
      <dt>Store</dt><dd>${esc(d.store)}</dd>
      <dt>Category</dt><dd>${esc(d.category)}</dd>
      <dt>Checked</dt><dd>${stamp(d.checked)}</dd>
      <dt>Read in</dt><dd>${esc(d.source)}</dd>
    </dl>
    <p class="go"><a href="${esc(d.link)}" target="_blank" rel="noopener">View at ${esc(d.store)} →</a></p>
    <p class="note">How we checked: the price above is the one the named source showed when we read it. Prices move fast on Black Friday — check the live price at the store before you buy.</p>
  </article>`;
}

function render() {
  window.__shotReady = false;
  const s = readHash();
  const dealMatch = s.path.match(/^deal\/([^/?]+)/);
  const found = dealMatch ? DEALS.find((d) => d.id === decodeURIComponent(dealMatch[1])) : null;
  if (dealMatch) {
    document.title = found ? `${found.name} | DealHawk` : "Not found | DealHawk";
    if (found) renderDeal(found);
    else board.innerHTML = `<h2>Not found</h2><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
  } else {
    document.title = "DealHawk — Black Friday 2026";
    const q = document.getElementById("q");
    if (q) q.value = s.q;
    const cat = document.getElementById("cat");
    if (cat) cat.value = s.category;
    const store = document.getElementById("store");
    if (store) store.value = s.store;
    const off = document.getElementById("off");
    if (off) off.value = String(s.minOff);
    const sort = document.getElementById("sort");
    if (sort) sort.value = s.sort;
    renderBoard(s);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function wireToolbar() {
  const read = () => ({
    q: document.getElementById("q").value,
    category: document.getElementById("cat").value,
    store: document.getElementById("store").value,
    minOff: Number(document.getElementById("off").value),
    sort: document.getElementById("sort").value,
  });
  const go = () => {
    const h = stateToHash(read());
    if (location.hash !== h) location.hash = h;
    else render();
  };
  for (const id of ["q", "cat", "store", "off", "sort"]) {
    const el = document.getElementById(id);
    el.addEventListener(id === "q" ? "input" : "change", go);
  }
}

function fillSelects() {
  const cat = document.getElementById("cat");
  for (const c of categoriesOf(DEALS)) {
    const o = document.createElement("option");
    o.value = c;
    o.textContent = c;
    cat.appendChild(o);
  }
  const store = document.getElementById("store");
  for (const s of storesOf(DEALS)) {
    const o = document.createElement("option");
    o.value = s;
    o.textContent = s;
    store.appendChild(o);
  }
}

fillSelects();
wireToolbar();
window.addEventListener("hashchange", render);
render();
