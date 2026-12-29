// Weltkarte: Ein Weg führt von unten nach oben durch alle Welten. Jede Welt ist eine Station mit einem Andenken
const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, r = (x, y, w, h, f, q = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`;
const p = (d, f) => `<path d="${d}" fill="${f}"/>`, l = (d, s, w = 3) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"/>`;
const kranz = (n, R, q, f, y = 24) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI - Math.PI / 2; return c((24 + Math.cos(a) * R).toFixed(1), (y + Math.sin(a) * R).toFixed(1), q, f); }).join('');
const strahl = (n, a, b, s, w) => l(Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, x = Math.cos(t), y = Math.sin(t); return `M${(24 + x * a).toFixed(1)} ${(24 + y * a).toFixed(1)}L${(24 + x * b).toFixed(1)} ${(24 + y * b).toFixed(1)}`; }).join(''), s, w);
const D = '#3a1f12', G = '#ffc23d', W = '#ffffff', S = '#a9b4bd', H = '#b8733c', R = '#d8303a', B = '#2f77d0', N = '#2f9a4f';
// Je Welt: Name des Andenkens und Zeichnung in 48 x 48
export const ANDENKEN = [
  ['Hammer', r(21, 17, 6, 27, H, 2) + p('M9 9h23c5 0 8 4 8 9-3-3-6-3-8-3H9z', S)],
  ['Gartenblume', l('M24 45V26', N, 4) + p('M24 40c-9 0-11-5-11-9 7 0 11 3 11 9z', N) + kranz(6, 9, 5.5, '#ff7fae', 17) + c(24, 17, 5, G)],
  ['Abendsonne', p('M9 31a15 15 0 0 1 30 0z', '#ff9d2e') + r(4, 31, 40, 4, R, 2) + r(11, 38, 26, 3, R, 1.5) + l('M24 11V5M9 17l-4-4M39 17l4-4', '#ff9d2e')],
  ['Schneemann', c(24, 33, 11, W) + c(24, 17, 8, W) + r(15, 7, 18, 3, D) + r(18, 1.5, 12, 6, D) + p('M24 17l9 2-9 2z', '#ff8a2a') + c(21, 14.5, 1, D) + c(27, 14.5, 1, D) + c(24, 31, 1.2, D) + c(24, 36, 1.2, D)],
  ['Mondsichel', p('M29 5a19 19 0 1 0 14 26A16 16 0 0 1 29 5z', '#ffd75a') + c(38, 12, 2, W)],
  ['Muschel', p('M24 42 6 22C6 10 15 6 24 6s18 4 18 16z', '#ff9f8f') + l('M24 40V8M22 40 12 13M26 40l10-27', '#c4594a', 2) + r(18, 38, 12, 5, '#ff9f8f', 2)],
  ['Kaktus', p('M20 42V10a4 4 0 0 1 8 0v32z', N) + l('M20 30h-5a4 4 0 0 1-4-4v-6M28 26h5a4 4 0 0 0 4-4v-6', D, 7) + l('M20 30h-5a4 4 0 0 1-4-4v-6M28 26h5a4 4 0 0 0 4-4v-6', N, 4.5) + p('M13 40h22l-3 6H16z', '#c4622f') + c(24, 6, 3, '#ff7fae')],
  ['Tanne', r(21, 35, 6, 9, H) + p('M24 3 35 18h-5l10 17H8l10-17h-5z', '#3c7f62')],
  ['Eisberg', p('M5 33 17 11l7 8 6-13 13 27z', '#e2f6ff') + p('M17 11l7 8-4 14H5z', '#a9dcf5') + r(3, 33, 42, 8, B, 2)],
  ['Vulkan', p('M5 42 18 17h12l13 25z', '#7a4636') + p('M18 17h12l3 6c-2 3-4 0-5 3s-3 5-4 0-4 1-5-2-2-1-4-1z', '#ff6a2a') + l('M24 13V5M17 12l-4-6M31 12l4-6', '#ff9d2e')],
  ['Kirschblüte', kranz(5, 10, 8, '#ffb3cc') + c(24, 24, 5, '#e0487c')],
  ['Kristall', p('M24 3 34 16v18L24 45 14 34V16z', '#a98bff') + p('M24 3v42L14 34V16z', '#d6c6ff') + p('M36 30l5-6 4 6v9l-6 4-3-4z', '#7fe3ff')],
  ['Spitzhacke', l('M12 42 31 15', D, 7) + l('M12 42 31 15', H, 4.5) + p('M12 9C25 5 38 12 42 28 36 20 24 13 12 9z', S)],
  ['Herbstblatt', p('M24 4l5 8 7-3-2 9 9 1-7 7 3 6-12 2-1 10h-4l-1-10-12-2 3-6-7-7 9-1-2-9 7 3z', '#ee7a26') + l('M24 40V14M24 28l-8-7M24 28l8-7', '#9c4311', 2)],
  ['Stern', p('M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z', G)],
  ['Papagei', p('M22 5c10 0 14 8 13 17-1 10-6 14-8 22-4-4-13-10-14-21C12 13 14 5 22 5z', '#2fae5a') + p('M20 21c-2 8 2 14 6 18 3-8 1-15-6-18z', B) + p('M15 12c-6 0-8 4-7 9 4 0 7-2 8-5z', G) + c(21, 12, 3.4, W) + c(21, 12, 1.4, D)],
  ['Burgturm', p('M11 6h6v4h4V6h6v4h4V6h6v11l-4 4v22H15V21l-4-4z', '#b9b3aa') + p('M20 43V34a4 4 0 0 1 8 0v9z', H) + r(22, 22, 4, 6, D, 2)],
  ['Orange', c(24, 25, 18, '#ff9a1f') + c(24, 25, 14, '#ffe0a8') + strahl(8, 3, 11, '#ff9a1f', 4)],
  ['Lavendel', l('M24 45V14M24 40l-9-14M24 40l9-14', N, 3) + [[24, 6], [21, 11], [27, 11], [21, 17], [27, 17], [13, 17], [11, 22], [16, 23], [35, 17], [32, 23], [37, 22]].map(([x, y]) => c(x, y, 3.6, '#9a6be0')).join('')],
  ['Iglu', p('M4 38a20 20 0 0 1 40 0z', '#eaf7ff') + l('M8 28h32M14 21h20M18 21v-2M15 28v-7M33 28v-7M24 21v-3', '#8fbad6', 2) + p('M17 38a7 8 0 0 1 14 0z', '#2b4b66')],
  ['Taschenuhr', c(24, 6, 4, G) + c(24, 27, 17, G) + c(24, 27, 13, W) + l('M24 27V18M24 27l6 4', D, 2.6)],
  ['Korallenfisch', p('M33 24 45 13v22z', '#ff8a2a') + p('M3 24C10 11 28 9 36 24 28 39 10 37 3 24z', '#ff8a2a') + p('M17 13c4 6 4 16 0 22h6c4-6 4-16 0-22z', W) + c(11, 21, 2.2, D)],
  ['Fliegenpilz', p('M18 26h12l2 16c-4 3-12 3-16 0z', '#fff2dc') + p('M4 27C4 13 13 5 24 5s20 8 20 22z', R) + c(16, 16, 3.4, W) + c(29, 12, 3, W) + c(35, 21, 3, W) + c(23, 21, 2.4, W)],
  ['Eiskristall', strahl(6, 0, 20, D, 6.5) + strahl(6, 0, 20, '#8fdcff', 4) + kranz(6, 13, 3, W) + c(24, 24, 5, W)],
  ['Rakete', p('M24 3c8 7 10 17 8 29H16C14 20 16 10 24 3z', '#f2f4f8') + p('M16 24l-8 9v8l9-6zM32 24l8 9v8l-9-6z', R) + c(24, 18, 4.5, B) + p('M19 33h10l-5 12z', '#ff9d2e')],
  ['Windmühle', p('M18 22h12l4 22H14z', '#f5e3c2') + p('M16 22a8 8 0 0 1 16 0z', R) + l('M10 6l28 28M38 6 10 34', D, 6.5) + l('M10 6l28 28M38 6 10 34', W, 4) + c(24, 20, 3, G)],
  ['Riesenrad', l('M24 22 13 45M24 22l11 23', D, 3.5) + `<circle cx="24" cy="22" r="16" fill="none" stroke="${R}" stroke-width="3.5"/>` + l('M8 22h32M24 6v32M13 11l22 22M35 11 13 33', '#8a6a55', 1.6) + [R, B, G, N, '#ff7fae', '#12bfd0', '#ff9d2e', '#8a34c9'].map((f, i) => c((24 + 16 * Math.cos(i * .785)).toFixed(1), (22 + 16 * Math.sin(i * .785)).toFixed(1), 4, f)).join('')],
  ['Schäfchenwolke', p('M13 38a10 10 0 0 1-1-20 12 12 0 0 1 23-3 11 11 0 0 1 1 23z', W)],
  ['Teekanne', `<path d="M35 20h4a5 5 0 0 1 0 13h-5" fill="none" stroke="${D}" stroke-width="4"/>` + p('M12 24 3 16l-1 4 8 14z', '#4f9a63') + p('M10 22h28c1 11-3 20-9 20H19c-6 0-10-9-9-20z', '#5fb377') + p('M13 22c1-7 21-7 22 0z', '#4f9a63') + c(24, 14, 3, G)],
  ['Drachenei', p('M24 4c10 0 16 15 16 25a16 15 0 0 1-32 0C8 19 14 4 24 4z', '#c0327a') + l('M10 23l5 5 5-6 5 6 5-6 5 5 4-4M12 35l5 4 5-5 5 5 5-5 4 3', G, 2.6)],
  ['Leuchtturm', p('M17 18h14l4 26H13z', W) + p('M16.3 23h15.4l1 7H15.4zM14.3 36h19.4l1 8H13z', R) + r(17, 9, 14, 9, '#ffe88a') + p('M15 9l9-7 9 7z', R)],
  ['Bambus', [13, 24, 35].map((x, i) => r(x - 3.5, 5 + i % 2 * 5, 7, 38 - i % 2 * 5, '#7cbf4a', 2) + l(`M${x - 4} ${17 + i * 2}h8M${x - 4} ${30 - i}h8`, '#3f7a22', 2)).join('') + p('M27 15c5-7 11-7 15-4-4 5-9 7-15 4z', N)],
  ['Schokolade', r(9, 5, 30, 38, '#6b3a22', 3) + [0, 1, 2].map(j => [0, 1].map(i => r(12 + i * 13, 8 + j * 8.5, 11, 6.5, '#8d5433', 1.5)).join('')).join('') + p('M7 31l8 3 8-4 9 4 9-3v14H7z', R)],
  ['Altes Buch', p('M6 9c7-3 13-2 18 2 5-4 11-5 18-2v30c-7-3-13-2-18 2-5-4-11-5-18-2z', '#fff2d6') + l('M24 11v30', D, 2) + l('M11 17c3-1 6-1 8 1M11 24c3-1 6-1 8 1M29 18c2-2 5-2 8-1M29 25c2-2 5-2 8-1', '#b08a5a', 2)],
  ['Anker', l('M24 12v30M15 18h18', D, 7) + l('M7 28c1 9 8 14 17 14s16-5 17-14', D, 7) + l('M24 12v30M15 18h18M7 28c1 9 8 14 17 14s16-5 17-14', '#7f97ad', 4) + `<circle cx="24" cy="8" r="4" fill="none" stroke="${D}" stroke-width="4"/>`],
  ['Zirkuszelt', p('M6 22h36v20H6z', '#fff2dc') + p('M10 22h7v20h-7zM31 22h7v20h-7z', R) + p('M24 7 44 22H4z', R) + p('M24 7l6 15H18z', '#fff2dc') + p('M20 42V32a4 4 0 0 1 8 0v10z', D) + p('M24 7V1l7 3-7 2z', G)],
  ['Bonbon', p('M15 24 3 14v20zM33 24l12-10v20z', '#ff9ec4') + c(24, 24, 11, '#ff5c9c') + l('M18 16c5 4 6 11 3 18M26 14c5 5 6 13 2 20', W, 3)],
  ['Lokomotive', r(5, 20, 24, 13, '#2f5d8a', 3) + r(26, 9, 15, 24, R, 2) + r(30, 13, 8, 8, '#d9f2ff') + r(9, 10, 6, 10, D) + r(3, 33, 40, 4, D) + c(11, 38, 5, S) + c(22, 38, 5, S) + c(35, 38, 5, S)],
  ['Kuhglocke', p('M18 9h12v6H18z', H) + p('M14 14h20l6 24H8z', G) + c(24, 40, 4.5, D) + r(11, 27, 26, 4, '#d98f1f')],
  ['Feuerwerk', strahl(12, 7, 19, '#ff5c9c', 3.4) + kranz(12, 13, 2.2, G) + c(24, 24, 4, W)],
  ['Baumhaus', r(20, 27, 8, 18, H) + c(12, 20, 9, N) + c(36, 20, 9, N) + c(24, 12, 10, N) + r(14, 18, 20, 13, '#e0b074') + p('M11 19l13-10 13 10z', R) + r(21, 22, 6, 9, D)],
  ['Laterne', `<path d="M16 12a8 8 0 0 1 16 0" fill="none" stroke="${D}" stroke-width="3"/>` + r(13, 11, 22, 5, '#7a5a34', 2) + r(15, 16, 18, 22, '#e6ff9a', 3) + c(24, 28, 5, '#fff36a') + r(12, 38, 24, 6, '#7a5a34', 2)],
  ['Satellit', `<g transform="rotate(-35 24 24)">` + r(2, 18, 14, 12, B) + r(32, 18, 14, 12, B) + l('M9 18v12M39 18v12', W, 1.6) + r(17, 14, 14, 20, '#e6ebf2', 3) + c(24, 24, 4, G) + '</g>'],
  ['Schlossgespenst', p('M8 43V21a16 16 0 0 1 32 0v22l-5-5-6 5-5-5-5 5-6-5z', W) + c(18, 20, 3, D) + c(30, 20, 3, D) + p('M20 28h8a4 5 0 0 1-8 0z', D)],
  ['Goldbarren', p('M14 14h20l5 13H9z', '#ffd94a') + p('M4 28h18l4 13H0z', G) + p('M27 28h17l4 13H23z', G)],
  ['Schatztruhe', p('M5 22C5 11 10 7 24 7s19 4 19 15z', '#a55f2c') + r(5, 22, 38, 20, '#8a4a20', 2) + r(4, 20, 40, 5, G) + r(11, 9, 5, 32, G) + r(32, 9, 5, 32, G) + r(19, 19, 10, 12, G, 2) + c(24, 25, 2.4, D)],
  ['Ringplanet', c(24, 24, 13, '#b98cff') + l('M14 17c6 3 14 3 20 0', '#e2ceff', 3) + `<g transform="rotate(-22 24 24)"><path d="M12 21C4 23 1 26 5 28c7 4 31 4 38 0 4-2 1-5-7-7" fill="none" stroke="${D}" stroke-width="5.5"/><path d="M12 21C4 23 1 26 5 28c7 4 31 4 38 0 4-2 1-5-7-7" fill="none" stroke="${G}" stroke-width="3"/></g>`],
  ['Wolkenkratzer', r(6, 22, 14, 22, '#7fa3c4') + r(28, 16, 14, 28, '#6a8fb3') + p('M16 12l8-10 8 10v32H16z', '#d3e4f2') + [16, 23, 30, 37].map(y => r(19.5, y, 3.4, 4, B) + r(25.5, y, 3.4, 4, B)).join('')],
  ['Regenbogen', [[R, 20], ['#ff9d2e', 16.5], [G, 13], [N, 9.5], [B, 6]].map(([f, q]) => `<path d="M${24 - q} 34a${q} ${q} 0 0 1 ${2 * q} 0" fill="none" stroke="${f}" stroke-width="3.8"/>`).join('') + c(6, 36, 6, W) + c(13, 37, 5, W) + c(42, 36, 6, W) + c(35, 37, 5, W)],
  ['Goldene Krone', p('M6 38 3 13l11 9L24 6l10 16 11-9-3 25z', G) + r(6, 36, 36, 7, '#e09a1c', 2) + c(24, 29, 4, R) + c(13, 30, 2.6, B) + c(35, 30, 2.6, N)],
  ['Pyramide', c(38, 11, 6, '#ff9d2e') + p('M22 8 42 42H2z', '#f0c56a') + p('M22 8l8 34H42z', '#c8923c') + l('M14 22h13M9 31h18', '#c8923c', 2)],
  ['Gondel', p('M2 20c3 12 10 17 22 17s20-6 22-20c-4 1-5 4-6 8-9 5-23 4-32-1-1-3-3-4-6-4z', '#2b2530') + p('M16 27c5 2 11 2 16 0l-2-8H18z', R) + l('M30 27 38 3', H, 3) + l('M4 43c4-3 7 3 11 0s7 3 11 0 7 3 11 0', '#3fa7dc', 3)],
  ['Trommel', p('M9 13l5 28c4 3 16 3 20 0l5-28z', '#b8582c') + l('M11 17l6 24M19 19l5 24M29 19l-5 24M37 17l-6 24', '#ffe0a8', 2) + `<ellipse cx="24" cy="12" rx="16" ry="6.5" fill="#fff0d2"/>`],
  ['Palastkuppel', r(8, 28, 32, 15, '#fff4e4') + p('M12 28c-3-9 6-12 12-21 6 9 15 12 12 21z', '#ff9d2e') + l('M24 7V2', G, 3) + p('M19 43v-7a5 6 0 0 1 10 0v7z', '#c0327a') + r(3, 20, 5, 23, '#fff4e4') + r(40, 20, 5, 23, '#fff4e4') + p('M2 20l3.5-6L9 20zM39 20l3.5-6L46 20z', '#ff9d2e')],
  ['Geysir', p('M19 36c-1-10-9-12-9-19 0-6 7-8 9-5 1-7 11-7 11 0 4-3 10 1 8 6-2 7-8 8-9 18z', '#dff5ff') + l('M24 34V16', '#7cc6ec', 3) + p('M3 43c2-6 8-8 13-8h16c5 0 11 2 13 8z', '#5d6b74')],
  ['Tempel', p('M4 17 24 5l20 12z', '#fff4e0') + r(5, 17, 38, 4, '#e6d3b3') + [8, 17, 26, 35].map(x => r(x, 21, 5, 18, '#fff4e0')).join('') + r(3, 39, 42, 5, '#e6d3b3')],
  ['Seeungeheuer', p('M9 38V17c0-9 13-10 14-2l-1 4-7-1c1 6 0 14 1 20z', '#5aa06a') + p('M20 38c0-12 12-12 12 0zM34 38c0-8 9-8 9 0z', '#5aa06a') + c(16, 14, 1.7, D) + l('M3 40c4-3 7 3 11 0s7 3 11 0 7 3 11 0 6 2 9 0', '#3fa7dc', 3.5)],
  ['Sombrero', p('M2 31c0-5 7-5 10-3h24c3-2 10-2 10 3 0 7-10 11-22 11S2 38 2 31z', '#f0b64a') + p('M13 31C14 15 18 6 24 6s10 9 11 25c-6 3-16 3-22 0z', '#f7cd6b') + l('M13.5 27c6 3 15 3 21 0', R, 4) + l('M6 34c10 6 26 6 36 0', N, 2)],
  ['Pagode', p('M15 14h18v28H15z', '#fff0d2') + p('M24 3l13 11c-6 2-20 2-26 0zM8 25c4-1 6-3 7-5h18c1 2 3 4 7 5-8 3-24 3-32 0zM4 37c5-1 8-3 10-6h20c2 3 5 5 10 6-10 3-30 3-40 0z', R) + r(21, 37, 6, 7, D)],
  ['Zuckerhut', c(37, 11, 6, G) + p('M2 40c4-7 7-9 11-9C15 16 19 8 24 8c6 0 9 13 11 24 5 0 8 3 11 8z', '#4d9a55') + p('M24 8c-5 0-9 8-11 23 4-2 8-9 11-23z', '#7cc26f') + r(2, 39, 44, 5, B, 2)],
  ['Torii', p('M3 9c12 3 30 3 42 0l-2 8H5z', R) + r(8, 22, 32, 5, R) + r(11, 16, 5, 29, R) + r(32, 16, 5, 29, R) + r(21.5, 16, 5, 7, G) + r(9, 42, 9, 3, D) + r(30, 42, 9, 3, D)],
  ['Ahornblatt', p('M24 3l4 9 6-4-1 11 7-3-2 6 6 3-10 7 2 4-10-2v11h-4V34l-10 2 2-4-10-7 6-3-2-6 7 3-1-11 6 4z', R)],
  ['Bumerang', p('M7 40C5 38 5 35 7 33L24 7c2-3 6-3 9-1l9 8c3 3-1 7-4 5l-8-5L13 39c-2 3-4 3-6 1z', H) + l('M13 31l5 4M17 25l5 4M35 9l-3 5', G, 2.6) + l('M25 13l4 3', W, 2.6)],
  ['Heißluftballon', p('M24 3c11 0 17 8 17 16 0 7-7 13-12 16H19C14 32 7 26 7 19 7 11 13 3 24 3z', '#ff9d2e') + p('M24 3c5 0 8 8 8 16 0 7-3 13-5 16h-6c-2-3-5-9-5-16 0-8 3-16 8-16z', R) + p('M24 3c2 0 3 8 3 16s-1 13-2 16h-2c-1-3-2-8-2-16s1-16 3-16z', G) + l('M19 35l1 5M29 35l-1 5', D, 1.6) + r(18, 39, 12, 7, H, 2)],
  ['Lama', p('M11 24c4-3 14-3 18-1V11c0-3 1-5 2-7l3 4c5 0 8 2 8 5 0 2-3 3-6 3l-1 17c0 3-1 4-2 4v8h-4v-8H18v8h-4v-9c-4-2-5-8-3-12z', '#fff2dc') + p('M15 22h11v9H15z', R) + l('M15 26h11', G, 2.4) + c(35, 11, 1.4, D)],
  ['Eiffelturm', p('M24 3c1 15 6 28 17 41H31c-1-7-3-10-7-10s-6 3-7 10H7C18 31 23 18 24 3z', '#7a5a45') + l('M18 23h12M14 33h20', G, 3.4)],
  ['Windlicht', r(22.5, 3, 3, 7, D) + p('M15 17c0-6 4-8 9-8s9 2 9 8z', '#d9952a') + p('M13 16h22l4 12-6 13H15L9 28z', '#ffd84a') + l('M10 28h28M19 17l-3 11 3 13M29 17l3 11-3 13', R, 2.2) + r(13, 41, 22, 4, D, 2)],
  ['Elefant', p('M10 23C10 14 17 8 26 8s16 6 16 15v20h-8v-9H23v9h-7V31c-3 1-4 4-4 8 0 4-7 4-7-1 0-6 1-11 5-15z', '#8093a8') + p('M20 14c7-2 11 2 10 9s-7 9-10 5z', '#b7c6d6') + p('M26 8c5 0 10 2 13 6l-5 5c-2-3-5-4-8-4z', R) + l('M11 31c1 3 4 4 7 3', W, 3) + c(15, 20, 1.7, D)],
  ['Kiwi', l('M23 36v7M30 36v7M20 44h5M27 44h5', '#d98a3c', 2.6) + l('M14 17L4 30', '#d98a3c', 3) + p('M11 15a7 7 0 0 1 13-3c11 0 19 7 19 16 0 7-6 12-15 12-10 0-15-7-14-15-2-2-4-6-3-10z', '#8a5a34') + l('M24 21l-2 6M31 20l-1 7M36 26l-2 6M27 30l-2 5', '#c08a58', 2) + c(17, 14, 1.7, D)],
  ['Elch', p('M18 17C10 19 4 14 4 5l5 5 1-7 5 7 3-6 3 11zM30 17c8 2 14-3 14-12l-5 5-1-7-5 7-3-6-3 11z', '#dba75f') + p('M15 17c4-4 14-4 18 0l-1 12c3 5 2 16-8 16s-11-11-8-16z', '#8a5535') + p('M18 33c3-2 9-2 12 0 1 6-2 9-6 9s-7-3-6-9z', '#c79468') + c(20, 23, 1.7, D) + c(28, 23, 1.7, D) + c(21.6, 36.5, 1.2, D) + c(26.4, 36.5, 1.2, D)],
  ['Fächer', p('M24 41L3 19C8 9 16 5 24 5s16 4 21 14z', R) + p('M24 41L9.500 25.800C13 19 18 16.500 24 16.500s11 2.500 14.500 9.300z', '#ffd84a') + l('M24 41L8 13.500M24 41L15.500 7.500M24 41V5M24 41L32.500 7.500M24 41L40 13.500', '#7a1420', 1.8) + c(24, 40, 3.4, D)],
  ['Wikingerschiff', r(22.6, 6, 2.8, 28, D) + p('M10 9h28c-3 6-3 12 0 18H10c3-6 3-12 0-18z', W) + p('M16 9h5v18h-5c1-6 1-12 0-18zM27 9h5c-1 6-1 12 0 18h-5z', R) + p('M4 22c-3 14 6 21 20 21s23-7 20-21c-3 6-6 10-9 10H13c-3 0-6-4-9-10z', H) + l('M9 36h30', '#7a4320', 2) + c(16, 33, 2.8, G) + c(24, 33, 2.8, G) + c(32, 33, 2.8, G)],
  ['Ananas', p('M24 17C16 15 13 9 12 4c5 1 8 4 9 7 0-4 1-7 3-9 2 2 3 5 3 9 1-3 4-6 9-7-1 5-4 11-12 13z', N) + p('M24 15c8 0 12 6 12 14s-4 16-12 16-12-8-12-16 4-14 12-14z', '#f2a81d') + l('M14 24l16 18M19 17l16 18M34 24L18 42M29 17L13 35', '#b3660c', 2)],
  ['Gebetsfahnen', p('M2 43L17 17l6 9 8-14 15 31z', '#6f86a8') + p('M31 12l6.500 13.500-4-2-3 3-3.500-3.500-2 1zM17 17l5 8-3-1-3 2-3-2z', W) + l('M3 6c13 9 29 9 42 0', D, 1.8) + p('M6 8.500l6 3-2 8-6-3z', B) + p('M14 12l6 1.500-1 8-6-1.500z', W) + p('M22 13.500h6v8h-6z', R) + p('M30 13.200l6-1.600 1.500 8-6 1.600z', N) + p('M38 10.500l6-3 2 8-6 3z', G)],
  ['Chamäleon', l('M3 38h42', H, 4) + l('M14 30c-9 2-10-8-4-8 4 0 4 5 0 5', '#3d9a3f', 3.6) + p('M12 31c0-12 8-18 17-18 9 0 15 4 16 10-3 4-7 5-10 5-2 4-6 6-11 6z', '#58b948') + p('M28 13c-2-4 0-7 4-9 2 4 3 7 3 11z', '#3d9a3f') + l('M18 31v6M29 31v6', '#3d9a3f', 3.4) + c(35, 19, 3.8, G) + c(36, 19, 1.7, D) + c(18, 25, 1.9, G) + c(24, 21, 1.9, G) + c(25, 28, 1.9, G)],
  ['Hahn', p('M10 14c-6 2-8 12-3 20 4 6 10 8 17 8 9 0 15-6 15-14V14c0-4-3-7-7-7s-7 3-7 8c0 6-4 9-8 9-5 0-7-4-7-10z', '#22252c') + p('M6 18C2 24 3 32 8 36l3-6zM11 13c-3 4-3 11 0 16l4-5z', R) + p('M27 8c0-4 3-5 4-3 1-3 5-3 5 0 3-1 4 2 2 4z', R) + p('M38 13l7 2-6 3z', G) + c(33, 13, 1.8, W) + c(20, 32, 2.6, R) + c(28, 30, 2.6, G) + c(27, 37, 1.8, B) + c(14, 36, 1.8, G) + l('M20 41v4M28 41v4', G, 2.6)],
  ['Harfe', p('M10 42c-3-14 0-28 8-36l5 2c-7 8-9 20-7 34z', G) + p('M17 5c8-2 12 6 18 5 4 0 6 2 6 5-9 4-16-1-22-3z', G) + p('M41 13c1 12-8 24-26 31l-4-4C27 34 36 25 36 14z', '#d99a1c') + l('M21 14v21M26 15v17M31 16v11', D, 1.4) + c(18, 6, 3.4, '#d99a1c') + c(39, 13, 2.8, N)],
  ['Erdmännchen', p('M17 20c-5 8-6 18-3 24h20c3-6 2-16-3-24z', '#c99a62') + p('M20 24c-3 6-3 14 0 19h8c3-5 3-13 0-19z', '#ecd2a2') + p('M14 13c0-6 4-10 10-10s10 4 10 10c0 5-4 10-10 10s-10-5-10-10z', '#c99a62') + c(14.500, 9, 2.6, D) + c(33.500, 9, 2.6, D) + c(20, 12, 3, D) + c(28, 12, 3, D) + c(20.500, 11.500, 1, W) + c(28.500, 11.500, 1, W) + c(24, 18, 2, D) + l('M17 28c2 3 4 4 6 3M31 28c-2 3-4 4-6 3', '#8f6535', 2.6)],
  ['Jurte', p('M4 22L20 9h8l16 13z', '#e9e2d0') + p('M5 22h38v18c0 2-1 3-3 3H8c-2 0-3-1-3-3z', W) + r(5, 21, 38, 4, R) + r(5, 34, 38, 3, B) + p('M19 26h10v17H19z', '#d9712a') + l('M24 26v17', '#8a3d10', 1.6) + c(22, 35, 1, G) + c(26, 35, 1, G) + r(19, 6, 10, 4, '#8a5a34', 1.5) + l('M12 14l-5 7M36 14l5 7', '#b9ad92', 1.6)],
  ['Oldtimer', p('M3 27c0-4 3-6 8-6l5-9c1-2 3-3 5-3h9c3 0 5 1 6 4l3 8c4 0 6 2 6 6v7H3z', '#1fb5b0') + p('M17 20l3-6c1-2 2-2 3-2h2v8zM28 12h2c2 0 3 1 4 3l2 5h-8z', '#dff6ff') + r(2, 32, 44, 3.4, W, 1.6) + l('M5 27h38', W, 1.6) + c(12, 36, 5.6, D) + c(36, 36, 5.6, D) + c(12, 36, 2.4, W) + c(36, 36, 2.4, W) + c(44, 26, 2, G)]
];
export const bild = (i, px) => `<svg class="and" style="width:${px}px;height:${px}px" viewBox="0 0 48 48" aria-hidden="true">${(ANDENKEN[i] || ANDENKEN[14])[1]}</svg>`;

