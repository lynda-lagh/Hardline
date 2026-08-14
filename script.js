const filters = document.getElementById("filters");
const gallery = document.getElementById("gallery");

const themeToggle = document.getElementById("theme-toggle");

function updateThemeButton() {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  themeToggle.textContent = dark ? "Light mode" : "Dark mode";
}

themeToggle.addEventListener("click", () => {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  if (dark) document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", "dark");
  try { localStorage.setItem("galleryTheme", dark ? "light" : "dark"); } catch (e) {}
  updateThemeButton();
});

updateThemeButton();

const items = GalleryStore.getAll();

let activeCategory = "all";
let sortBy = "newest";

const BUY_COUNT_KEY = "galleryBuyCounts";

function loadBuyCounts() {
  try { return JSON.parse(localStorage.getItem(BUY_COUNT_KEY)) || {}; } catch (e) { return {}; }
}

let buyCounts = loadBuyCounts();

function recordBuy(id) {
  if (!id) return;
  buyCounts[id] = (buyCounts[id] || 0) + 1;
  try { localStorage.setItem(BUY_COUNT_KEY, JSON.stringify(buyCounts)); } catch (e) {}
}

init();

async function init() {
  applySiteSettings();
  items.forEach((item, index) => {
    if (!item.id) item.id = makeId(item.name, index);
  });
  renderFilters();
  renderGallery();

  const fresh = await GalleryStore.primeFromServer();
  if (fresh) {
    items.length = 0;
    items.push.apply(items, GalleryStore.getAll());
    items.forEach((item, index) => {
      if (!item.id) item.id = makeId(item.name, index);
    });
    applySiteSettings();
    renderFilters();
    renderGallery();
  }
}

function priceNumber(item) {
  return parseInt(String(item.price || "").replace(/[^\d]/g, ""), 10) || 0;
}

function sortedItems() {
  const list = (activeCategory === "all" ? items.slice() : items.filter((i) => i.category === activeCategory));
  if (sortBy === "newest") list.reverse();
  else if (sortBy === "price-low") list.sort((a, b) => priceNumber(a) - priceNumber(b));
  else if (sortBy === "price-high") list.sort((a, b) => priceNumber(b) - priceNumber(a));
  else if (sortBy === "bought") list.sort((a, b) => (buyCounts[b.id] || 0) - (buyCounts[a.id] || 0));
  return list;
}

const sortSelect = document.getElementById("sort-select");
sortSelect.addEventListener("change", () => {
  sortBy = sortSelect.value;
  renderGallery();
});

function applySiteSettings() {
  const s = GalleryStore.getSettings();
  document.getElementById("site-name").textContent = s.siteName || "My Gallery";
  const slogan = document.getElementById("site-slogan");
  if (s.slogan) slogan.textContent = s.slogan;
  else slogan.style.display = "none";
  const logo = document.getElementById("logo");
  if (s.logo) {
    logo.src = s.logo;
    logo.hidden = false;
  }
}

function makeId(name, index) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "item-" + index;
}

