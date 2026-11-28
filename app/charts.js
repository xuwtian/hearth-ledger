// charts.js — hand-drawn SVG charts, no libraries, no network.
// One job: turn numbers into pictures the views can drop in.

import { money } from './format.js';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Donut of spending by category. slices: [{category, amount, color}]
export function donut(slices, total) {
  const size = 190;
  const cx = size / 2;
  const cy = size / 2;
  const r = 78;
  const stroke = 30;
  const C = 2 * Math.PI * r;
  let offset = 0;
  let arcs = '';
  for (const s of slices) {
    const frac = total > 0 ? s.amount / total : 0;
    const len = Math.max(frac * C - (frac > 0 ? 2 : 0), 0);
    arcs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${stroke}" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" />`;
    offset += frac * C;
  }
  const legend = slices
    .slice(0, 6)
    .map(
      (s) =>
        `<li><span class="dot" style="background:${s.color}"></span><span class="lg-name">${esc(s.category)}</span><span class="lg-val">${money(s.amount)}</span></li>`,
    )
    .join('');
  return `<div class="donut-wrap">
    <svg class="donut" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#eee5d3" stroke-width="${stroke}" />
      ${arcs}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-total">${money(total)}</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" class="donut-label">spent</text>
    </svg>
    <ul class="legend">${legend}</ul>
  </div>`;
}

// Grouped bars: income vs spending for a list of months.
// rows: [{label, income, spending}]
export function monthBars(rows) {
  const W = 640;
  const H = 260;
  const padL = 52;
  const padB = 30;
  const padT = 14;
  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.spending]));
  const plotW = W - padL - 8;
  const plotH = H - padT - padB;
  const groupW = plotW / rows.length;
  const barW = Math.min(30, groupW / 3);
  const y = (v) => padT + plotH - (v / max) * plotH;
  let bars = '';
  rows.forEach((r, i) => {
    const gx = padL + i * groupW + groupW / 2;
    bars += `<rect x="${(gx - barW - 3).toFixed(1)}" y="${y(r.income).toFixed(1)}" width="${barW}" height="${(padT + plotH - y(r.income)).toFixed(1)}" rx="3" fill="#2f5d3a"><title>${esc(r.label)} income ${money(r.income)}</title></rect>`;
    bars += `<rect x="${(gx + 3).toFixed(1)}" y="${y(r.spending).toFixed(1)}" width="${barW}" height="${(padT + plotH - y(r.spending)).toFixed(1)}" rx="3" fill="#c96f3b"><title>${esc(r.label)} spending ${money(r.spending)}</title></rect>`;
    bars += `<text x="${gx.toFixed(1)}" y="${H - 8}" text-anchor="middle" class="axis-label">${esc(r.label)}</text>`;
  });
  const grid = [0.25, 0.5, 0.75, 1].map((f) => {
    const gy = padT + plotH * (1 - f);
    return `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - 8}" y2="${gy.toFixed(1)}" class="grid-line" /><text x="${padL - 8}" y="${(gy + 4).toFixed(1)}" text-anchor="end" class="axis-label">$${Math.round((max * f) / 1000)}k</text>`;
  }).join('');
  return `<svg class="bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="Income versus spending by month">
    ${grid}
    <line x1="${padL}" y1="${padT + plotH}" x2="${W - 8}" y2="${padT + plotH}" class="axis-line" />
    ${bars}
  </svg>
  <p class="chart-key"><span><i style="background:#2f5d3a"></i>Income</span><span><i style="background:#c96f3b"></i>Spending</span></p>`;
}

