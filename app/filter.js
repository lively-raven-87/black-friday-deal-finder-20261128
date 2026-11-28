// Pure filtering and sorting for the board: no DOM here, so the same rules
// can be tested without a browser. Classic script (no modules) so the page
// renders from a file:// URL too.

function pctOff(d) {
  return Math.round((1 - d.sale / d.list) * 100);
}

function saved(d) {
  return +(d.list - d.sale).toFixed(2);
}

function signalLabel(signal) {
  return { "new-low": "NEW LOW", strong: "STRONG DEAL", routine: "ROUTINE" }[signal] ?? String(signal).toUpperCase();
}

function matchDeal(d, query) {
  const q = query.trim().toLowerCase();
  if (q === "") return true;
  return `${d.name} ${d.store} ${d.category} ${d.signal}`.toLowerCase().includes(q);
}

function applyFilters(deals, { q = "", category = "all", store = "all", minOff = 0 } = {}) {
  return deals.filter(
    (d) =>
      matchDeal(d, q) &&
      (category === "all" || d.category === category) &&
      (store === "all" || d.store === store) &&
      pctOff(d) >= minOff,
  );
}

function sortDeals(deals, key = "discount") {
  const ranked = [...deals];
  const signalRank = { "new-low": 0, strong: 1, routine: 2 };
  switch (key) {
    case "price":
      return ranked.sort((a, b) => a.sale - b.sale);
    case "saving":
      return ranked.sort((a, b) => saved(b) - saved(a));
    case "newlow":
      return ranked.sort((a, b) => signalRank[a.signal] - signalRank[b.signal] || pctOff(b) - pctOff(a));
    default:
      return ranked.sort((a, b) => pctOff(b) - pctOff(a));
  }
}

function categoriesOf(deals) {
  return [...new Set(deals.map((d) => d.category))].sort();
}

function storesOf(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}
