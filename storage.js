// Shared storage helper. Items are stored in the browser (localStorage).
// The first time the site opens, it is seeded with the fallback items.

const STORAGE_KEY = "galleryItems";
const SETTINGS_KEY = "gallerySettings";

// Backend endpoint (Netlify Function) that holds the shared copy of the data.
const DATA_API = "/.netlify/functions/data";

let publishTimer = null;

function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

function adminToken() {
  try {
    const role = sessionStorage.getItem("galleryAdminRole");
    return role === "super" ? ADMIN_CONFIG.superPassword : ADMIN_CONFIG.password;
  } catch (e) {
    return ADMIN_CONFIG.password;
  }
}

function isSuperAdmin() {
  try { return sessionStorage.getItem("galleryAdminRole") === "super"; } catch (e) { return false; }
}

function schedulePublish() {
  if (publishTimer) clearTimeout(publishTimer);
  publishTimer = setTimeout(function () {
    GalleryStore.publish()
      .then(function (res) {
        if (GalleryStore.onPublish) GalleryStore.onPublish(true, res);
      })
      .catch(function () {
        if (GalleryStore.onPublish) GalleryStore.onPublish(false, null);
      });
  }, 700);
}

const GalleryStore = {
  onPublish: null,
  getAll() {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fallbackItems));
      }
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
      return fallbackItems;
    }
  },
  saveAll(list) {
    writeLocal(STORAGE_KEY, list);
    schedulePublish();
  },
  // Load the shared copy from the backend and use it if it exists.
  primeFromServer() {
    return fetch(DATA_API)
      .then(function (r) {
        if (!r.ok) throw new Error("no remote data");
        return r.json();
      })
      .then(function (data) {
        if (Array.isArray(data.items)) {
          writeLocal(STORAGE_KEY, data.items);
          if (data.settings && typeof data.settings === "object") {
            writeLocal(SETTINGS_KEY, data.settings);
          }
          return true;
        }
        return false;
      })
      .catch(function () { return false; });
  },
  // Push the current items (and settings, for super admins) to the backend.
  publish() {
    const superAdmin = isSuperAdmin();
    const payload = {
      token: adminToken(),
      items: this.getAll()
    };
    if (superAdmin) payload.settings = this.getSettings();
    return fetch(DATA_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); });
  },
  getSettings() {
    const defaults = {
      webhookUrl: BUY_CONFIG.webhookUrl,
      channelLink: BUY_CONFIG.channelLink,
      siteName: "My Gallery",
      slogan: "Browse items by category",
      logo: "",
      cloudName: CLOUDINARY_CONFIG.cloudName,
      uploadPreset: CLOUDINARY_CONFIG.uploadPreset,
      paymentMethods: defaultPaymentMethods()
    };
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};

      // Migrate old D17 fields (d17Number / d17Card) into paymentMethods.
      if (!saved.paymentMethods && (saved.d17Number || saved.d17Card)) {
        saved.paymentMethods = defaultPaymentMethods();
        saved.paymentMethods.d17.enabled = true;
        saved.paymentMethods.d17.values.number = saved.d17Number || "";
        saved.paymentMethods.d17.values.card = saved.d17Card || "";
      }

      const merged = Object.assign(defaults, saved);
      // Make sure every payment method id exists in the object.
      const pm = defaultPaymentMethods();
      Object.keys(merged.paymentMethods || {}).forEach(function (id) {
        if (pm[id]) {
          pm[id].enabled = !!merged.paymentMethods[id].enabled;
          pm[id].values = Object.assign({}, merged.paymentMethods[id].values);
        }
      });
      merged.paymentMethods = pm;
      return merged;
    } catch (e) {
      return defaults;
    }
  },
  saveSettings(settings) {
    const existing = this.getSettings();
    const merged = Object.assign(existing, settings);
    writeLocal(SETTINGS_KEY, merged);
    schedulePublish();
  }
};

function defaultPaymentMethods() {
  const out = {};
  PAYMENT_METHODS.forEach(function (m) { out[m.id] = { enabled: false, values: {} }; });
  return out;
}