// ---------- The house that spends ----------
// One SVG house where every room is a budget category. rooms is a map of
// category -> {spent, limit} for the month. The colour rises from the floor
// as the household spends; a red room is over budget. Every room links to
// that category's transactions for month ym, so the house is real data,
// not decoration. Layout is fixed in this file: roof, chimney, six rooms,
// garage and three yard spots cover all twelve expense categories.
export const HOUSE_LAYOUT = {
  Housing: { kind: 'roof', room: 'The roof' },
  Utilities: { kind: 'chimney', room: 'Chimney' },
  Kids: { kind: 'rect', room: "Kids' room", x: 130, y: 160, w: 166, h: 170, icon: 'ball' },
  Health: { kind: 'rect', room: 'Bedroom', x: 297, y: 160, w: 166, h: 170, icon: 'bed' },
  Subscriptions: { kind: 'rect', room: 'Study', x: 464, y: 160, w: 166, h: 170, icon: 'play' },
  Groceries: { kind: 'rect', room: 'Kitchen', x: 130, y: 330, w: 166, h: 170, icon: 'pot' },
  'Dining out': { kind: 'rect', room: 'Dining room', x: 297, y: 330, w: 166, h: 170, icon: 'plate' },
  Household: { kind: 'rect', room: 'Living room', x: 464, y: 330, w: 166, h: 170, icon: 'sofa' },
  Transport: { kind: 'garage', room: 'Garage' },
  Fun: { kind: 'yard', room: 'Garden', x: 130, y: 520, w: 200, h: 105, icon: 'flowers' },
  Clothing: { kind: 'yard', room: 'Clothesline', x: 360, y: 520, w: 200, h: 105, icon: 'laundry' },
  Pets: { kind: 'yard', room: "Biscuit's kennel", x: 640, y: 520, w: 210, h: 105, icon: 'bone' },
};

// Pale tint of a hex colour (mix with paper white), for room backgrounds.
function pale(hex) {
  const n = parseInt(String(hex).slice(1), 16);
  const m = (v) => Math.round(v + (255 - v) * 0.88);
  return `rgb(${m((n >> 16) & 255)},${m((n >> 8) & 255)},${m(n & 255)})`;
}