function absoluteUrl(src) {
  if (/^https?:\/\//.test(src)) return src;
  return new URL(src, window.location.origin).href;
}

let currentBuyItem = null;
let currentPayMethod = null;

function buyItem(item) {
  currentBuyItem = item;
  recordBuy(item.id);
  const settings = GalleryStore.getSettings();
  const img = absoluteUrl(item.image);
  document.getElementById("buy-img").src = img;
  document.getElementById("buy-name").textContent = item.name;
  document.getElementById("buy-price").textContent = item.price;
  document.getElementById("buy-img-d2").src = img;
  document.getElementById("buy-name-d2").textContent = item.name;
  document.getElementById("buy-price-d2").textContent = item.price;
  renderBuyOptions(settings);
  document.getElementById("buy-screen-options").hidden = false;
  document.getElementById("buy-screen-details").hidden = true;
  document.getElementById("buy-modal").hidden = false;
}

function renderBuyOptions(settings) {
  const box = document.getElementById("buy-options");
  box.innerHTML = "";
  const enabled = PAYMENT_METHODS.filter((m) => settings.paymentMethods[m.id] && settings.paymentMethods[m.id].enabled);

  if (enabled.length === 0) {
    const note = document.createElement("p");
    note.className = "hint";
    note.style.color = "var(--muted)";
    note.textContent = "No payment methods enabled yet.";
    box.appendChild(note);
    return;
  }

  enabled.forEach((m) => {
    const btn = document.createElement("button");
    btn.className = "modal-opt pay";
    btn.style.setProperty("--pm-color", m.color);

    const badge = document.createElement("span");
    badge.className = "opt-badge";
    badge.style.background = m.color;
    badge.textContent = m.badge;

    const text = document.createElement("span");
    text.className = "opt-text";
    const strong = document.createElement("strong");
    strong.textContent = "Pay with " + m.label;
    const small = document.createElement("small");
    small.textContent = m.short;
    text.appendChild(strong);
    text.appendChild(small);

    btn.appendChild(badge);
    btn.appendChild(text);
    btn.addEventListener("click", () => openPayDetails(m));
    box.appendChild(btn);
  });

  // Discord stays as the ordering option.
  const dBtn = document.createElement("button");
  dBtn.className = "modal-opt discord";
  const dBadge = document.createElement("span");
  dBadge.className = "opt-badge";
  dBadge.style.background = "#5865f2";
  dBadge.textContent = "D";
  const dText = document.createElement("span");
  dText.className = "opt-text";
  const dStrong = document.createElement("strong");
  dStrong.textContent = "Order on Discord";
  const dSmall = document.createElement("small");
  dSmall.textContent = "Message us on our channel";
  dText.appendChild(dStrong);
  dText.appendChild(dSmall);
  dBtn.appendChild(dBadge);
  dBtn.appendChild(dText);
  dBtn.addEventListener("click", () => {
    closeBuyModal();
    orderOnDiscord(currentBuyItem);
  });
  box.appendChild(dBtn);
}

function openPayDetails(m) {
  currentPayMethod = m;
  const settings = GalleryStore.getSettings();
  const values = (settings.paymentMethods[m.id] && settings.paymentMethods[m.id].values) || {};

  document.getElementById("buy-details-title").textContent = "Pay with " + m.label;

  const body = document.getElementById("buy-details-body");
  body.innerHTML = "";

  m.fields.forEach((f) => {
    const val = (values[f.key] || "").trim();
    const block = document.createElement("div");
    block.className = "pay-block";
    const label = document.createElement("label");
    label.textContent = f.label + ":";
    const value = document.createElement("div");
    value.className = "pay-value";
    value.textContent = val || "Not set yet";
    block.appendChild(label);
    block.appendChild(value);
    if (val) {
      const copy = document.createElement("button");
      copy.className = "copy-btn";
      copy.textContent = "Copy";
      copy.addEventListener("click", () => copyText(val, copy));
      block.appendChild(copy);
    }
    body.appendChild(block);
  });

  document.getElementById("buy-screen-options").hidden = true;
  document.getElementById("buy-screen-details").hidden = false;
}

function closeBuyModal() {
  document.getElementById("buy-modal").hidden = true;
}

function copyText(text, btn) {
  const done = function () {
    if (btn) {
      const old = btn.textContent;
      btn.textContent = "Copied!";
      btn.classList.add("copied");
      setTimeout(function () {
        btn.textContent = old;
        btn.classList.remove("copied");
      }, 1500);
    }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => {});
  } else {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) {}
    document.body.removeChild(ta);
  }
}

document.getElementById("buy-close").addEventListener("click", closeBuyModal);
document.getElementById("buy-modal").addEventListener("click", (e) => {
  if (e.target.id === "buy-modal") closeBuyModal();
});

