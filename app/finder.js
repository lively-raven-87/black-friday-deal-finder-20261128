/* PriceWatch finder: search, filters, sorting, deal pages.
   Classic script; everything comes from deals.js, nothing is fetched. */
(function () {
  "use strict";

  var DEALS = window.PRICEWATCH_DEALS || [];
  var CHECKED = window.PRICEWATCH_CHECKED || "";

  var board = document.getElementById("board");
  var detail = document.getElementById("detail");
  var tally = document.getElementById("tally");
  var countline = document.getElementById("countline");
  var qInput = document.getElementById("q");
  var areaSel = document.getElementById("area");
  var shopSel = document.getElementById("shop");
  var minoffSel = document.getElementById("minoff");
  var sortSel = document.getElementById("sort");

  function dollars(n) {
    return "$" + n.toFixed(2).replace(/\.00$/, "");
  }

  function pctOff(d) {
    return Math.round((1 - d.now / d.before) * 100);
  }

  function saved(d) {
    return d.before - d.now;
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function unique(key) {
    var seen = {}, out = [];
    DEALS.forEach(function (d) {
      if (!seen[d[key]]) { seen[d[key]] = true; out.push(d[key]); }
    });
    return out.sort();
  }

  function fillSelect(sel, values) {
    values.forEach(function (v) {
      var o = document.createElement("option");
      o.value = v; o.textContent = v;
      sel.appendChild(o);
    });
  }

  function readRoute() {
    var h = window.location.hash || "#/";
    var parts = h.slice(2).split("/");
    if (parts[0] === "deal" && parts[1]) return { view: "deal", code: parts[1] };
    if (parts[0] === "area" && parts[1]) return { view: "area", area: decodeURIComponent(parts[1]) };
    return { view: "list" };
  }

  function applyFilters(list) {
    var q = qInput.value.trim().toLowerCase();
    var area = areaSel.value, shop = shopSel.value;
    var min = parseInt(minoffSel.value, 10) || 0;
    var route = readRoute();
    if (route.view === "area") area = route.area;
    return list.filter(function (d) {
      if (area && d.area !== area) return false;
      if (shop && d.shop !== shop) return false;
      if (pctOff(d) < min) return false;
      if (q) {
        var hay = (d.title + " " + d.shop + " " + d.area).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function applySort(list) {
    var mode = sortSel.value;
    return list.slice().sort(function (a, b) {
      if (mode === "saved") return saved(b) - saved(a);
      if (mode === "price") return a.now - b.now;
      if (mode === "az") return a.title.localeCompare(b.title);
      return pctOff(b) - pctOff(a);
    });
  }

  function markClass(mark) {
    if (mark === "NEW LOW") return "mark-new";
    if (mark === "ROUTINE PRICE") return "mark-flat";
    if (mark === "FAIR CUT") return "mark-fair";
    return "mark-strong";
  }

  function cardHtml(d) {
    return '<article class="card">' +
      '<div class="card-top"><span class="mark ' + markClass(d.mark) + '">' + esc(d.mark) + '</span>' +
      '<span class="pct">-' + pctOff(d) + '%</span></div>' +
      '<h2><a href="#/deal/' + d.code + '">' + esc(d.title) + '</a></h2>' +
      '<p class="shop">' + esc(d.shop) + ' &middot; ' + esc(d.area) + '</p>' +
      '<p class="prices"><span class="now">' + dollars(d.now) + '</span> ' +
      '<span class="before">' + dollars(d.before) + '</span> ' +
      '<span class="save">save ' + dollars(saved(d)) + '</span></p>' +
      '<p class="proof">Checked ' + esc(CHECKED) + ' &middot; via ' + esc(d.via) + '</p>' +
      '<p class="actions"><a class="store" href="' + esc(d.link) + '" target="_blank" rel="noopener">See it at ' + esc(d.shop) + ' &rarr;</a></p>' +
      '</article>';
  }

  function renderList() {
    detail.hidden = true;
    detail.innerHTML = "";
    board.hidden = false;
    var shown = applySort(applyFilters(DEALS));
    countline.textContent = "Showing " + shown.length + " of " + DEALS.length + " deals";
    board.innerHTML = shown.length
      ? shown.map(cardHtml).join("")
      : '<p class="empty">No deals match those filters. Clear the search or lower the discount.</p>';
  }

  function renderDetail(code) {
    var d = null;
    DEALS.forEach(function (x) { if (x.code === code) d = x; });
    board.hidden = true;
    detail.hidden = false;
    if (!d) {
      detail.innerHTML = '<p class="empty">No such deal. <a href="#/">Back to all deals</a>.</p>';
      return;
    }
    var note = d.note ? '<p class="note">' + esc(d.note) + '</p>' : "";
    detail.innerHTML =
      '<p class="back"><a href="#/">&larr; All deals</a></p>' +
      '<h2>' + esc(d.title) + '</h2>' +
      '<p class="shop">' + esc(d.shop) + ' &middot; ' + esc(d.area) + ' &middot; ' +
      '<span class="mark ' + markClass(d.mark) + '">' + esc(d.mark) + '</span></p>' +
      '<p class="bigprices"><span class="now">' + dollars(d.now) + '</span> ' +
      '<span class="before">' + dollars(d.before) + '</span></p>' +
      '<p class="save-line">You save ' + dollars(saved(d)) + ' (' + pctOff(d) + '% off the list price).</p>' +
      note +
      '<p class="proof">Price checked ' + esc(CHECKED) + '. Source: <a href="' + esc(d.viaUrl) +
      '" target="_blank" rel="noopener">' + esc(d.via) + '</a>.</p>' +
      '<p class="actions"><a class="store" href="' + esc(d.link) +
      '" target="_blank" rel="noopener">Buy it at ' + esc(d.shop) + ' &rarr;</a></p>';
  }

  function renderTally() {
    var total = 0, lows = 0;
    DEALS.forEach(function (d) {
      total += saved(d);
      if (d.mark === "NEW LOW") lows += 1;
    });
    var shops = unique("shop").length, areas = unique("area").length;
    tally.innerHTML =
      '<div><strong>' + DEALS.length + '</strong><span>deals checked</span></div>' +
      '<div><strong>' + dollars(total) + '</strong><span>total savings</span></div>' +
      '<div><strong>' + lows + '</strong><span>at a new low</span></div>' +
      '<div><strong>' + shops + '</strong><span>stores &middot; ' + areas + ' departments</span></div>';
  }

  function render() {
    var route = readRoute();
    if (route.view === "deal") renderDetail(route.code);
    else renderList();
  }

  [qInput, areaSel, shopSel, minoffSel, sortSel].forEach(function (el) {
    el.addEventListener("input", renderList);
    el.addEventListener("change", renderList);
  });
  window.addEventListener("hashchange", render);

  fillSelect(areaSel, unique("area"));
  fillSelect(shopSel, unique("shop"));
  renderTally();
  render();
})();