function slug(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

// A wisp of smoke rising above an over-budget room.
function smoke(cx, topY) {
  return `<g fill="#8a7b68">
    <circle cx="${cx - 14}" cy="${topY - 12}" r="6.5" opacity="0.45"/>
    <circle cx="${cx + 2}" cy="${topY - 22}" r="8.5" opacity="0.3"/>
    <circle cx="${cx + 16}" cy="${topY - 34}" r="6" opacity="0.18"/>
  </g>`;
}

// The red OVER stamp on an over-budget room, tilted like a rubber stamp.
function overTag(x, y) {
  return `<g transform="rotate(-6 ${x} ${y})">
    <rect x="${x - 24}" y="${y - 9}" width="48" height="18" rx="4" fill="#a33d2a"/>
    <text x="${x}" y="${y + 4}" text-anchor="middle" class="h-over">OVER</text>
  </g>`;
}

// Small glyphs drawn inside rooms. tone is a faint ink; flowers and laundry
// carry their own colours so they read on any fill.
function roomIcon(name, cx, cy, tone) {
  const wrap = (inner) => `<g transform="translate(${cx},${cy})" opacity="0.85">${inner}</g>`;
  switch (name) {
    case 'pot':
      return wrap(`<g fill="${tone}"><path d="M-16,-2 h32 v8 a8,8 0 0 1 -8,8 h-16 a8,8 0 0 1 -8,-8 z"/><rect x="-21" y="0" width="6" height="4" rx="2"/><rect x="15" y="0" width="6" height="4" rx="2"/><rect x="-12" y="-9" width="24" height="4" rx="2"/></g>`);
    case 'plate':
      return wrap(`<g fill="none" stroke="${tone}" stroke-width="3"><circle r="15"/><circle r="8" stroke-width="2"/></g>`);
    case 'sofa':
      return wrap(`<g fill="${tone}"><rect x="-18" y="-11" width="36" height="11" rx="3"/><rect x="-18" y="0" width="36" height="10" rx="3"/><rect x="-21" y="-3" width="5" height="14" rx="2"/><rect x="16" y="-3" width="5" height="14" rx="2"/></g>`);
    case 'ball':
      return wrap(`<g fill="none" stroke="${tone}" stroke-width="3"><circle r="14"/><path d="M-14,0 Q0,-11 14,0" stroke-width="2"/></g>`);
    case 'bed':
      return wrap(`<g fill="${tone}"><rect x="-18" y="-12" width="4" height="22"/><rect x="-14" y="0" width="32" height="9" rx="2"/><rect x="-12" y="-7" width="11" height="7" rx="2"/></g>`);
    case 'play':
      return wrap(`<g fill="none" stroke="${tone}" stroke-width="3"><rect x="-17" y="-12" width="34" height="24" rx="5"/><path d="M-6,-7 L-6,7 L9,0 Z" fill="${tone}" stroke="none"/></g>`);
    case 'flowers': {
      const petals = ['#e07856', '#d9a441', '#a34f6e'];
      return wrap(
        [-42, 0, 42]
          .map((dx, i) => {
            const dots = [0, 72, 144, 216, 288]
              .map((a) => {
                const rad = (a * Math.PI) / 180;
                return `<circle cx="${(dx + Math.cos(rad) * 6).toFixed(1)}" cy="${(-4 + Math.sin(rad) * 6).toFixed(1)}" r="3.4" fill="${petals[i]}"/>`;
              })
              .join('');
            return `<line x1="${dx}" y1="14" x2="${dx}" y2="2" stroke="#2f5d3a" stroke-width="2.5"/>${dots}<circle cx="${dx}" cy="-4" r="3" fill="#d9a441"/>`;
          })
          .join(''),
      );
    }
    case 'laundry': {
      const cols = ['#c96f3b', '#2f5d3a', '#4f7fa3'];
      return wrap(
        `<line x1="-85" y1="0" x2="85" y2="0" stroke="${tone}" stroke-width="2.5"/>` +
          [-52, 0, 52]
            .map((dx, i) => `<rect x="${dx - 8}" y="0" width="16" height="20" rx="2" fill="${cols[i]}"/>`)
            .join(''),
      );
    }
    case 'bone':
      return wrap(`<g transform="rotate(-18)" fill="#fffdf8" stroke="${tone}" stroke-width="1.5"><rect x="-15" y="-4.5" width="30" height="9" rx="4.5"/><circle cx="-15" cy="-4.5" r="5.5"/><circle cx="-15" cy="4.5" r="5.5"/><circle cx="15" cy="-4.5" r="5.5"/><circle cx="15" cy="4.5" r="5.5"/></g>`);
    default:
      return '';
  }
}

function houseRoomAttrs(ym, r) {
  const over = r.spent > r.limit;
  const fillPct = r.limit > 0 ? Math.min(r.spent / r.limit, 1) : 0;
  return {
    over,
    fillPct,
    textFill: fillPct > 0.85 ? '#ffffff' : '#2e2a24',
    subFill: fillPct > 0.85 ? 'rgba(255,255,255,0.8)' : '#6b6257',
    halo: fillPct > 0.85 ? '' : ' halo',
    label: `${esc(r.category)}: ${money(r.spent)} of ${money(r.limit)}${over ? ', over budget' : ''}. Show transactions.`,
    link: `#/transactions?m=${ym}&amp;category=${encodeURIComponent(r.category)}`,
    data: `data-category="${esc(r.category)}" data-spent="${r.spent}" data-limit="${r.limit}" data-fill="${Math.round(fillPct * 100)}"`,
  };
}

function roomTexts(r, cx, y, a) {
  return `<text class="h-room${a.halo}" x="${cx}" y="${y + 22}" text-anchor="middle" fill="${a.subFill}">${esc(r.room)}</text>
    <text class="h-name${a.halo}" x="${cx}" y="${y + 41}" text-anchor="middle" fill="${a.textFill}">${esc(r.category)}</text>
    <text class="h-fig${a.halo}" x="${cx}" y="${y + 59}" text-anchor="middle" fill="${a.textFill}">${money(r.spent)} of ${money(r.limit)}</text>`;
}

export function houseSVG(ym, spentMap, budgets, colors) {
  const rooms = Object.keys(HOUSE_LAYOUT).map((category) => ({
    category,
    room: HOUSE_LAYOUT[category].room,
    spent: spentMap[category] || 0,
    limit: budgets[category] ?? 0,
    color: colors[category] || '#8a7b68',
  }));
  const byCat = Object.fromEntries(rooms.map((r) => [r.category, r]));
  const tone = 'rgba(46,42,36,0.30)';

  // Rectangular house rooms (upper and lower floors).
  const rectRooms = rooms
    .filter((r) => HOUSE_LAYOUT[r.category].kind === 'rect')
    .map((r) => {
      const L = HOUSE_LAYOUT[r.category];
      const a = houseRoomAttrs(ym, r);
      const cx = L.x + L.w / 2;
      const fillY = L.y + L.h * (1 - a.fillPct);
      return `<a class="house-room${a.over ? ' over' : ''}" href="${a.link}" ${a.data} role="link" aria-label="${a.label}">
      ${a.over ? `<rect x="${L.x - 4}" y="${L.y - 4}" width="${L.w + 8}" height="${L.h + 8}" fill="none" stroke="#a33d2a" stroke-width="7" opacity="0.18"/>` : ''}
      <rect class="room-bg" x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="${pale(r.color)}" stroke="${a.over ? '#a33d2a' : '#2e2a24'}" stroke-width="${a.over ? 2.5 : 1.5}"/>
      ${a.fillPct > 0 ? `<rect x="${L.x}" y="${fillY.toFixed(1)}" width="${L.w}" height="${(L.h * a.fillPct).toFixed(1)}" fill="${a.over ? '#a33d2a' : r.color}"/>` : ''}
      ${roomIcon(L.icon, cx, L.y + L.h - 52, tone)}
      ${roomTexts(r, cx, L.y, a)}
      ${a.over ? smoke(cx + 20, L.y) + overTag(L.x + L.w - 26, L.y + 15) : ''}
    </a>`;
    })
    .join('');

  // The roof is Housing: the whole house is the biggest cost.
  const roof = byCat.Housing;
  const roofA = houseRoomAttrs(ym, roof);
  const roofFillY = 160 - 96 * roofA.fillPct;
  const roofSvg = `<a class="house-room${roofA.over ? ' over' : ''}" href="${roofA.link}" ${roofA.data} role="link" aria-label="${roofA.label}">
    <clipPath id="house-roof-clip"><polygon points="108,160 652,160 380,64"/></clipPath>
    <polygon points="108,160 652,160 380,64" fill="${pale(roof.color)}"/>
    ${roofA.fillPct > 0 ? `<rect x="108" y="${roofFillY.toFixed(1)}" width="544" height="${(96 * roofA.fillPct).toFixed(1)}" fill="${roof.color}" clip-path="url(#house-roof-clip)"/>` : ''}
    <polygon points="108,160 652,160 380,64" fill="none" stroke="#2e2a24" stroke-width="2.5"/>
    <text class="h-room${roofA.halo}" x="380" y="104" text-anchor="middle" fill="${roofA.subFill}">The roof</text>
    <text class="h-name${roofA.halo}" x="380" y="124" text-anchor="middle" fill="${roofA.textFill}">Housing</text>
    <text class="h-fig${roofA.halo}" x="380" y="142" text-anchor="middle" fill="${roofA.textFill}">${money(roof.spent)} of ${money(roof.limit)}</text>
  </a>`;

  // The chimney is Utilities: the house breathes power, water and internet.
  const util = byCat.Utilities;
  const utilA = houseRoomAttrs(ym, util);
  const utilFillY = 128 - 56 * utilA.fillPct;
  const chimneySvg = `<a class="house-room${utilA.over ? ' over' : ''}" href="${utilA.link}" ${utilA.data} role="link" aria-label="${utilA.label}">
    <rect x="545" y="72" width="40" height="56" fill="${pale(util.color)}" stroke="#2e2a24" stroke-width="1.5"/>
    ${utilA.fillPct > 0 ? `<rect x="545" y="${utilFillY.toFixed(1)}" width="40" height="${(56 * utilA.fillPct).toFixed(1)}" fill="${util.color}"/>` : ''}
    <rect x="541" y="66" width="48" height="8" fill="#2e2a24"/>
    <line x1="588" y1="100" x2="598" y2="100" stroke="#6b6257" stroke-width="1.5"/>
    <text class="h-name halo" x="602" y="98" fill="#2e2a24">Utilities</text>
    <text class="h-fig halo" x="602" y="115" fill="#2e2a24">${money(util.spent)} of ${money(util.limit)}</text>
    ${utilA.over ? smoke(565, 66) : ''}
  </a>`;

  // The garage is Transport.
  const tr = byCat.Transport;
  const trA = houseRoomAttrs(ym, tr);
  const trFillY = 500 - 170 * trA.fillPct;
  const slat = trA.over ? 'rgba(255,255,255,0.4)' : 'rgba(46,42,36,0.3)';
  const garageSvg = `<a class="house-room${trA.over ? ' over' : ''}" href="${trA.link}" ${trA.data} role="link" aria-label="${trA.label}">
    ${trA.over ? `<rect x="656" y="326" width="198" height="178" fill="none" stroke="#a33d2a" stroke-width="7" opacity="0.18"/>` : ''}
    <rect class="room-bg" x="660" y="330" width="190" height="170" fill="${pale(tr.color)}" stroke="${trA.over ? '#a33d2a' : '#2e2a24'}" stroke-width="${trA.over ? 2.5 : 2}"/>
    ${trA.fillPct > 0 ? `<rect x="660" y="${trFillY.toFixed(1)}" width="190" height="${(170 * trA.fillPct).toFixed(1)}" fill="${trA.over ? '#a33d2a' : tr.color}"/>` : ''}
    <rect x="676" y="384" width="158" height="116" fill="none" stroke="${slat}" stroke-width="1.5"/>
    ${[404, 424, 444, 464, 484].map((y) => `<line x1="676" y1="${y}" x2="834" y2="${y}" stroke="${slat}" stroke-width="2"/>`).join('')}
    <rect x="650" y="316" width="210" height="16" fill="#234530"/>
    <text class="h-room${trA.halo}" x="755" y="348" text-anchor="middle" fill="${trA.subFill}">Garage</text>
    <text class="h-name${trA.halo}" x="755" y="365" text-anchor="middle" fill="${trA.textFill}">Transport</text>
    <text class="h-fig${trA.halo}" x="755" y="382" text-anchor="middle" fill="${trA.textFill}">${money(tr.spent)} of ${money(tr.limit)}</text>
    ${trA.over ? smoke(775, 316) + overTag(824, 345) : ''}
  </a>`;

  // Yard spots: garden, clothesline, dog kennel.
  const yardRooms = rooms
    .filter((r) => HOUSE_LAYOUT[r.category].kind === 'yard')
    .map((r) => {
      const L = HOUSE_LAYOUT[r.category];
      const a = houseRoomAttrs(ym, r);
      const cx = L.x + L.w / 2;
      const fillY = L.y + L.h * (1 - a.fillPct);
      const id = `house-clip-${slug(r.category)}`;
      return `<a class="house-room${a.over ? ' over' : ''}" href="${a.link}" ${a.data} role="link" aria-label="${a.label}">
      ${a.over ? `<rect x="${L.x - 4}" y="${L.y - 4}" width="${L.w + 8}" height="${L.h + 8}" rx="12" fill="none" stroke="#a33d2a" stroke-width="7" opacity="0.18"/>` : ''}
      <clipPath id="${id}"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="10"/></clipPath>
      <rect class="room-bg" x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="10" fill="${pale(r.color)}" stroke="${a.over ? '#a33d2a' : '#2e2a24'}" stroke-width="${a.over ? 2.5 : 1.5}"/>
      ${a.fillPct > 0 ? `<rect x="${L.x}" y="${fillY.toFixed(1)}" width="${L.w}" height="${(L.h * a.fillPct).toFixed(1)}" fill="${a.over ? '#a33d2a' : r.color}" clip-path="url(#${id})"/>` : ''}
      ${roomIcon(L.icon, cx, L.y + 84, tone)}
      <text class="h-room${a.halo}" x="${cx}" y="${L.y + 20}" text-anchor="middle" fill="${a.subFill}">${esc(L.room)}</text>
      <text class="h-name${a.halo}" x="${cx}" y="${L.y + 37}" text-anchor="middle" fill="${a.textFill}">${esc(r.category)}</text>
      <text class="h-fig${a.halo}" x="${cx}" y="${L.y + 54}" text-anchor="middle" fill="${a.textFill}">${money(r.spent)} of ${money(r.limit)}</text>
      ${a.over ? smoke(cx + 20, L.y) + overTag(L.x + L.w - 26, L.y + 15) : ''}
    </a>`;
    })
    .join('');

  // The sun, clouds and grass are set dressing, drawn first.
  const rays = [0, 45, 90, 135, 180, 225, 270, 315]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x1 = 905 + Math.cos(rad) * 31;
      const y1 = 72 + Math.sin(rad) * 31;
      const x2 = 905 + Math.cos(rad) * 39;
      const y2 = 72 + Math.sin(rad) * 39;
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#d9a441" stroke-width="3" stroke-linecap="round"/>`;
    })
    .join('');
  const cloud = (cx, cy, s) =>
    `<g fill="#ffffff" opacity="0.8"><ellipse cx="${cx}" cy="${cy}" rx="${42 * s}" ry="${15 * s}"/><ellipse cx="${cx + 26 * s}" cy="${cy - 9 * s}" rx="${28 * s}" ry="${13 * s}"/><ellipse cx="${cx - 26 * s}" cy="${cy - 7 * s}" rx="${24 * s}" ry="${11 * s}"/></g>`;
  const tuft = (x, y) => `<path d="M ${x},${y} q 3,-9 6,0 q 3,-7 6,0" fill="none" stroke="#2f5d3a" stroke-width="2" stroke-linecap="round"/>`;

  return `<svg class="house-svg" viewBox="0 0 1000 640" role="img" aria-label="The house that spends: every room is a budget category for the month, coloured by how much of its limit is spent">
    <circle cx="905" cy="72" r="24" fill="#d9a441" opacity="0.85"/>
    ${rays}
    ${cloud(150, 56, 1)}
    ${cloud(810, 128, 0.85)}
    <rect x="0" y="500" width="1000" height="140" fill="#e6efe2"/>
    ${tuft(52, 528)}${tuft(908, 556)}${tuft(962, 606)}${tuft(88, 606)}
    <rect x="130" y="160" width="500" height="340" fill="#f3ead9"/>
    ${rectRooms}
    <rect x="130" y="160" width="500" height="340" fill="none" stroke="#2e2a24" stroke-width="2.5"/>
    <path d="M 358,500 L 358,442 A 22,22 0 0 1 402,442 L 402,500 Z" fill="#234530"/>
    <circle cx="394" cy="472" r="3" fill="#d9a441"/>
    ${chimneySvg}
    ${roofSvg}
    ${garageSvg}
    ${yardRooms}
  </svg>`;
}