const STEP = 136, FUSS = 96, KOPF = 190;
const weg = i => 50 + 25 * Math.sin(i * 1.15 + .4) + 4 * Math.sin(i * .37); // waagerechte Lage in Prozent
const schloss = '<svg class="zu" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
// orte: { name, bg, gut, alle, offen, hier }; bei: Nummer der Welt, ab der die Weltreise beginnt
export function karte(orte, bei) {
  const H = FUSS + KOPF + (orte.length - 1) * STEP, y = i => H - FUSS - i * STEP; let baender = '', orteH = '';
  const linie = (a, b) => { let d = ''; for (let i = a; i <= b + 1e-6; i += .1) d += (d ? 'L' : 'M') + weg(i).toFixed(2) + ' ' + y(i).toFixed(1); return d; };
  const fertig = orte.filter(o => o.gut === o.alle).length, jetzt = Math.max(0, orte.findIndex(o => o.hier)), bis = Math.max(jetzt, orte.findLastIndex(o => o.gut > 0));
  orte.forEach((o, i) => { // Landschaftsstreifen mit Hügelkante, von oben nach unten gestapelt
    const t = i === orte.length - 1 ? 0 : y(i) - STEP / 2 - 12;
    baender += `<div class="land" style="top:${t}px;height:${(i ? y(i - 1) - STEP / 2 + 34 : H) - t}px;color:${o.bg};z-index:${orte.length - i}">${i === orte.length - 1 ? '' : `<svg viewBox="0 0 400 40" preserveAspectRatio="none"><path d="${['M0 40V18C60-6 120 4 190 20S330 34 400 10V40z', 'M0 40V10C80 34 140 26 210 12S340 0 400 22V40z', 'M0 40V24C50 6 90 4 150 18S250 34 300 16 370 6 400 14V40z'][i % 3]}" fill="currentColor"/></svg>`}</div>`;
    const voll = o.gut === o.alle, k = `${o.gut} von ${o.alle}`;
    orteH += `<button class="ort${voll ? ' voll' : ''}${o.offen ? '' : ' dicht'}${o.hier ? ' hier' : ''}" data-w="${i}" style="left:${weg(i).toFixed(2)}%;top:${y(i)}px" aria-label="${o.name}, ${o.offen ? k + ' gelöst' : 'noch gesperrt'}${voll ? ', Andenken: ' + ANDENKEN[i]?.[0] : ''}"><span class="mund">${bild(i, 54)}${o.offen ? '' : schloss}</span><span class="tafel">${o.name}${voll ? '' : `<small>${o.gut}/${o.alle}</small>`}</span></button>`;
    if (i === bei) orteH += `<div class="tor" style="top:${y(i) + STEP / 2 + 9}px">Hier beginnt die Weltreise</div>`;
  });
  return { fertig, jetzt, y, html: `<div class="gelaende" style="height:${H}px">${baender}<div class="spalte"><svg class="weg" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="${linie(0, orte.length - .1)}"/><path class="b" d="${linie(0, orte.length - .1)}"/><path class="c" d="${linie(0, Math.max(.1, bis))}"/></svg><div class="tor" style="top:52px">Die Reise geht weiter …</div>${orteH}</div></div>` };
}
