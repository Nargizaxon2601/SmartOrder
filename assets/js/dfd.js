/* SmartOrder — DFD diagrammalari (Gane–Sarson belgilari)
 * Tashqi obyekt — toʻrtburchak, jarayon — yumaloq burchakli raqamli blok,
 * maʼlumotlar ombori — bir tomoni ochiq toʻrtburchak (D1, D2). */

const DFD = (() => {
  const PALETTE = {
    dark:  { bg: "#0f172a", text: "#e8eefc", muted: "#9aa8c2", line: "#7f8fb0", entity: "#5aa2ff", process: "#2fd4b4", store: "#b190ff", label: "#0f172a" },
    light: { bg: "#ffffff", text: "#172033", muted: "#5b6880", line: "#6b7a96", entity: "#2f6fd6", process: "#0b9a82", store: "#7a52d9", label: "#ffffff" }
  };

  /* Tugunlar: x, y — markaz; w, h — oʻlcham */
  const MODELS = {
    context: {
      w: 1100, h: 480,
      nodes: [
        { id: "P0", type: "process", num: "0", label: "dfd.system", x: 550, y: 200, w: 250, h: 130 },
        { id: "C", type: "entity", label: "dfd.e.customer", icon: "👤", x: 130, y: 200, w: 170, h: 74 },
        { id: "R", type: "entity", label: "dfd.e.restaurant", icon: "🍽", x: 970, y: 200, w: 170, h: 74 },
        { id: "A", type: "entity", label: "dfd.e.admin", icon: "📊", x: 250, y: 420, w: 190, h: 74 },
        { id: "K", type: "entity", label: "dfd.e.courier", icon: "🚚", x: 850, y: 420, w: 170, h: 74 }
      ],
      flows: [
        ["C", "P0", "f.order", 30],
        ["P0", "C", "f.confirm", 30],
        ["P0", "R", "f.details", 30],
        ["R", "P0", "f.ready", 30],
        ["P0", "K", "f.task", 26],
        ["K", "P0", "f.courierStatus", 26],
        ["P0", "A", "f.reports", 26],
        ["A", "P0", "f.menuEdit", 26]
      ]
    },
    level0: {
      w: 1180, h: 700,
      nodes: [
        { id: "A", type: "entity", label: "dfd.e.admin", icon: "📊", x: 100, y: 90, w: 170, h: 70 },
        { id: "P4", type: "process", num: "4.0", label: "dfd.p4", x: 420, y: 90, w: 190, h: 96 },
        { id: "P2", type: "process", num: "2.0", label: "dfd.p2", x: 740, y: 90, w: 190, h: 96 },
        { id: "R", type: "entity", label: "dfd.e.restaurant", icon: "🍽", x: 1070, y: 90, w: 170, h: 70 },
        { id: "D1", type: "store", num: "D1", label: "dfd.d1", x: 220, y: 245, w: 190, h: 46 },
        { id: "C", type: "entity", label: "dfd.e.customer", icon: "👤", x: 100, y: 390, w: 170, h: 70 },
        { id: "P1", type: "process", num: "1.0", label: "dfd.p1", x: 420, y: 390, w: 190, h: 96 },
        { id: "D2", type: "store", num: "D2", label: "dfd.d2", x: 740, y: 390, w: 200, h: 46 },
        { id: "P3", type: "process", num: "3.0", label: "dfd.p3", x: 740, y: 610, w: 190, h: 96 },
        { id: "K", type: "entity", label: "dfd.e.courier", icon: "🚚", x: 1070, y: 610, w: 170, h: 70 }
      ],
      flows: [
        ["C", "P1", "f.order", 22],
        ["P1", "C", "f.confirm", 22],
        ["D1", "P1", "f.menu", 0],
        ["P1", "D2", "f.newOrder", 0],
        ["D2", "P2", "f.details", 48],
        ["P2", "D2", "f.statusUpd", 48],
        ["P2", "R", "f.cookTask", 22],
        ["R", "P2", "f.ready", 22],
        ["D2", "P3", "f.address", 0],
        ["P3", "K", "f.task", 22],
        ["K", "P3", "f.courierStatus", 22],
        ["P3", "C", "f.tracking", -12],
        ["D2", "P4", "f.history", -40],
        ["P4", "A", "f.reports", 22],
        ["A", "P4", "f.menuEdit", 22],
        ["P4", "D1", "f.menuUpd", 0]
      ]
    }
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Toʻgʻri chiziq va toʻrtburchak chegarasining kesishish nuqtasi */
  function border(n, tx, ty) {
    const dx = tx - n.x, dy = ty - n.y;
    if (!dx && !dy) return { x: n.x, y: n.y };
    const s = Math.min((n.w / 2 + 4) / Math.abs(dx || 1e-9), (n.h / 2 + 4) / Math.abs(dy || 1e-9));
    return { x: n.x + dx * s, y: n.y + dy * s };
  }

  function wrap(text, max) {
    const words = text.split(" ");
    const lines = [];
    let cur = "";
    for (const w of words) {
      if ((cur + " " + w).trim().length > max && cur) { lines.push(cur); cur = w; }
      else cur = (cur + " " + w).trim();
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function nodeSvg(n, c) {
    const x = n.x - n.w / 2, y = n.y - n.h / 2;
    const label = t(n.label);
    if (n.type === "entity") {
      return `<g class="dfd-node" data-id="${n.id}">
        <rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="4" fill="${c.entity}" fill-opacity=".14" stroke="${c.entity}" stroke-width="2.2"/>
        <text x="${n.x}" y="${n.y - 6}" font-size="20" text-anchor="middle">${n.icon}</text>
        <text x="${n.x}" y="${n.y + 20}" font-size="15" font-weight="700" fill="${c.text}" text-anchor="middle">${esc(label)}</text>
      </g>`;
    }
    if (n.type === "process") {
      const lines = wrap(label, 20);
      const startY = n.y + 14 - ((lines.length - 1) * 18) / 2;
      return `<g class="dfd-node" data-id="${n.id}">
        <rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="18" fill="${c.process}" fill-opacity=".14" stroke="${c.process}" stroke-width="2.4"/>
        <line x1="${x}" y1="${y + 30}" x2="${x + n.w}" y2="${y + 30}" stroke="${c.process}" stroke-width="1.6"/>
        <text x="${n.x}" y="${y + 21}" font-size="14" font-weight="800" fill="${c.process}" text-anchor="middle">${esc(n.num)}</text>
        ${lines.map((l, i) => `<text x="${n.x}" y="${startY + i * 18}" font-size="15" font-weight="700" fill="${c.text}" text-anchor="middle">${esc(l)}</text>`).join("")}
      </g>`;
    }
    // ombor
    return `<g class="dfd-node" data-id="${n.id}">
      <rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" fill="${c.store}" fill-opacity=".14" stroke="none"/>
      <path d="M${x + n.w} ${y} H${x} V${y + n.h} H${x + n.w}" fill="none" stroke="${c.store}" stroke-width="2.4"/>
      <line x1="${x + 46}" y1="${y}" x2="${x + 46}" y2="${y + n.h}" stroke="${c.store}" stroke-width="1.6"/>
      <text x="${x + 23}" y="${n.y + 5}" font-size="14" font-weight="800" fill="${c.store}" text-anchor="middle">${esc(n.num)}</text>
      <text x="${x + 46 + (n.w - 46) / 2}" y="${n.y + 5}" font-size="15" font-weight="700" fill="${c.text}" text-anchor="middle">${esc(label)}</text>
    </g>`;
  }

  function flowSvg(f, i, byId, c) {
    const [fromId, toId, key, bend] = f;
    const a = byId[fromId], b = byId[toId];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len; // perpendikulyar
    const cx = mx + nx * bend * 2, cy = my + ny * bend * 2;
    const p1 = border(a, cx, cy), p2 = border(b, cx, cy);
    const d = `M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    // Egri chiziqning oʻrtasi (t = 0.5)
    const lx = 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x;
    const ly = 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y;
    const lines = wrap(t(key), 16);
    const tw = Math.max(...lines.map((l) => l.length)) * 6.6 + 16;
    const th = lines.length * 15 + 6;
    return `<g class="dfd-flow" data-i="${i}">
      <path id="flow-${i}" d="${d}" fill="none" stroke="${c.line}" stroke-width="1.8" marker-end="url(#dfd-arrow)"/>
      <rect x="${(lx - tw / 2).toFixed(1)}" y="${(ly - th / 2).toFixed(1)}" width="${tw.toFixed(1)}" height="${th}" rx="9" fill="${c.bg}" stroke="${c.line}" stroke-opacity=".35"/>
      ${lines.map((l, j) => `<text x="${lx.toFixed(1)}" y="${(ly - th / 2 + 15 + j * 15).toFixed(1)}" font-size="12" fill="${c.muted}" text-anchor="middle">${esc(l)}</text>`).join("")}
    </g>`;
  }

  function svg(level, theme, opts = {}) {
    const m = MODELS[level];
    const c = PALETTE[theme] || PALETTE.dark;
    const byId = Object.fromEntries(m.nodes.map((n) => [n.id, n]));
    const caption = t(level === "context" ? "dfd.ctxCaption" : "dfd.l0Caption");
    const dots = opts.animate
      ? m.flows.map((f, i) => `<circle r="5" fill="${c.process}"><animateMotion dur="${2.4 + (i % 4) * 0.35}s" repeatCount="indefinite" begin="${(i * 0.18).toFixed(2)}s"><mpath href="#flow-${i}"/></animateMotion></circle>`).join("")
      : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}" role="img" aria-label="${esc(caption)}" font-family="Inter, Segoe UI, Arial, sans-serif" class="${opts.animate ? "is-animated" : ""}">
      <title>${esc(caption)}</title>
      <defs>
        <marker id="dfd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="${c.line}"/>
        </marker>
      </defs>
      ${opts.background ? `<rect width="100%" height="100%" fill="${c.bg}"/>` : ""}
      ${m.flows.map((f, i) => flowSvg(f, i, byId, c)).join("")}
      ${m.nodes.map((n) => nodeSvg(n, c)).join("")}
      ${dots}
    </svg>`;
  }

  function flowList(level) {
    const m = MODELS[level];
    const byId = Object.fromEntries(m.nodes.map((n) => [n.id, n]));
    const name = (n) => (n.num && n.type !== "entity" ? n.num + " " : "") + t(n.label);
    return m.flows.map(([a, b, key]) => ({ from: name(byId[a]), to: name(byId[b]), data: t(key), fromType: byId[a].type, toType: byId[b].type }));
  }

  /* Qoidalarni avtomatik tekshirish: tashqi obyekt ↔ ombor bevosita bogʻlanmagan */
  function validate(level) {
    const m = MODELS[level];
    const type = Object.fromEntries(m.nodes.map((n) => [n.id, n.type]));
    const bad = m.flows.filter(([a, b]) => type[a] !== "process" && type[b] !== "process");
    const processes = m.nodes.filter((n) => n.type === "process");
    const orphan = processes.filter((p) => !m.flows.some((f) => f[1] === p.id) || !m.flows.some((f) => f[0] === p.id));
    return { ok: !bad.length && !orphan.length, bad, orphan };
  }

  return { svg, flowList, validate, MODELS };
})();
