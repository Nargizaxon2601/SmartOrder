/* SmartOrder — xarita va geolokatsiya (Leaflet + OpenStreetMap)
 * Internet boʻlmasa yoki Leaflet yuklanmasa, sxematik xarita koʻrsatiladi. */

const GeoKit = (() => {
  const active = [];

  function available() {
    return typeof window.L !== "undefined";
  }

  function distanceKm(a, b) {
    const R = 6371;
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    // Yoʻllar toʻgʻri chiziq emas — 1.3 koeffitsiyent bilan taxminiy yoʻl masofasi
    return 2 * R * Math.asin(Math.sqrt(h)) * 1.3;
  }

  function pinIcon(kind, label) {
    const html = `<div class="pin pin-${kind}" aria-hidden="true"><span>${label}</span></div>`;
    return L.divIcon({ className: "pin-wrap", html, iconSize: [40, 40], iconAnchor: [20, 38], popupAnchor: [0, -34] });
  }

  function fallback(el) {
    el.classList.add("map-fallback");
    el.innerHTML = `
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g stroke="currentColor" stroke-opacity=".18" stroke-width="2" fill="none">
          <path d="M-10 45L90 95 140 35 220 85 300 25 420 80M-10 160L80 120 160 190 245 135 320 180 420 140M70 -10L90 230M190 -10L180 230M320 -10L285 230"/>
        </g>
        <path d="M65 175 C100 160 112 75 180 95 S270 55 335 50" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" fill="none" stroke-dasharray="7 7"/>
        <circle cx="65" cy="175" r="9" fill="var(--orange)"/><circle cx="335" cy="50" r="9" fill="var(--accent)"/>
      </svg>
      <p class="map-fallback-text">${t("map.offline")}</p>`;
    return null;
  }

  function create(el, opts = {}) {
    if (!el) return null;
    if (!available()) return fallback(el);
    try {
      const map = L.map(el, {
        center: opts.center || [CONFIG.restaurant.lat, CONFIG.restaurant.lng],
        zoom: opts.zoom || 13,
        scrollWheelZoom: false,
        attributionControl: true
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap"
      }).addTo(map);
      active.push(map);
      setTimeout(() => map.invalidateSize(), 60);
      return map;
    } catch (e) {
      return fallback(el);
    }
  }

  function destroyAll() {
    while (active.length) {
      const m = active.pop();
      try { m.remove(); } catch (e) { /* allaqachon oʻchirilgan */ }
    }
  }

  function restaurantMarker(map) {
    return L.marker([CONFIG.restaurant.lat, CONFIG.restaurant.lng], {
      icon: pinIcon("restaurant", "🍽️"),
      title: t("map.restaurant"),
      keyboard: false
    }).addTo(map).bindTooltip(t("map.restaurant"));
  }

  function locate() {
    return new Promise((resolve, reject) => {
      if (!("geolocation" in navigator)) return reject(new Error("unsupported"));
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
        (err) => reject(new Error(err.code === 1 ? "denied" : "fail")),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
      );
    });
  }

  /* Koordinatadan manzil matnini olish (Nominatim). Internet boʻlmasa — null. */
  async function reverseGeocode(lat, lng, lang) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=${lang}`;
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      const a = data.address || {};
      const parts = [a.road || a.pedestrian || a.neighbourhood || a.suburb, a.house_number, a.city || a.town || a.village].filter(Boolean);
      return parts.length ? parts.join(", ") : (data.display_name || null);
    } catch (e) {
      return null;
    }
  }

  return { available, create, destroyAll, distanceKm, pinIcon, restaurantMarker, locate, reverseGeocode };
})();