// ---------- The money river ----------
// A streamgraph of six months of spending. months: [{key, label, total,
// byCat: [{category, amount}]}]. The wider the water, the more the
// household spent; each colour is a category, stacked biggest-first.
// Widths are proportional to the real monthly totals, nothing invented.
function smoothPath(pts) {
  if (pts.length < 2) return '';
  const p = (i) => pts[Math.min(Math.max(i, 0), pts.length - 1)];
  let d = `M ${p(0).x.toFixed(1)},${p(0).y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const c1x = p(i).x + (p(i + 1).x - p(i - 1).x) / 6;
    const c1y = p(i).y + (p(i + 1).y - p(i - 1).y) / 6;
    const c2x = p(i + 1).x - (p(i + 2).x - p(i).x) / 6;
    const c2y = p(i + 1).y - (p(i + 2).y - p(i).y) / 6;
    d += ` C ${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p(i + 1).x.toFixed(1)},${p(i + 1).y.toFixed(1)}`;
  }
  return d;
}

export function river(months, colors) {
  const maxTotal = Math.max(0, ...months.map((m) => m.total));
  if (maxTotal <= 0) {
    return '<p class="muted">No spending in these months yet — the river is dry.</p>';
  }
  const totals = {};
  for (const m of months) for (const c of m.byCat) totals[c.category] = (totals[c.category] || 0) + c.amount;
  const order = Object.keys(totals).sort((a, b) => totals[b] - totals[a]);
  const W = 1000;
  const H = 380;
  const padL = 70;
  const padR = 70;
  const n = months.length;
  const xs = months.map((_, i) => padL + (i * (W - padL - padR)) / (n - 1));
  const allX = [24, ...xs, W - 24];
  const s = 220 / maxTotal; // px per dollar; the river is at most 220 thick
  const yc = 185;
  const at = (j) => months[Math.min(Math.max(j - 1, 0), n - 1)];
  // boundaries[k] is the top edge of layer k-1: boundary 0 is the river's
  // bottom edge, boundary order.length is its top edge.
  const boundaries = [];
  for (let k = 0; k <= order.length; k++) {
    const pts = [];
    for (let j = 0; j < allX.length; j++) {
      const m = at(j);
      let cum = 0;
      for (let c = 0; c < k; c++) {
        const hit = m.byCat.find((x) => x.category === order[c]);
        cum += hit ? hit.amount : 0;
      }
      pts.push({ x: allX[j], y: yc + (m.total / 2 - cum) * s });
    }
    boundaries.push(pts);
  }
  const layers = order
    .map((cat, k) => {
      const top = boundaries[k + 1];
      const bottom = boundaries[k];
      const d = `${smoothPath(top)} ${smoothPath([...bottom].reverse()).replace(/^M/, 'L')} Z`;
      return `<path class="river-layer" data-category="${esc(cat)}" d="${d}" fill="${colors[cat] || '#8a7b68'}" opacity="0.88"><title>${esc(cat)} — ${money(totals[cat])} over six months</title></path>`;
    })
    .join('');
  const biggest = months.reduce((a, b) => (b.total > a.total ? b : a), months[0]);
  const marks = months
    .map((m, i) => {
      const topY = yc - (m.total / 2) * s;
      const isBig = m === biggest;
      const flag = isBig
        ? `<line x1="${xs[i].toFixed(1)}" y1="${(topY - 8).toFixed(1)}" x2="${xs[i].toFixed(1)}" y2="${(topY - 64).toFixed(1)}" stroke="#c96f3b" stroke-width="2"/>
        <rect x="${(xs[i] - 132).toFixed(1)}" y="${(topY - 64).toFixed(1)}" width="132" height="36" rx="6" fill="#c96f3b"/>
        <text class="river-flag-text" x="${(xs[i] - 66).toFixed(1)}" y="${(topY - 50).toFixed(1)}" text-anchor="middle">Biggest month</text>
        <text class="river-flag-text" x="${(xs[i] - 66).toFixed(1)}" y="${(topY - 34).toFixed(1)}" text-anchor="middle">${money(m.total)}</text>`
        : '';
      return `${flag}
      <text class="river-total" x="${xs[i].toFixed(1)}" y="${(topY - 10).toFixed(1)}" text-anchor="middle" data-month="${m.key}" data-total="${m.total.toFixed(2)}" data-top="${topY.toFixed(1)}">${money(m.total)}</text>
      <text class="river-label" x="${xs[i].toFixed(1)}" y="352" text-anchor="middle">${esc(m.label)}</text>
      <line x1="${xs[i].toFixed(1)}" y1="318" x2="${xs[i].toFixed(1)}" y2="326" stroke="#6b6257" stroke-width="1.5"/>`;
    })
    .join('');
  const legend = order
    .map((cat) => `<span><i style="background:${colors[cat] || '#8a7b68'}"></i>${esc(cat)}</span>`)
    .join('');
  return `<svg class="river-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="The money river: monthly spending ${esc(months[0].label)} to ${esc(months[months.length - 1].label)}, widest in ${esc(biggest.label)} at ${money(biggest.total)}" data-biggest="${esc(biggest.label)}" data-biggest-total="${biggest.total.toFixed(2)}">
    <line x1="24" y1="318" x2="976" y2="318" stroke="#e5dcc8" stroke-width="1.5"/>
    ${layers}
    ${marks}
  </svg>
  <p class="chart-key">${legend}</p>`;
}