document.getElementById("buy-back").addEventListener("click", () => {
  document.getElementById("buy-screen-options").hidden = false;
  document.getElementById("buy-screen-details").hidden = true;
});

async function orderOnDiscord(item) {
  const settings = GalleryStore.getSettings();

  const payload = {
    username: "My Gallery",
    embeds: [
      {
        title: item.name,
        color: 0x2563eb,
        description: "Price: **" + item.price + "**\nID: `" + item.id + "`",
        thumbnail: { url: absoluteUrl(item.image) }
      }
    ]
  };

  // Post the item to the channel (only if the webhook is configured).
  if (settings.webhookUrl && !settings.webhookUrl.startsWith("PASTE_")) {
    try {
      await fetch(settings.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      console.error("Failed to post to Discord:", e);
    }
  }

  // Always open Discord when the link is set.
  if (settings.channelLink && !settings.channelLink.startsWith("PASTE_")) {
    window.open(settings.channelLink, "_blank");
  } else {
    alert("Discord link not set yet. Set it in the admin (Buy Button Settings).");
  }
}

function getCategories() {
  const set = new Set(items.map((item) => item.category));
  return ["all", ...set];
}

function renderFilters() {
  filters.innerHTML = "";
  getCategories().forEach((category) => {
    const button = document.createElement("button");
    button.textContent =
      category === "all" ? "All" : category.charAt(0).toUpperCase() + category.slice(1);
    if (category === activeCategory) button.classList.add("active");
    button.addEventListener("click", () => {
      activeCategory = category;
      renderFilters();
      renderGallery();
    });
    filters.appendChild(button);
  });
}

function renderGallery() {
  gallery.innerHTML = "";
  const visible = sortedItems();

  if (visible.length === 0) {
    const empty = document.createElement("p");
    empty.id = "empty";
    empty.textContent = "No items in this category yet.";
    gallery.appendChild(empty);
    return;
  }

  visible.forEach((item) => {
    const sold = item.status === "sold";
    const card = document.createElement("div");
    card.className = "card" + (sold ? " sold" : "");

    const wrap = document.createElement("div");
    wrap.className = "img-wrap";

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.name;
    img.loading = "lazy";
    if (sold) img.classList.add("sold-dim");
    wrap.appendChild(img);

    if (item.discount) {
      const sale = document.createElement("span");
      sale.className = "badge sale";
      sale.textContent = "SALE -" + item.discount + "%";
      wrap.appendChild(sale);
    }

    if (item.status === "new") {
      const nb = document.createElement("span");
      nb.className = "badge new";
      nb.textContent = "NEW";
      wrap.appendChild(nb);
    }

    if (sold) {
      const sb = document.createElement("span");
      sb.className = "badge sold";
      sb.textContent = "SOLD OUT";
      wrap.appendChild(sb);
    }

    const info = document.createElement("div");
    info.className = "info";

    const name = document.createElement("div");
    name.className = "name";
    name.textContent = item.name;

    const priceRow = document.createElement("div");
    priceRow.className = "price-row";
    if (item.oldPrice) {
      const old = document.createElement("span");
      old.className = "price old";
      old.textContent = item.oldPrice;
      priceRow.appendChild(old);
    }
    const price = document.createElement("span");
    price.className = "price";
    price.textContent = item.price;
    priceRow.appendChild(price);

    const tag = document.createElement("span");
    tag.className = "category-tag";
    tag.textContent = item.category;

    const buyBtn = document.createElement("button");
    if (sold) {
      buyBtn.className = "buy-btn sold-btn";
      buyBtn.textContent = "Sold Out";
      buyBtn.disabled = true;
    } else {
      buyBtn.className = "buy-btn";
      buyBtn.textContent = "Buy";
      buyBtn.addEventListener("click", () => buyItem(item));
    }

    info.appendChild(name);
    info.appendChild(priceRow);
    info.appendChild(tag);
    info.appendChild(buyBtn);
    card.appendChild(wrap);
    card.appendChild(info);
    gallery.appendChild(card);
  });
}
