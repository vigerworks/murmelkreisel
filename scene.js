// 3D-Bausteine: Holz, Glas, Murmeln (aus Marble Attaq), Bahn und Röhren.
import * as T from './three.module.min.js';
import { at, EDGE, slot, tubeLen, HID, ICE, STONE, barred, JAR, BEREICH, QUAD, id, muldenmass, WEG } from './core.js';
export { T };

export const BALL = .44;
export const COLORS = [0, '#d8203a', '#ffd000', '#1759d6', '#0d8a4c', '#8a34c9', '#f7f4ee', '#12bfd0', '#ff66a8', '#262a33', '#9be02a', '#d8203a', '#ffd000', '#1759d6', '#0d8a4c'];
export const PLAIN = 10; // ab 11 gestreifte Sorten
export const NAMES = ['', 'Rot', 'Gelb', 'Blau', 'Grün', 'Violett', 'Weiß', 'Türkis', 'Pink', 'Schwarz', 'Hellgrün', 'Rot gestreift', 'Gelb gestreift', 'Blau gestreift', 'Grün gestreift'];
// Welten: Hintergrund, Hölzer (Brett, Rinne, Rahmen), Licht, Flocken
export const WORLDS = [
  { name: 'Werkstatt', bg: '#8ec7d2', plate: 'birch', groove: 'cherry', rim: 'walnut', env: .75, sun: '#fff1d8', power: 2.5, sky: '#ffffff' },
  { name: 'Garten', bg: '#b9cf7a', plate: 'oak', groove: 'moss', rim: 'walnut', env: .75, sun: '#fff6c9', power: 2.6, sky: '#f4ffe0', bits: ['#ffffff', .3, -.25] },
  { name: 'Abend', bg: '#ea7b5a', plate: 'cherry', groove: 'birch', rim: 'ebony', env: .7, sun: '#ffd09a', power: 2.7, sky: '#ffd9c4' },
  { name: 'Winter', bg: '#a9c9e6', plate: 'ash', groove: 'blue', rim: 'slate', env: .8, sun: '#eef6ff', power: 2.3, sky: '#e6f2ff', bits: ['#ffffff', .4, -1.1] },
  { name: 'Nacht', bg: '#232a5c', plate: 'slate', groove: 'walnut', rim: 'ebony', env: .62, sun: '#cfdcff', power: 1.9, sky: '#8f9fe6', bits: ['#ffe28a', .32, .18] },
  { name: 'Meer', bg: '#3fb0c4', plate: 'ash', groove: 'teal', rim: 'blue', env: .8, sun: '#fffbe6', power: 2.5, sky: '#d8fbff', bits: ['#ffffff', .28, .7] },
  { name: 'Wüste', bg: '#f1c472', plate: 'oak', groove: 'cherry', rim: 'terra', env: .75, sun: '#fff0c0', power: 2.9, sky: '#ffeecb' },
  { name: 'Nebelwald', bg: '#6d8f86', plate: 'moss', groove: 'oak', rim: 'ebony', env: .8, sun: '#eaf5e8', power: 1.9, sky: '#dcefe6', bits: ['#ffffff', .5, .12] },
  { name: 'Gletscher', bg: '#d5ecf5', plate: 'blue', groove: 'ash', rim: 'slate', env: .85, sun: '#ffffff', power: 2.3, sky: '#eefaff', bits: ['#ffffff', .4, -1.6] },
  { name: 'Vulkan', bg: '#5a1f24', plate: 'ebony', groove: 'terra', rim: 'walnut', env: .7, sun: '#ffc49a', power: 2.4, sky: '#ff9a7a', bits: ['#ff8a3c', .34, .9] },
  { name: 'Kirschblüte', bg: '#f5bccf', plate: 'ash', groove: 'pink', rim: 'walnut', env: .8, sun: '#fff4ee', power: 2.4, sky: '#ffeef4', bits: ['#ff8fb3', .42, -.7] },
  { name: 'Kristallhöhle', bg: '#3c2c63', plate: 'plum', groove: 'slate', rim: 'ebony', env: .72, sun: '#e9dcff', power: 2.1, sky: '#b9a2ff', bits: ['#b8f1ff', .3, .15] },
  { name: 'Steinbruch', bg: '#b7ab98', plate: 'stone', groove: 'cherry', rim: 'slate', env: .75, sun: '#fff3dd', power: 2.5, sky: '#f3ece0' },
  { name: 'Herbst', bg: '#dd9440', plate: 'walnut', groove: 'oak', rim: 'ebony', env: .75, sun: '#ffdca6', power: 2.7, sky: '#ffe2bd', bits: ['#ffd45e', .45, -.8] },
  { name: 'Sternenhimmel', bg: '#10173a', plate: 'slate', groove: 'plum', rim: 'ebony', env: .65, sun: '#dfe6ff', power: 2, sky: '#8ea0ff', bits: ['#ffffff', .22, .05] },
  { name: 'Dschungel', bg: '#3f9a5c', plate: 'walnut', groove: 'moss', rim: 'ebony', env: .75, sun: '#fff7cf', power: 2.6, sky: '#d9ffd9', bits: ['#d8ff8a', .3, .2] },
  { name: 'Burg', bg: '#8b95a8', plate: 'stone', groove: 'slate', rim: 'walnut', env: .75, sun: '#fff4e0', power: 2.4, sky: '#e6ecf7' },
  { name: 'Zitrushain', bg: '#ffe07a', plate: 'ash', groove: 'citrus', rim: 'moss', env: .8, sun: '#fffbe0', power: 2.4, sky: '#fff8d6', bits: ['#ffffff', .4, -.5] },
  { name: 'Lavendelfeld', bg: '#b8a4ea', plate: 'birch', groove: 'plum', rim: 'walnut', env: .8, sun: '#fff0f8', power: 2.4, sky: '#f1e8ff', bits: ['#8a5cd6', .34, .25] },
  { name: 'Polarlicht', bg: '#0f3b4a', plate: 'blue', groove: 'teal', rim: 'ebony', env: .7, sun: '#d8fff0', power: 2.1, sky: '#7dffd0', bits: ['#8affc9', .34, .35] },
  { name: 'Uhrwerk', bg: '#c9a15a', plate: 'walnut', groove: 'amber', rim: 'ebony', env: .8, sun: '#fff0cc', power: 2.6, sky: '#ffefcf' },
  { name: 'Korallenriff', bg: '#2aa6b8', plate: 'ash', groove: 'coral', rim: 'teal', env: .8, sun: '#fffbe8', power: 2.5, sky: '#d2fbff', bits: ['#ffffff', .3, .6] },
  { name: 'Pilzwald', bg: '#5f7a52', plate: 'oak', groove: 'terra', rim: 'moss', env: .78, sun: '#f6ffdc', power: 2.2, sky: '#e2f3d2', bits: ['#ffe9a8', .3, .12] },
  { name: 'Eispalast', bg: '#bcd9f2', plate: 'slate', groove: 'ash', rim: 'blue', env: .85, sun: '#f4faff', power: 2.3, sky: '#eaf5ff', bits: ['#ffffff', .38, -.9] },
  { name: 'Mondbasis', bg: '#2b2f3f', plate: 'stone', groove: 'slate', rim: 'ebony', env: .72, sun: '#eef2ff', power: 2.2, sky: '#aab8e8', bits: ['#ffffff', .2, .04] },
  { name: 'Windmühlen', bg: '#9fd0ea', plate: 'birch', groove: 'blue', rim: 'cherry', env: .8, sun: '#fff6dc', power: 2.5, sky: '#f0faff', bits: ['#ffffff', .36, .3] },
  { name: 'Jahrmarkt', bg: '#c23a52', plate: 'ash', groove: 'teal', rim: 'plum', env: .75, sun: '#ffe9c4', power: 2.5, sky: '#ffd9c8', bits: ['#ffe45e', .36, .55] },
  { name: 'Wolkenreich', bg: '#b7d8f7', plate: 'ash', groove: 'blue', rim: 'birch', env: .85, sun: '#fffdf2', power: 2.3, sky: '#ffffff', bits: ['#ffffff', .7, .08] },
  { name: 'Teegarten', bg: '#a8c39a', plate: 'cherry', groove: 'moss', rim: 'ebony', env: .78, sun: '#fff5dc', power: 2.4, sky: '#eefbe6', bits: ['#f6fff0', .34, -.35] },
  { name: 'Drachenhort', bg: '#4a1430', plate: 'walnut', groove: 'moss', rim: 'ebony', env: .74, sun: '#ffd59a', power: 2.6, sky: '#ff9f86', bits: ['#ffc23c', .32, .4] },
  { name: 'Leuchtturm', bg: '#6fb7dd', plate: 'ash', groove: 'coral', rim: 'blue', env: .8, sun: '#fff8e0', power: 2.5, sky: '#eefaff', bits: ['#ffffff', .4, .25] },
  { name: 'Bambuswald', bg: '#9cc069', plate: 'birch', groove: 'moss', rim: 'oak', env: .78, sun: '#fbffd8', power: 2.4, sky: '#eaffd2', bits: ['#f3ffc9', .32, -.3] },
  { name: 'Schokoladenfabrik', bg: '#e8b39b', plate: 'walnut', groove: 'birch', rim: 'ebony', env: .78, sun: '#fff0de', power: 2.5, sky: '#ffe9dc', bits: ['#ffffff', .3, -.4] },
  { name: 'Bibliothek', bg: '#6a3b34', plate: 'cherry', groove: 'slate', rim: 'walnut', env: .74, sun: '#ffe6bd', power: 2.5, sky: '#ffd8b5', bits: ['#ffdf9e', .22, .1] },
  { name: 'Nordmeer', bg: '#2d5573', plate: 'slate', groove: 'teal', rim: 'ash', env: .78, sun: '#eaf6ff', power: 2.3, sky: '#bfe3ff', bits: ['#ffffff', .42, -1.3] },
  { name: 'Zirkus', bg: '#f0c04a', plate: 'birch', groove: 'blue', rim: 'coral', env: .8, sun: '#fff6d8', power: 2.5, sky: '#fff3cf', bits: ['#ffffff', .36, -.4] },
  { name: 'Bonbonladen', bg: '#f7a8c4', plate: 'ash', groove: 'teal', rim: 'pink', env: .82, sun: '#fff4f0', power: 2.4, sky: '#fff0f6', bits: ['#ffffff', .4, .3] },
  { name: 'Güterbahnhof', bg: '#8d9aa6', plate: 'oak', groove: 'slate', rim: 'walnut', env: .76, sun: '#fff2dc', power: 2.5, sky: '#e8eef4', bits: ['#ffffff', .5, .35] },
  { name: 'Bergdorf', bg: '#7fb3a2', plate: 'cherry', groove: 'ash', rim: 'moss', env: .78, sun: '#fff8e2', power: 2.5, sky: '#e6fff4', bits: ['#ffffff', .34, -.6] },
  { name: 'Feuerwerk', bg: '#1b1740', plate: 'slate', groove: 'pink', rim: 'ebony', env: .7, sun: '#ffe9f2', power: 2.2, sky: '#a894ff', bits: ['#ffd76a', .34, .7] },
  { name: 'Baumhaus', bg: '#8fc47a', plate: 'oak', groove: 'cherry', rim: 'moss', env: .8, sun: '#fff8d6', power: 2.5, sky: '#effbdc', bits: ['#f7ffd0', .34, -.35] },
  { name: 'Leuchtkäfer', bg: '#17382f', plate: 'walnut', groove: 'moss', rim: 'oak', env: .72, sun: '#f2ffd0', power: 2.3, sky: '#a8e0b0', bits: ['#d8ff5a', .4, .22] },
  { name: 'Raumstation', bg: '#26304d', plate: 'ash', groove: 'slate', rim: 'blue', env: .82, sun: '#ffffff', power: 2.4, sky: '#c8d6ff', bits: ['#ffffff', .16, .05] },
  { name: 'Geisterschloss', bg: '#51407a', plate: 'slate', groove: 'plum', rim: 'ebony', env: .74, sun: '#efe4ff', power: 2.3, sky: '#c9b2ff', bits: ['#e6dcff', .55, .3] },
  { name: 'Goldmine', bg: '#b9793a', plate: 'walnut', groove: 'stone', rim: 'terra', env: .78, sun: '#ffeabf', power: 2.6, sky: '#ffdca8', bits: ['#ffd44a', .3, .2] },
  { name: 'Schatzinsel', bg: '#4fbfc4', plate: 'birch', groove: 'terra', rim: 'walnut', env: .82, sun: '#fff4cf', power: 2.6, sky: '#eafcff', bits: ['#ffe58a', .3, .25] },
  { name: 'Galaxie', bg: '#231a4e', plate: 'slate', groove: 'blue', rim: 'plum', env: .76, sun: '#f0eaff', power: 2.3, sky: '#b7a6ff', bits: ['#ffffff', .26, .08] },
  { name: 'Wolkenkratzer', bg: '#8fb1cc', plate: 'ash', groove: 'slate', rim: 'coral', env: .84, sun: '#ffffff', power: 2.5, sky: '#f2f8ff', bits: ['#ffffff', .3, .3] },
  { name: 'Regenbogen', bg: '#f6c9de', plate: 'birch', groove: 'moss', rim: 'pink', env: .84, sun: '#fffbe8', power: 2.5, sky: '#fff4fb', bits: ['#ffffff', .38, -.4] },
  { name: 'Goldener Palast', bg: '#7a1f3a', plate: 'cherry', groove: 'ebony', rim: 'amber', env: .8, sun: '#ffe2a0', power: 2.7, sky: '#ffc58a', bits: ['#ffd75a', .36, .5] },
  // Weltreise
  { name: 'Ägypten', bg: '#e9b65a', plate: 'birch', groove: 'terra', rim: 'blue', env: .8, sun: '#fff1c4', power: 2.8, sky: '#fff0cc', bits: ['#fff3c9', .26, .2] },
  { name: 'Venedig', bg: '#5fa9b5', plate: 'ash', groove: 'coral', rim: 'ebony', env: .82, sun: '#fff3dc', power: 2.5, sky: '#e8fbff', bits: ['#ffffff', .3, .4] },
  { name: 'Kenia', bg: '#d9763a', plate: 'oak', groove: 'moss', rim: 'ebony', env: .78, sun: '#ffe2ae', power: 2.7, sky: '#ffd9ae', bits: ['#ffe9a8', .3, .3] },
  { name: 'Indien', bg: '#d9487d', plate: 'birch', groove: 'amber', rim: 'plum', env: .82, sun: '#fff0d4', power: 2.5, sky: '#ffe3ee', bits: ['#ffd23c', .4, -.5] },
  { name: 'Island', bg: '#5b7f8f', plate: 'stone', groove: 'slate', rim: 'moss', env: .82, sun: '#f1f8ff', power: 2.4, sky: '#d8ecf5', bits: ['#ffffff', .38, .8] },
  { name: 'Griechenland', bg: '#4a97d6', plate: 'birch', groove: 'blue', rim: 'terra', env: .82, sun: '#fff6de', power: 2.7, sky: '#eaf6ff', bits: ['#ffffff', .28, .3] },
  { name: 'Schottland', bg: '#7f9a5c', plate: 'oak', groove: 'slate', rim: 'plum', env: .8, sun: '#f6f3e2', power: 2.3, sky: '#e2ecd8', bits: ['#d9b8ff', .3, .4] },
  { name: 'Mexiko', bg: '#2fa79a', plate: 'birch', groove: 'coral', rim: 'amber', env: .8, sun: '#fff0cc', power: 2.7, sky: '#dffaf2', bits: ['#ff7fae', .36, .5] },
  { name: 'China', bg: '#b5303a', plate: 'ash', groove: 'amber', rim: 'ebony', env: .82, sun: '#fff0d8', power: 2.5, sky: '#ffe0da', bits: ['#ffd23c', .36, -.4] },
  { name: 'Brasilien', bg: '#43a552', plate: 'birch', groove: 'amber', rim: 'blue', env: .82, sun: '#fff4cf', power: 2.6, sky: '#e6ffe0', bits: ['#ffe14a', .36, .6] },
  { name: 'Japan', bg: '#e6a3ab', plate: 'ash', groove: 'coral', rim: 'ebony', env: .84, sun: '#fff4ea', power: 2.4, sky: '#fff0f3', bits: ['#ffffff', .36, -.35] },
  { name: 'Kanada', bg: '#a8432f', plate: 'oak', groove: 'slate', rim: 'ebony', env: .8, sun: '#ffeed6', power: 2.5, sky: '#ffe0d0', bits: ['#ffb14a', .4, -.5] },
  { name: 'Australien', bg: '#d08a4a', plate: 'birch', groove: 'terra', rim: 'plum', env: .8, sun: '#fff0cf', power: 2.7, sky: '#ffe8cc', bits: ['#ffe6b0', .28, .2] },
  { name: 'Türkei', bg: '#7a8fd0', plate: 'birch', groove: 'amber', rim: 'terra', env: .84, sun: '#fff0dc', power: 2.5, sky: '#eef0ff', bits: ['#ffffff', .3, .5] },
  { name: 'Peru', bg: '#4f8f6a', plate: 'stone', groove: 'coral', rim: 'plum', env: .82, sun: '#fff3d6', power: 2.6, sky: '#e4ffe9', bits: ['#ffd23c', .32, .4] },
  { name: 'Frankreich', bg: '#8f86c8', plate: 'birch', groove: 'blue', rim: 'plum', env: .84, sun: '#fff2e2', power: 2.5, sky: '#f1edff', bits: ['#ffffff', .3, .3] },
  { name: 'Marokko', bg: '#c96a48', plate: 'ash', groove: 'slate', rim: 'amber', env: .82, sun: '#fff0d2', power: 2.7, sky: '#ffe6d2', bits: ['#ffd98a', .28, .2] },
  { name: 'Thailand', bg: '#2f9c93', plate: 'oak', groove: 'amber', rim: 'ebony', env: .82, sun: '#fff4d2', power: 2.6, sky: '#dcfff8', bits: ['#ffd1e6', .34, -.35] },
  { name: 'Neuseeland', bg: '#6aa84f', plate: 'stone', groove: 'terra', rim: 'ebony', env: .84, sun: '#fff8e0', power: 2.6, sky: '#eaffdf', bits: ['#ffffff', .3, .5] },
  { name: 'Finnland', bg: '#7fb0cc', plate: 'birch', groove: 'slate', rim: 'blue', env: .86, sun: '#f4f8ff', power: 2.4, sky: '#eef8ff', bits: ['#ffffff', .34, -.4] },
  { name: 'Spanien', bg: '#d2553f', plate: 'ash', groove: 'citrus', rim: 'terra', env: .82, sun: '#fff0cf', power: 2.7, sky: '#ffe4d2', bits: ['#ffd98a', .3, .3] },
  { name: 'Norwegen', bg: '#3f6f8f', plate: 'birch', groove: 'coral', rim: 'slate', env: .84, sun: '#eef7ff', power: 2.4, sky: '#d8efff', bits: ['#ffffff', .32, -.5] },
  { name: 'Hawaii', bg: '#1fa8b8', plate: 'oak', groove: 'pink', rim: 'teal', env: .84, sun: '#fff6d8', power: 2.7, sky: '#d8fbff', bits: ['#ffd1e6', .34, .3] },
  { name: 'Nepal', bg: '#8aa0c8', plate: 'cherry', groove: 'blue', rim: 'amber', env: .86, sun: '#fffaf0', power: 2.6, sky: '#eef3ff', bits: ['#ffffff', .32, -.6] },
  { name: 'Madagaskar', bg: '#b98a3a', plate: 'stone', groove: 'moss', rim: 'walnut', env: .82, sun: '#ffeec0', power: 2.7, sky: '#fff0cc', bits: ['#ffe9a8', .3, .3] },
  { name: 'Portugal', bg: '#2f78b8', plate: 'birch', groove: 'terra', rim: 'blue', env: .84, sun: '#fff6de', power: 2.6, sky: '#e2f2ff', bits: ['#ffffff', .3, .3] },
  { name: 'Irland', bg: '#3c9a5c', plate: 'ash', groove: 'moss', rim: 'walnut', env: .84, sun: '#fbffe8', power: 2.5, sky: '#e2ffea', bits: ['#d8ffb0', .32, -.4] },
  { name: 'Südafrika', bg: '#d98a34', plate: 'oak', groove: 'coral', rim: 'ebony', env: .82, sun: '#fff0cc', power: 2.7, sky: '#ffeed0', bits: ['#ffe2a0', .3, .25] },
  { name: 'Mongolei', bg: '#6fa3a8', plate: 'cherry', groove: 'citrus', rim: 'slate', env: .85, sun: '#fff8e6', power: 2.6, sky: '#e8fbff', bits: ['#ffffff', .3, -.6] },
  { name: 'Kuba', bg: '#d9577f', plate: 'stone', groove: 'teal', rim: 'plum', env: .84, sun: '#fff0d8', power: 2.7, sky: '#ffe4ee', bits: ['#ffe08a', .32, .35] },
  { name: 'Vietnam', bg: '#4f9f6a', plate: 'oak', groove: 'citrus', rim: 'terra', env: .83, sun: '#fff8d8', power: 2.6, sky: '#e6ffe4', bits: ['#ffd98a', .32, .3] },
  { name: 'Schweiz', bg: '#c8424a', plate: 'birch', groove: 'coral', rim: 'walnut', env: .85, sun: '#fffaf0', power: 2.5, sky: '#ffeef0', bits: ['#ffffff', .32, -.5] },
  { name: 'Jordanien', bg: '#c9785a', plate: 'stone', groove: 'terra', rim: 'plum', env: .82, sun: '#ffeccc', power: 2.7, sky: '#ffe8d8', bits: ['#ffe2b8', .3, .25] },
  { name: 'Chile', bg: '#4a74b8', plate: 'cherry', groove: 'amber', rim: 'slate', env: .84, sun: '#f8f6ff', power: 2.5, sky: '#e0e8ff', bits: ['#ffffff', .28, -.35] },
  { name: 'Antarktis', bg: '#8fc9e0', plate: 'ash', groove: 'teal', rim: 'blue', env: .87, sun: '#f2f9ff', power: 2.4, sky: '#f0faff', bits: ['#ffffff', .36, -.7] },
  { name: 'Dänemark', bg: '#b8404c', plate: 'ash', groove: 'blue', rim: 'slate', env: .85, sun: '#fff8ee', power: 2.5, sky: '#ffeef0', bits: ['#ffffff', .3, -.3] },
  { name: 'Indonesien', bg: '#2f8f86', plate: 'cherry', groove: 'citrus', rim: 'walnut', env: .83, sun: '#fff4d0', power: 2.6, sky: '#dcfff6', bits: ['#ffe27a', .32, .3] },
  { name: 'Argentinien', bg: '#6fb0e0', plate: 'oak', groove: 'blue', rim: 'terra', env: .86, sun: '#fff8e4', power: 2.6, sky: '#eaf6ff', bits: ['#ffffff', .3, .25] },
  { name: 'Österreich', bg: '#4f8f5a', plate: 'birch', groove: 'coral', rim: 'slate', env: .85, sun: '#fffaf0', power: 2.5, sky: '#eefbee', bits: ['#ffffff', .28, -.35] },
  { name: 'Kolumbien', bg: '#d8a02c', plate: 'cherry', groove: 'teal', rim: 'plum', env: .82, sun: '#fff2c8', power: 2.6, sky: '#fff6da', bits: ['#7a4a22', .3, .3] }
];

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

function woodTex(base, dark, light) {
  const t = tex(canvas(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const y = rnd() * h, a = 3 + rnd() * 9, f = .006 + rnd() * .008, p = rnd() * 6;
      g.strokeStyle = rnd() < .6 ? dark : light; g.globalAlpha = .08 + rnd() * .22; g.lineWidth = .6 + rnd() * 3.2;
      g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * f + p) * a); g.stroke();
    }
  }));
  t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

function envMap(renderer) {
  const s = new T.Scene(); s.background = new T.Color('#8d8177');
  const box = (x, y, z, w, h, i, c = '#ffffff') => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(-5, 8, 3, 5, 5, 9); box(7, 5, -4, 3, 7, 4, '#ffe2b8'); box(0, 4, 10, 9, 2, 2.5, '#dff1ff'); box(0, -8, 0, 20, 20, .5, '#a5673f');
  const p = new T.PMREMGenerator(renderer), e = p.fromScene(s, .03).texture; p.dispose(); return e;
}

// Eisblock: dicke weiße Reifkanten, blaues Eis, Risse; in der Mitte bleibt die Murmelfarbe erkennbar
function iceTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = 'rgba(120,205,255,.1)'; g.fillRect(0, 0, 128, 128);
  const f = g.createRadialGradient(64, 64, 48, 64, 64, 88); f.addColorStop(0, 'rgba(235,250,255,0)'); f.addColorStop(1, 'rgba(235,250,255,.95)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#1f7fc4'; g.lineWidth = 7; g.strokeRect(1, 1, 126, 126); g.strokeStyle = '#fff'; g.lineWidth = 11; g.strokeRect(9, 9, 110, 110);
  g.lineCap = 'round'; g.lineWidth = 5; for (const p of [[14, 34, 30, 40, 36, 54], [112, 96, 96, 88, 90, 74]]) { g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
export function makeKit(renderer) {
  const env = envMap(renderer);
  const birch = woodTex('#edd3ab', '#b98a55', '#fff0d2'), cherry = woodTex('#b8683d', '#6e3216', '#dd9565'), walnut = woodTex('#5b3422', '#2c150b', '#855138');
  const std = (o) => new T.MeshStandardMaterial({ roughness: .55, ...o });
  const mat = {
    birch: std({ map: birch }), cherry: std({ map: cherry }), walnut: std({ map: walnut, roughness: .5 }),
    oak: std({ map: woodTex('#dcb67e', '#93652f', '#f3d9a8') }), ash: std({ map: woodTex('#ece6da', '#b3a58d', '#ffffff') }), moss: std({ map: woodTex('#6f8f45', '#3d5722', '#9dbb6c') }),
    blue: std({ map: woodTex('#4f7fae', '#29507a', '#8bb4d8') }), slate: std({ map: woodTex('#56628c', '#343d63', '#7d89b5') }), ebony: std({ map: woodTex('#33241f', '#160d0a', '#5a4238'), roughness: .45 }),
    teal: std({ map: woodTex('#2f9a94', '#176862', '#7fd0c6') }), terra: std({ map: woodTex('#b5532c', '#7a2f14', '#e08a58') }),
    citrus: std({ map: woodTex('#f39a2e', '#bf6812', '#ffc56e') }), schluessel: new T.MeshStandardMaterial({ color: '#ffc61a', roughness: .25, metalness: .35, emissive: '#8a5a00', emissiveIntensity: .5 }), tresor: std({ color: '#25356b', roughness: .45 }), swing: std({ color: '#7a3cff', roughness: .35 }), flow: std({ color: '#12c4ee', roughness: .35 }), lamp: std({ color: '#ff7a1a', roughness: .45 }), wippe: std({ color: '#f3f0e6', roughness: .4 }),
    amber: std({ map: woodTex('#c8842a', '#8a5512', '#eeb35c') }), coral: std({ map: woodTex('#f07a63', '#b94a38', '#ffab98') }),
    pink: std({ map: woodTex('#e489a6', '#b0506f', '#f8bccd') }), plum: std({ map: woodTex('#6d4a80', '#452b57', '#9673a8') }), stone: std({ map: woodTex('#cfc6b6', '#9d9484', '#e9e2d5') }), rock: std({ color: '#7d7a78', roughness: .95, flatShading: true }),
    go: std({ color: '#1fb458', roughness: .4 }), gold: std({ color: '#ffc815', roughness: .3, metalness: .25 }), sign: std({ color: '#d5121e', roughness: .5 }), white: std({ color: '#ffffff', roughness: .6 }),
    bed: std({ map: woodTex('#8d6a4e', '#64452e', '#ab8767'), roughness: .8 }),
    brass: std({ color: '#d9a441', roughness: .3, metalness: .6 }),
    dark: std({ color: '#3a1f12', roughness: .8 }), stahl: std({ color: '#8d98a4', roughness: .26, metalness: .8 }), steel: std({ color: '#cfd3d6', roughness: .25, metalness: .9 }),
    ice: new T.MeshStandardMaterial({ map: iceTex(), roughness: .25, transparent: true, depthWrite: false, emissive: '#7fd0ff', emissiveIntensity: .05 })
  };
  const swirl = (a, b, c) => tex(canvas(256, 128, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      g.strokeStyle = i % 2 ? b : c; g.globalAlpha = .55; g.lineWidth = 4 + (i % 3) * 5; g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, (i + .5) * h / 7 + Math.sin(x / w * Math.PI * 2 + i) * 13); g.stroke();
    }
  }));
  const glass = map => new T.MeshPhysicalMaterial({ map, roughness: .16, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.1 });
  const stripes = c => tex(canvas(256, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) g.fillRect((i + .28) * w / 5, 0, w / 5 * .44, h); }));
  const disc = (c, roughness) => { // Farbscheibe; gestreifte Sorten mit Streifen
    if (c <= PLAIN) return new T.MeshStandardMaterial({ color: COLORS[c], roughness });
    return new T.MeshStandardMaterial({ roughness, map: tex(canvas(64, 64, g => { g.fillStyle = COLORS[c]; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(12, 0, 12, 64); g.fillRect(40, 0, 12, 64); })) });
  };
  const ballMat = COLORS.map((c, i) => {
    if (!i) return null; const k = new T.Color(c), l = k.clone().lerp(new T.Color('#fff'), .28), d = k.clone().lerp(new T.Color(i === 6 ? '#9db4c8' : i === 9 ? '#8fa0c0' : '#000'), .3);
    if (i > PLAIN) return glass(stripes(c)); // breite weiße Streifen, aus jeder Lage zu erkennen
    return glass(swirl(c, '#' + l.getHexString(), '#' + d.getHexString()));
  });
  const grey = new T.MeshPhysicalMaterial({ color: '#8b8580', roughness: .5, clearcoat: .4 });
  const sym = ['', 'kreis', 'dreieck', 'quadrat', 'stern', 'raute', 'kreuz', 'ring', 'herz', 'plus', 'balken', 'kreis', 'quadrat', 'raute', 'stern', 'frage'].map((n, i) => n && new T.SpriteMaterial({
    depthTest: true, map: tex(canvas(96, 96, g => {
      g.translate(48, 48); g.fillStyle = i === 6 || i === 2 || i === 10 ? '#26313d' : '#fff'; g.strokeStyle = g.fillStyle; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath();
      const poly = (k, r1, r2 = r1, o = 0) => { for (let j = 0; j < k; j++) { const a = j / k * 6.2832 - 1.5708 + o, r = j % 2 ? r2 : r1; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); };
      if (n === 'kreis') { g.arc(0, 0, 19, 0, 7); g.fill(); } if (n === 'dreieck') poly(3, 27); if (n === 'quadrat') poly(4, 27, 27, .785); if (n === 'stern') poly(10, 29, 13); if (n === 'raute') poly(4, 28, 19);
      if (n === 'kreuz') { g.moveTo(-16, -16); g.lineTo(16, 16); g.moveTo(16, -16); g.lineTo(-16, 16); g.stroke(); } if (n === 'ring') { g.arc(0, 0, 17, 0, 7); g.stroke(); }
      if (n === 'plus') { g.moveTo(-20, 0); g.lineTo(20, 0); g.moveTo(0, -20); g.lineTo(0, 20); g.stroke(); }
      if (n === 'herz') { g.moveTo(0, 24); g.bezierCurveTo(-42, -4, -20, -32, 0, -10); g.bezierCurveTo(20, -32, 42, -4, 0, 24); g.fill(); } if (n === 'balken') { g.moveTo(-20, 0); g.lineTo(20, 0); g.stroke(); }
      if (n === 'frage') { g.font = '800 68px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 4); }
    }))
  }));
  const sph = new T.SphereGeometry(BALL, 32, 20), iceG = new T.BoxGeometry(.9, .9, .9);
  const up = new T.Vector3(0, .85, .55).normalize().multiplyScalar(BALL * 1.06);

  // Murmel = Gruppe (steht) + Kugel (rollt) + Symbol + Eis
  function marble(v, symbols) {
    const g = new T.Group(), f = v & 15, m = new T.Mesh(sph, ballMat[f]);
    m.castShadow = true; m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    const s = new T.Sprite(sym[f]); s.position.copy(up); s.scale.setScalar(.5);
    g.add(m, s); g.userData = { f, m, s, hidden: !!(v & HID), ice: null };
    if (v & ICE) { const i = new T.Mesh(iceG, mat.ice); i.renderOrder = 2; g.add(i); g.userData.ice = i; }
    look(g, symbols); return g;
  }
  // Stahlkugel: Drei dicke Stahlreifen um die Glasmurmel, aus jeder Lage zu erkennen; sie rollen mit
  const reif = new T.TorusGeometry(BALL - .005, .068, 10, 36), niet = new T.SphereGeometry(.115, 12, 10);
  function panzer(b) {
    const k = b.userData.m; for (const [x, y] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const o = new T.Mesh(reif, mat.stahl); o.rotation.set(x, y, 0); o.castShadow = true; k.add(o); }
    for (const a of ['x', 'y', 'z']) for (const s of [-1, 1]) { const o = new T.Mesh(niet, mat.stahl); o.position[a] = s * (BALL + .01); k.add(o); }
  }
  // Kette zwischen zwei Murmeln: Glieder liegen als Bogen über dem Brett, jede Murmel trägt einen Reif im selben Metall
  const metall = ['#ffc02e', '#e3ebf3', '#e8824a'].map(c => std({ color: c, roughness: .22, metalness: .75, emissive: c, emissiveIntensity: .12 })), glied = new T.TorusGeometry(.125, .042, 8, 16).scale(1.4, 1, 1), schelle = new T.TorusGeometry(BALL + .035, .07, 10, 32).rotateX(Math.PI / 2);
  const hilf = new T.Object3D(), GLIEDER = 80;
  function reifen(b, nr) { const o = new T.Mesh(schelle, metall[(nr - 1) % 3]); o.position.y = .1; o.castShadow = true; b.add(o); b.userData.reif = o; }
  function chain(nr) { const o = new T.InstancedMesh(glied, metall[(nr - 1) % 3], GLIEDER); o.castShadow = true; o.frustumCulled = false; o.count = 0; return o; }
  function strecke(o, a, b, k) { // k: 0 gespannt, 0..1 springt auseinander
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, r0 = BALL - .06, n = Math.min(GLIEDER, Math.max(2, Math.round((l - 2 * r0) / .28))), w = Math.atan2(-dz, dx);
    o.count = n; for (let i = 0; i < n; i++) {
      const q = (r0 + (l - 2 * r0) * (i + .5) / n) / l, z = Math.sin(i * 12.9898) * 43758.5453, u = (z - Math.floor(z) - .5) * 2, bg = Math.sin(q * Math.PI) ** .7 * .62; hilf.position.set(a.x + dx * q - dz / l * (u * k * 1.6 + bg), a.y + (b.y - a.y) * q + .5 + Math.sin(q * Math.PI) * .3 + Math.sin(k * Math.PI) * (.8 + u * .5), a.z + dz * q + dx / l * (u * k * 1.6 + bg));
      hilf.rotation.set(0, w + u * k * 5, 0); hilf.rotateX((i % 2 ? .35 : 1.25) + k * u * 6); hilf.scale.setScalar(Math.max(.01, 1 - k * k)); hilf.updateMatrix(); o.setMatrixAt(i, hilf.matrix);
    } o.instanceMatrix.needsUpdate = true;
  }
  // Goldener Schlüssel, liegt flach über seiner Murmel
  function key() {
    const k = new T.Group(), put = (geo, x, z, rx = 0, rz = 0) => { const o = new T.Mesh(geo, mat.schluessel); o.position.set(x, 0, z); o.rotation.set(rx, 0, rz); o.castShadow = true; k.add(o); };
    put(new T.TorusGeometry(.19, .065, 10, 24), 0, -.27, Math.PI / 2); put(new T.BoxGeometry(.11, .1, .56), 0, .18); put(new T.BoxGeometry(.2, .1, .09), .12, .28); put(new T.BoxGeometry(.2, .1, .09), .12, .42); k.position.y = .47; return k;
  }
  // Wendebrett: Die Farbe, die auf beiden Seiten liegt, hat ein geschwungenes Goldband mit Flitter im Glas (wie alte Lutz-Murmeln); es rollt mit
  const goldMat = [], gold = f => goldMat[f] ||= glass(tex(canvas(512, 256, (g, w, h) => {
    g.drawImage(ballMat[f].map.image, 0, 0, w, h); const y = x => h / 2 + Math.sin(x / w * Math.PI * 4) * h * .24; g.lineJoin = 'round';
    for (const [c, b] of [['#fffaf0', 50], ['#6b3d00', 38], ['#d99a1c', 30]]) { g.strokeStyle = c; g.lineWidth = b; g.beginPath(); for (let x = -40; x <= w + 40; x += 6) g.lineTo(x, y(x)); g.stroke(); }
    let q = 7; const z = () => (q = q * 16807 % 2147483647) / 2147483647; // immer dasselbe Muster
    for (let k = 0; k < 520; k++) { const x = z() * w; g.fillStyle = ['#fff3b0', '#ffdf62', '#ffc727', '#a96a08'][z() * 4 | 0]; g.beginPath(); g.arc(x, y(x) + (z() - .5) * 23, 1.2 + z() * 2.4, 0, 7); g.fill(); }
  })));
  function wende(b) { b.userData.gold = gold(b.userData.f); look(b, b.userData.s.visible && !b.userData.hidden); }
  function look(g, symbols) {
    const u = g.userData; u.m.material = u.hidden ? grey : u.gold || ballMat[u.f];
    u.s.material = sym[u.hidden ? 15 : u.f]; u.s.visible = u.hidden || symbols; u.s.scale.setScalar(u.hidden ? .64 : .5);
  }
  function flat(geo, scale, ox) { // Holzmaserung von oben auflegen
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / scale + ox, (p.getZ(i) + p.getY(i) * .7) / scale + ox * 1.7);
    return geo;
  }

  const H = .45, TY = .46, CY = H + TY, MY = CY + .08; // H: die Bahn liegt höher als die Röhrenenden; CY, MY: Murmelmitte auf der Bahn und an der Mündung
  const rr = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const slab = (shape, h, m, ox, scale = 6) => { const g = new T.ExtrudeGeometry(shape, { depth: h, bevelSize: .07, bevelThickness: .07, bevelSegments: 3, curveSegments: 20 }); g.rotateX(-Math.PI / 2); const q = new T.Mesh(flat(g, scale, ox), m); q.castShadow = q.receiveShadow = true; return q; };

  // Rinne: Querschnitt entlang der Bahn gezogen; vor den Röhren ist der Außenrand offen
  const TELLER = 1.95; // Halbmesser des Drehtellers
  const KLEIN = .8, MINI = 3.6; // Glastunnel: Maßstab und Länge je wartender Röhre
  const both = {}; function groove(tr, wood, ring = 0, jar = false, disc = []) {
    const gaps = tr.tubes.filter((t, i) => !(disc[i] < 0) && (tr.rings < 2 || !t.ring === !ring)); if (tr.rings > 1) gaps.push({ s: 0, off: 0, wide: .5, side: 1 }); // an der Weiche ist der Rand offen
    if (jar) gaps.push({ s: tr.jar.s, off: 0, wide: .42, side: tr.jar.side }); // zum Sammelglas
    const P = [[-.6, -H - .02], [-.58, .36], [-.52, .41], [-.45, .38], [-.36, .2], [-.2, .08], [0, .04], [.2, .08], [.36, .2], [.45, .38], [.52, .41], [.58, .36], [.6, -H - .02]];
    const N = Math.round(tr.len / .07), base = -H - .02, pos = [], uv = [], ix = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N * tr.len, gap = [0, 0], lift = at(tr, s)[2], th = Math.min(1, Math.max(0, (lift - .1) / .9)), thin = th * th * (3 - 2 * th); // gap: Öffnung im Rand links und rechts
      for (const m of gaps) { let d = Math.abs(s - m.s - m.off); d = Math.min(d, tr.len - d); const q = m.side > 0 ? 1 : 0; gap[q] = Math.max(gap[q], 1 - Math.min(1, Math.max(0, (d - m.wide) / .16))); }
      P.forEach(([o, y], k) => { const [u, v] = at(tr, s, o, ring); const w = Math.abs(o) > .1 ? gap[o > 0 ? 1 : 0] : 0, foot = Math.abs(o) > .59; pos.push(u, foot ? base + H + (lift - .14 - base) * thin : Math.min(y, y + (.07 - y) * w) + H + lift, v); uv.push(s / 5, k / 12 * .4); });
    }
    const K = P.length; for (let i = 0; i < N; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + K; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const cher = both[wood] ??= Object.assign(mat[wood].clone(), { side: T.DoubleSide }); const m = new T.Mesh(g, cher); m.castShadow = m.receiveShadow = true; return m;
  }
  const tubeMat = new T.MeshPhysicalMaterial({ color: '#eefaff', roughness: .05, transparent: true, opacity: .07, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false });
  // Ganzes Spielbrett zu einem Spielzustand
  function table(st, W, symbols) {
    const tr = st.tr, g = new T.Group(); let hu = 0, hv = 0; const grow = (x, z, r) => { hu = Math.max(hu, Math.abs(x) + r); hv = Math.max(hv, Math.abs(z) + r); };
    for (let i = 0; i < 80; i++) { const [x, z] = at(tr, i / 80 * tr.len); grow(x, z, .75); if (tr.rings > 1) grow(-x, z, .75); }
    tr.tubes.forEach((m, t) => { const l = tubeLen(st.cap[t]) + .25; grow(m.x + m.dx * l, m.z + m.dz * l, .45); }); st.disc.forEach((d, t) => { if (d > 0) { const m = tr.tubes[d - 1], l = tubeLen(4) + .72; grow(m.x + m.dx * l, m.z + m.dz * l, .5); } }); if (st.glass || st.rail || st.load.length) grow(tr.jar.x, tr.jar.z, JAR + .12);
    // Glastunnel: Das Brett wächst am oberen Rand um einen Streifen; mitte verschiebt es so, dass es im Bild zentriert bleibt
    const TW = st.platz ? 2.15 : 0, LT = st.platz * MINI + .5; if (TW) hv = Math.max(hv, LT / 2 + .15);
    const q = tr.shape === 'kreis' ? 1.3 : .9;
    const plate = slab(rr(hu * 2 + TW, hv * 2, q), .5, mat[W.plate], .3); plate.position.set(-TW / 2, -.57, 0); g.add(plate);
    const rim = slab(rr(hu * 2 + TW + .24, hv * 2 + .24, q + .12), .3, mat[W.rim], .6); rim.position.set(-TW / 2, -.72, 0); g.add(rim);
    const rings2 = tr.rings > 1 ? [0, 1] : [0]; for (const k of rings2) g.add(groove(tr, W.groove, k, !!(st.glass || st.rail), st.disc));
    // Mittelinsel mit einer Mulde je Farbe
    if (tr.shape === 'acht') for (const s of [-1, 1]) { const o = slab(rr(3.25, 1.0, .49), .16 + H, mat[W.rim], .1); o.position.x = s * 3.92; g.add(o); }
    else if (tr.shape === 'quadrat' || tr.shape === 'rechteck') { const all = st.farben, h = all > 8 ? 1.4 : .8; const o = slab(rr(h, tr.shape === 'quadrat' ? 5.2 : 6.9, .38), .16 + H, mat[W.rim], .1); o.position.x = QUAD - .68 - .02 - h / 2; g.add(o); }
    else for (const ring of rings2) { const p = []; for (let i = 0; i < 140; i++) { const [x, z] = at(tr, i / 140 * tr.len, -.68, ring); p.push(new T.Vector2(x, -z)); } g.add(slab(new T.Shape(p), .16 + H, mat[W.rim], .1)); }
    const mass = muldenmass(tr, st.farben); g.userData.mass = mass; g.userData.bowl = (k, all) => { const [x, z] = tr.bowl(k, all); return [x, .23 + H + BALL * .8 * mass, z]; };
    // Röhre: dreht sich um ihre Mündung. Gruppe p steht, Gruppe q kippt; in q zählt z von der Mündung nach außen
    const chev = new T.Shape(); [[-.16, .2], [.02, .2], [.2, 0], [.02, -.2], [-.16, -.2], [.02, 0]].forEach(([x, y], i) => i ? chev.lineTo(x, y) : chev.moveTo(x, y));
    const cg = new T.ShapeGeometry(chev), cm = new T.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: .8 });
    // Drehteller: Die hintere Röhre liegt um den Mittelpunkt des Paares gedreht daneben, ihre Öffnung zeigt nach außen
    const teller = st.disc.flatMap((d, t) => { if (d <= 0) return []; const u = d - 1, a = tr.tubes[t], b = tr.tubes[u], l = tubeLen(4) / 2; return [{ t, u, k: 0, x: (a.x + b.x) / 2 + a.dx * l, z: (a.z + b.z) / 2 + a.dz * l }]; });
    const ort = tr.tubes.map((m, i) => { const q = teller.find(q => q.u === i); if (!q) return m; const a = tr.tubes[q.t]; return { x: 2 * q.x - a.x, z: 2 * q.z - a.z, dx: -a.dx, dz: -a.dz }; });
    for (const q of teller) {
      const o = q.o = new T.Group(), put = (geo, m, x, y, z, to = o) => { const k = new T.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; to.add(k); return k; }; g.add(o);
      put(new T.CylinderGeometry(TELLER, TELLER + .05, .08, 72), mat[W.groove], q.x, .04, q.z); put(new T.TorusGeometry(TELLER - .04, .05, 8, 72), mat.gold, q.x, .08, q.z).rotation.x = Math.PI / 2; put(new T.CylinderGeometry(.13, .16, .3, 20), mat.gold, q.x, .2, q.z);
      const m = ort[q.u], s = q.schild = new T.Group(); s.position.set(m.x - m.dx * .46, .72, m.z - m.dz * .46); o.add(s); put(new T.CylinderGeometry(.07, .09, .7, 12), mat.gold, 0, -.36, 0, s); put(new T.CylinderGeometry(.42, .46, .16, 32), mat.gold, 0, 0, 0, s); // Zeichen: zwei Pfeile im Kreis
      for (const a0 of [0, Math.PI]) { const r = new T.Mesh(new T.RingGeometry(.2, .29, 20, 1, a0 + .35, 2.2), mat.dark), h = new T.Mesh(new T.CircleGeometry(.15, 3), mat.dark), a = a0 + 2.7; r.rotation.x = h.rotation.x = -Math.PI / 2; r.position.y = h.position.y = .1; h.position.x = Math.cos(a) * .245; h.position.z = -Math.sin(a) * .245; h.rotation.z = a + Math.PI / 2; s.add(r, h); }
    }
    const tubes = ort.map((mo, i) => {
      const p = new T.Group(), q = new T.Group(), cap = st.cap[i], len = tubeLen(cap), mid = len / 2, one = st.oneway[i], veil = st.veil[i]; p.position.set(mo.x, 0, mo.z); p.rotation.y = Math.atan2(mo.dx, mo.dz); q.position.y = MY; p.add(q);
      // Drehröhre: Der ganze Röhrenkörper hängt in seiner Mitte und kann sich überschlagen
      const swing = st.spin[i], hub = swing ? new T.Group() : null, body = swing ? new T.Group() : q; if (swing) { hub.position.z = mid; body.position.z = -mid; hub.add(body); q.add(hub); }
      const add = (geo, m, x, y, z, to = body) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
      const ws = st.wechsel[i], own = ws ? 0 : st.only[i], tint = ws ? disc(ws[0], .35) : own ? disc(own, .35) : one ? mat.steel : swing ? mat.swing : st.flow[i] ? mat.flow : null, duo = st.twin[i] ? mat.gold : st.wippe[i] ? mat.wippe : null, farbig = [];
      add(new T.BoxGeometry(1.02, .09, len), mat.bed, 0, -.5, mid);
      for (const s of [-1, 1]) farbig.push([add(new T.BoxGeometry(ws ? .2 : duo ? .17 : tint ? .14 : .07, ws || duo ? .36 : .26, len), duo || tint || mat[W.groove], s * .54, ws || duo ? -.36 : -.42, mid), mat[W.groove]]);
      const gl = add(new T.CylinderGeometry(.5, .5, len, 28, 1, true), tubeMat, 0, 0, mid); gl.rotation.x = Math.PI / 2; gl.castShadow = gl.receiveShadow = false; gl.renderOrder = 3;
      if (swing) { // beide Enden gleich, dazu Achse mit Zahnrädern und feste Lagerböcke
        add(new T.TorusGeometry(.5, .1, 10, 32), tint, 0, 0, len); add(new T.CylinderGeometry(.5, .5, .06, 28), mat[W.rim], 0, 0, len + .2, q).rotation.x = Math.PI / 2;
        for (const s of [-1, 1]) {
          const w = new T.Group(); w.position.set(s * .66, -.1, mid); body.add(w); add(new T.CylinderGeometry(.3, .3, .1, 24), mat.gold, 0, 0, 0, w).rotation.z = Math.PI / 2;
          for (let j = 0; j < 8; j++) { const a = j / 8 * 2 * Math.PI; add(new T.BoxGeometry(.1, .13, .13), mat.gold, 0, Math.sin(a) * .34, Math.cos(a) * .34, w).rotation.x = -a; }
        }
        const sg = new T.Group(); sg.position.set(0, .2, len + .52); q.add(sg); add(new T.CylinderGeometry(.42, .46, .16, 32), mat.swing, 0, 0, 0, sg); // Zeichen: zwei Pfeile im Kreis
        for (const s of [0, Math.PI]) { const r = new T.Mesh(new T.RingGeometry(.2, .29, 20, 1, s + .35, 2.2), mat.white), h = new T.Mesh(new T.CircleGeometry(.15, 3), mat.white), a = s + 2.7; r.rotation.x = h.rotation.x = -Math.PI / 2; r.position.y = h.position.y = .1; h.position.x = Math.cos(a) * .245; h.position.z = -Math.sin(a) * .245; h.rotation.z = a + Math.PI / 2; sg.add(r, h); }
      } else if (st.flow[i]) { // Durchlaufröhre: hinten offen, darüber zwei Schienen für ankommende Murmeln, Pfeile zeigen den Weg
        add(new T.TorusGeometry(.5, .1, 10, 32), tint, 0, 0, len); const inn = new T.Group(); inn.position.set(0, .2, len + .52); q.add(inn); add(new T.CylinderGeometry(.42, .46, .16, 32), tint, 0, 0, 0, inn);
        for (const z of [-.16, .1]) { const c = new T.Mesh(cg, mat.white); c.rotation.set(-Math.PI / 2, 0, Math.PI / 2); c.scale.setScalar(1.35); c.position.set(0, .1, z); inn.add(c); }
        for (const s of [-1, 1]) { add(new T.CylinderGeometry(.045, .045, len + .3, 10), mat.steel, s * .42, .62, mid - .05).rotation.x = Math.PI / 2; for (const z of [.1, len - .05]) add(new T.CylinderGeometry(.045, .045, .75, 10), mat.steel, s * .46, .27, z); }
        for (let j = 0; j < cap; j++) { const c = new T.Mesh(cg, new T.MeshBasicMaterial({ color: '#7fe6ff' })); c.rotation.set(-Math.PI / 2, 0, Math.PI / 2); c.scale.setScalar(1.5); c.position.set(0, -.44, slot(j, cap)); q.add(c); }
        add(new T.BoxGeometry(.8, H + .1, .16), mat[W.rim], 0, H / 2, len - .15, p);
      } else { const o = add(new T.CylinderGeometry(.55, .55, .3, 28), duo || tint || mat[W.rim], 0, 0, len + .08); o.rotation.x = Math.PI / 2; farbig.push([o, mat[W.rim]]); }
      farbig.push([add(new T.TorusGeometry(.5, tint ? .1 : .055, 10, 32), tint || mat.brass, 0, 0, 0), mat.brass]);
      add(new T.BoxGeometry(1.24, H + .02, .3), mat[W.rim], 0, H / 2 - .01, .2, p); // Auflager
      if (own) { // Farbknauf auf dem Röhrenende
        const d = add(new T.CylinderGeometry(.34, .4, .2, 24), mat.brass, 0, .6, len - .02), b = marble(own, symbols); b.position.set(0, .95, len - .02); b.scale.setScalar(.8); b.children.forEach(c => { if (c.isSprite) c.userData.turn = p.rotation.y; }); q.add(b);
      }
      // Wechselschloss: große Murmel = Farbe, die jetzt hineindarf, kleine daneben = die nächste. Im Bild steht die große immer links
      const schloss = []; if (ws) {
        const li = mo.dx > 0 ? -1 : 1, sg = schloss.schild = new T.Group(); sg.position.set(0, .54, len + .1 + .4 * Math.max(0, mo.dx)); q.add(sg); add(new T.BoxGeometry(1.34, .16, .74), mat.gold, 0, 0, 0, sg); add(new T.BoxGeometry(1.22, .04, .62), mat.dark, 0, .09, 0, sg);
        ws.forEach((c, k) => { const b = marble(c, symbols); b.position.y = .42; b.children.forEach(x => { if (x.isSprite) x.userData.turn = p.rotation.y; }); sg.add(b); schloss.push({ c, b, m: disc(c, .35), li, k, ziel: k, da: 1 }); });
      }
      // Sperrfarbe: Verbotsschild mit der Murmel, die nie hineindarf
      let verbot = null; if (st.nie[i]) {
        verbot = new T.Group(); verbot.position.set(0, .56, len + .06 + .4 * Math.max(0, mo.dx)); q.add(verbot); add(new T.CylinderGeometry(.56, .6, .14, 40), mat.white, 0, 0, 0, verbot); const b = marble(st.nie[i], symbols); b.position.y = .4; b.scale.setScalar(.84); b.children.forEach(x => { if (x.isSprite) x.userData.turn = p.rotation.y; }); verbot.add(b);
        add(new T.TorusGeometry(.5, .085, 10, 40), mat.sign, 0, .12, 0, verbot).rotation.x = Math.PI / 2; const o = add(new T.BoxGeometry(1, .07, .1), mat.sign, 0, .82, 0, verbot); o.rotation.y = -p.rotation.y + Math.PI / 4;
      }
      const bars = new T.Group(); if (one) { // Einbahnröhre: Gitter vor der Mündung, Pfeile zeigen nach draußen
        for (const x of [-.26, 0, .26]) add(new T.CylinderGeometry(.06, .06, x ? .84 : 1, 10), mat.steel, x, 0, 0, bars); add(new T.CylinderGeometry(.05, .05, .96, 10), mat.steel, 0, 0, 0, bars).rotation.z = Math.PI / 2; q.add(bars);
        add(new T.CylinderGeometry(.5, .5, .1, 32), mat.sign, 0, .62, len - .05); add(new T.BoxGeometry(.66, .06, .17), mat.white, 0, .68, len - .05).userData.level = p.rotation.y; // Zeichen „Einfahrt verboten“
        for (let j = 0; j < cap; j++) { const c = new T.Mesh(cg, new T.MeshBasicMaterial({ color: '#fff' })); c.rotation.set(-Math.PI / 2, 0, Math.PI / 2); c.scale.setScalar(1.5); c.position.set(0, -.44, slot(j, cap)); q.add(c); }
      }
      const slats = [], bulb = st.flap[i] ? add(new T.SphereGeometry(.27, 20, 14), new T.MeshStandardMaterial({ roughness: .3 }), 0, .68, len) : null;
      if (bulb) { // Klappenröhre: Lamellen schieben sich beim Öffnen nach hinten, die Ampel zeigt den Zustand
        add(new T.CylinderGeometry(.3, .36, .16, 20), mat.brass, 0, .52, len); for (let j = 0; j <= cap; j++) { const o = add(new T.BoxGeometry(1.16, .1, .2), mat.lamp, 0, .54, 0); o.userData.z = [j < cap ? slot(j, cap) - .45 : slot(0, cap) + .45, len - .06 + .05 * j]; slats.push(o); }
      }
      let hatch = null; if (veil) { // Klappe über einer verborgenen Röhre, darauf die Farbe, die sie öffnet
        hatch = new T.Group(); hatch.position.set(mo.x + mo.dx * (mid + .1), 0, mo.z + mo.dz * (mid + .1)); hatch.rotation.y = p.rotation.y; g.add(hatch);
        add(new T.BoxGeometry(1.2, .14, len), veil === BEREICH ? mat.tresor : mat[W.rim], 0, .07, 0, hatch); for (const s of [-1, 1]) { add(new T.BoxGeometry(.09, .2, len + .09), mat.brass, s * .6, .1, 0, hatch); add(new T.BoxGeometry(1.29, .2, .09), mat.brass, 0, .1, s * len / 2, hatch); }
        for (const s of [-1, 1]) add(new T.BoxGeometry(1.1, .03, .06), mat.dark, 0, .15, s * len * .3, hatch);
        if (veil === BEREICH) { // abgeschlossener Bereich: goldenes Schild mit Schlüsselloch, aufrecht zum Betrachter
          const s = new T.Group(); s.position.y = .2; s.rotation.y = -p.rotation.y; hatch.add(s); hatch.userData.schild = s; add(new T.CylinderGeometry(.5, .56, .16, 32), mat.schluessel, 0, 0, 0, s); add(new T.CylinderGeometry(.15, .15, .05, 20), mat.dark, 0, .09, -.1, s); add(new T.BoxGeometry(.13, .05, .36), mat.dark, 0, .09, .12, s);
        } else { add(new T.CylinderGeometry(.5, .56, .16, 28), mat.brass, 0, .2, 0, hatch); const b = marble(veil, symbols); b.position.set(0, .28 + BALL, 0); b.children.forEach(c => { if (c.isSprite) c.userData.turn = p.rotation.y; }); hatch.add(b); }
      }
      // Riegel hält die Murmeln zurück, die nicht dran sind
      const gate = new T.Group(); add(new T.CylinderGeometry(.06, .06, 1.1, 12), mat.brass, 0, .1, 0, gate); add(new T.SphereGeometry(.13, 16, 12), mat.brass, 0, .68, 0, gate); gate.visible = false; q.add(gate);
      // Verschluss fertiger Röhren
      const ck = new T.Group(); add(new T.CylinderGeometry(.58, .58, .34, 32), mat[W.rim], 0, 0, .04, ck).rotation.x = Math.PI / 2; for (let j = 0; j < 3; j++) add(new T.TorusGeometry(.51, .05, 8, 36), mat.brass, 0, 0, slot(j, cap) - .45, ck); ck.visible = false; q.add(ck);
      const glow = new T.Mesh(new T.PlaneGeometry(1.7, len + .8), new T.MeshBasicMaterial({ color: '#12cfff', transparent: true, opacity: 0, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(0, .015, mid + .1); p.add(glow);
      const idle = st.flow[i] ? .06 : -Math.min(.15, .42 / len); g.add(p); // Doppeldecker: breiter goldener Unterbau mit Stufen und Zeichen am Ende, solange die untere Röhre noch da ist
      let deckG = null; if (st.deck[i]) {
        deckG = new T.Group(); p.add(deckG); const L = len + .55, bx = (w, h, l, m, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, l), m); o.position.set(0, y, z); o.castShadow = o.receiveShadow = true; deckG.add(o); return o; };
        bx(1.3, .2, L, mat.gold, -H + .22, L / 2 - .05); for (const s of [-1, 1]) bx(.12, .34, len - .2, mat.gold, .02, len / 2 + .1).position.x = s * .6;
        const b = new T.Group(); b.position.set(0, .62, len + .5); deckG.add(b); const d = new T.Mesh(new T.CylinderGeometry(.44, .48, .16, 32), mat.gold); d.castShadow = true; b.add(d);
        for (const [z, w] of [[-.13, .5], [.13, .5]]) { const s = new T.Mesh(new T.BoxGeometry(w, .04, .15), mat.dark); s.position.set(0, .09, z); b.add(s); }
      }
      p.userData = { q, schloss, verbot, farbig, deckG, hub, mid, weg: st.disc[i] === WEG, flow: !!st.flow[i], spin: 0, ck, gate, glow, bars, hatch, slats, bulb, door: st.flap[i] === 2 ? 0 : 1, rise: veil ? 0 : 1, len, idle, ang: idle, seal: 0 }; return p;
    });
    let tunnel = null; if (TW) {
      const X = -hu - TW / 2 + .22, put = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      const fuss = slab(rr(1.66, LT, .3), .24, mat[W.rim], .2); fuss.position.set(X, 0, 0); g.add(fuss); put(new T.BoxGeometry(1.4, .05, LT - .3), mat.bed, X, .3, 0); for (const s of [-1, 1]) put(new T.BoxGeometry(.07, .12, LT - .3), mat.brass, X + s * .52, .36, 0);
      const haube = put(new T.CylinderGeometry(.8, .8, LT - .1, 40, 1, true, -Math.PI / 2, Math.PI), new T.MeshPhysicalMaterial({ color: '#d8f6ff', roughness: .05, transparent: true, opacity: .16, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide }), X, .3, 0); haube.rotation.x = Math.PI / 2; haube.castShadow = false; haube.renderOrder = 4;
      for (let k = 0; k <= st.platz; k++) put(new T.TorusGeometry(.8, .055, 10, 32, Math.PI), mat.brass, X, .3, (k - st.platz / 2) * MINI);
      const rahmen = new T.Group(); for (const s of [-1, 1]) { const a = new T.Mesh(new T.BoxGeometry(.17, .2, MINI - .05), mat.schluessel), b = new T.Mesh(new T.BoxGeometry(1.8, .2, .17), mat.schluessel); a.position.x = s * .9; b.position.z = s * (MINI / 2 - .03); rahmen.add(a, b); } rahmen.position.set(X, .3, 0); g.add(rahmen);
      const ort = k => [X, .3 + .5 * KLEIN + .14, (k + .5 - st.platz / 2) * MINI]; rahmen.position.z = ort(0)[2]; tunnel = { ort, rahmen };
    }
    // Wartende Röhre im Tunnel: verkleinerte Röhre mit ihren Murmeln, die Öffnung zeigt zum Anfang der Schlange
    g.userData.wagen = a => { const o = new T.Group(), len = tubeLen(4), put = (geo, m, x, y, z) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; o.add(q); return q; };
      put(new T.BoxGeometry(1.02, .09, len), mat.bed, 0, -.5, len / 2); for (const s of [-1, 1]) put(new T.BoxGeometry(.07, .26, len), mat[W.groove], s * .54, -.42, len / 2); put(new T.CylinderGeometry(.55, .55, .3, 28), mat[W.rim], 0, 0, len + .08).rotation.x = Math.PI / 2; put(new T.TorusGeometry(.5, .055, 10, 32), mat.brass, 0, 0, 0);
      a.forEach((m, j) => { const b = marble(m, symbols); b.position.z = slot(j, 4); b.children.forEach(c => { if (c.isSprite) c.userData.turn = 0; }); o.add(b); }); return o; };
    // Sammelglas: Holzfuß mit je einer Mulde je Platz, gläserner Rand, Messingring, kurze Rinne zur Bahn
    let jar = null; if (st.glass) {
      const J = tr.jar, w = Math.atan2(J.dx, J.dz), put = (geo, m, x, y, z, to = jar) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; }; jar = new T.Group(); jar.position.set(J.x, 0, J.z); jar.rotation.y = w; g.add(jar);
      put(new T.CylinderGeometry(JAR, JAR + .06, .34, 48), mat[W.rim], 0, .17, 0); put(new T.CylinderGeometry(JAR - .12, JAR - .12, .06, 48), mat.bed, 0, .34, 0);
      const gl = put(new T.CylinderGeometry(JAR - .02, JAR - .02, .8, 48, 1, true), new T.MeshPhysicalMaterial({ color: '#d8f6ff', roughness: .05, transparent: true, opacity: .2, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide }), 0, .72, 0); gl.castShadow = false; gl.renderOrder = 3;
      put(new T.TorusGeometry(JAR - .02, .07, 10, 56), mat.brass, 0, 1.12, 0).rotation.x = Math.PI / 2; put(new T.TorusGeometry(JAR, .05, 8, 56), mat.brass, 0, .36, 0).rotation.x = Math.PI / 2;
      put(new T.BoxGeometry(.8, .1, .5), mat[W.groove], 0, .44, -JAR - .02);
      jar.userData.at = Array.from({ length: st.glass }, (_, k) => { const a = k / st.glass * 2 * Math.PI + (st.glass > 2 ? Math.PI : Math.PI / 2), r = st.glass > 2 ? .5 : .45; return [Math.sin(a) * r, Math.cos(a) * r]; });
      for (const [x, z] of jar.userData.at) { const d = put(new T.CircleGeometry(.31, 28), mat.dark, x, .375, z); d.rotation.x = -Math.PI / 2; put(new T.TorusGeometry(.32, .03, 8, 28), mat.brass, x, .38, z).rotation.x = Math.PI / 2; }
      const glow = new T.Mesh(new T.CircleGeometry(JAR + .45, 40), new T.MeshBasicMaterial({ color: '#12cfff', transparent: true, opacity: 0, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = .015; jar.add(glow); jar.userData.glow = glow; jar.userData.tip = 0;
    }
    // Abstellgleis: Holzplatte mit Schienen, vier Mulden, Prellbock und Signallampe
    let rail = null; if (st.rail) {
      const J = tr.jar, put = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; rail.add(o); return o; }; rail = new T.Group(); rail.position.set(J.x, 0, J.z); rail.rotation.y = Math.atan2(J.dx, J.dz); g.add(rail);
      const b = slab(rr(1.92, 1.92, .22), .3, mat[W.rim], .2); rail.add(b); put(new T.BoxGeometry(1.7, .06, 1.7), mat.bed, 0, .39, 0);
      for (const z of [-.72, -.24, .24, .72]) put(new T.BoxGeometry(1.7, .07, .16), mat.dark, 0, .4, z); for (const x of [-.75, -.13, .13, .75]) put(new T.BoxGeometry(.07, .16, 1.8), mat.steel, x, .47, 0);
      put(new T.BoxGeometry(1.8, .5, .14), mat.sign, 0, .6, .92); for (const x of [-.55, 0, .55]) put(new T.BoxGeometry(.26, .2, .16), mat.white, x, .66, .925);
      put(new T.BoxGeometry(.8, .1, .5), mat[W.groove], 0, .44, -JAR - .02); put(new T.CylinderGeometry(.05, .07, 1, 10), mat.dark, .92, .8, -.88); const lamp = put(new T.SphereGeometry(.24, 20, 14), new T.MeshStandardMaterial({ roughness: .3, color: '#5a5f66' }), .92, 1.35, -.88);
      const glow = new T.Mesh(new T.PlaneGeometry(2.7, 2.7), new T.MeshBasicMaterial({ color: '#ffd000', transparent: true, opacity: 0, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = .015; rail.add(glow);
      rail.userData = { at: [[-.44, .42], [.44, .42], [-.44, -.44], [.44, -.44]], lamp, glow, k: 0 };
    }
    // Magnet: Hufeisen auf einem Sockel; der Kern zeigt die Farbe, die ihn auflädt
    let magnet = null; if (st.load.length) {
      const J = tr.jar, put = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; magnet.add(o); return o; }; magnet = new T.Group(); magnet.position.set(J.x, 0, J.z); magnet.rotation.y = Math.atan2(J.dx, J.dz); g.add(magnet);
      put(new T.CylinderGeometry(JAR, JAR + .06, .3, 48), mat[W.rim], 0, .15, 0); put(new T.TorusGeometry(JAR - .02, .06, 8, 56), mat.steel, 0, .32, 0).rotation.x = Math.PI / 2;
      const red = new T.MeshStandardMaterial({ color: '#e0182c', roughness: .3 }), arch = put(new T.TorusGeometry(.52, .2, 16, 40, Math.PI), red, 0, .62, .12); arch.rotation.x = Math.PI / 2;
      for (const x of [-.52, .52]) { const l = put(new T.CylinderGeometry(.2, .2, .42, 20), red, x, .62, -.09); l.rotation.x = Math.PI / 2; const e = put(new T.CylinderGeometry(.21, .21, .3, 20), mat.steel, x, .62, -.45); e.rotation.x = Math.PI / 2; }
      const cores = st.load.map(c => { const o = put(new T.CylinderGeometry(.27, .27, .14, 28), c ? disc(c, .4) : mat.white, 0, .5, .02); o.rotation.y = -magnet.rotation.y; return o; });
      const glow = new T.Mesh(new T.CircleGeometry(JAR + .55, 40), new T.MeshBasicMaterial({ color: '#39e0ff', transparent: true, opacity: 0, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = .015; magnet.add(glow); magnet.userData = { red, cores, glow, k: 0, hot: 0 };
    }
    // Verbindungsstangen der Zwillinge und Steine auf der Bahn
    const rods = []; st.wippe.forEach((b, a) => { // Wippe: Balken auf einem Bock, an jedem Ende eine Lampe (grün: lässt sich kippen, rot: zu leicht)
      if (b - 1 <= a) return; const put = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = true; g.add(o); return o; }, [p, q] = [a, b - 1].map(t => { const l = tubeLen(st.cap[t]) + .2 + (tr.tubes[t].x < 0 ? .22 : .5) * Math.max(0, tr.tubes[t].dx); return [tr.tubes[t].x + tr.tubes[t].dx * l, tr.tubes[t].z + tr.tubes[t].dz * l]; });
      const kurz = tr.tubes[a].x < 0 && tr.tubes[a].dx > .9; // im Innern von Quadrat und Rechteck nur ein kurzer Bock, sonst verdeckt er die Ablage
      const bock = put(new T.CylinderGeometry(.1, kurz ? .2 : .42, kurz ? .3 : MY + .78, 4), mat.lamp); bock.position.set((p[0] + q[0]) / 2, kurz ? MY + .6 : MY / 2 + .39, (p[1] + q[1]) / 2); bock.rotation.y = Math.PI / 4;
      rods.push({ a, b: b - 1, wippe: true, m: put(new T.CylinderGeometry(.17, .17, 1, 16), mat.wippe), e: [0, 1].map(() => put(new T.SphereGeometry(.3, 20, 14), new T.MeshStandardMaterial({ roughness: .3 }))) });
    }); st.twin.forEach((b, a) => { if (b - 1 > a) { const m = new T.Mesh(new T.CylinderGeometry(.18, .18, 1, 16), mat.gold), e = [0, 1].map(() => { const k = new T.Mesh(new T.SphereGeometry(.3, 18, 12), mat.gold); k.castShadow = true; g.add(k); return k; }); m.castShadow = true; g.add(m); rods.push({ a, b: b - 1, m, e }); } });
    const stones = st.cups.map((m, i) => { if (m !== STONE) return null; const q = new T.Mesh(new T.IcosahedronGeometry(.47, 0), mat.rock); q.rotation.set(i, i * 2, 1); q.castShadow = true; g.add(q); return q; });
    // Wachsende Bahn: Deckel mit Schloss auf gesperrten Schalen, die Farbe zeigt, was sie öffnet
    const lids = st.cups.map(m => { const c = barred(m); if (!c) return null; const q = new T.Group(), put = (geo, mt, y) => { const o = new T.Mesh(geo, mt); o.position.y = y; o.castShadow = true; q.add(o); return o; };
      put(new T.CylinderGeometry(.5, .54, .2, 28), mat.steel, 0); put(new T.CylinderGeometry(.4, .4, .1, 28), disc(c, .45), .1); const lock = new T.Group(); lock.position.y = .17; q.add(lock); q.userData.lock = lock;
      const k = new T.Mesh(new T.BoxGeometry(.3, .04, .22), c === 9 ? mat.white : mat.dark), b = new T.Mesh(new T.TorusGeometry(.1, .032, 8, 16, Math.PI), k.material); k.position.z = .06; b.rotation.x = -Math.PI / 2; b.position.z = -.05; lock.add(k, b); g.add(q); return q; });
    // Gegengewichte der Stahlkugeln: liegen in der zweiten Schale, der Kern zeigt die Farbe der Kugel
    const alle = st.tubes.flat().concat(st.cups.filter(m => m > 0)), gewichte = st.heavy.map(h => { const m = alle.find(x => id(x) === h); if (!m) return null; const q = new T.Group(), put = (geo, mt, y) => { const o = new T.Mesh(geo, mt); o.position.y = y; o.castShadow = true; q.add(o); };
      put(new T.CylinderGeometry(.4, .46, .34, 28), mat.stahl, 0); put(new T.TorusGeometry(.36, .06, 10, 28).rotateX(Math.PI / 2), mat.stahl, .18); put(new T.CylinderGeometry(.27, .27, .08, 28), disc(m & 15, .4), .18); q.visible = false; g.add(q); return q; });
    const ringG = new T.TorusGeometry(.33, .06, 10, 28), rings = Array.from({ length: st.cups.length }, () => { const q = new T.Mesh(ringG, mat.brass); q.rotation.x = Math.PI / 2; q.position.y = .2 + H; q.castShadow = true; g.add(q); return q; });
    st.eigen.forEach((c, i) => { if (!c) return; const r = rings[i], o = new T.Mesh(new T.CylinderGeometry(.3, .3, .05, 36), disc(c, .4)); r.geometry = new T.TorusGeometry(.35, .1, 12, 32); r.material = disc(c, .4); o.rotation.x = Math.PI / 2; o.position.z = .07; r.add(o); r.userData.farbe = o; }); // Farbplatz: farbige Schale statt Messingring
    // Pfeile in der Rinne zeigen die Rollrichtung
    const num = Math.round(tr.len / 2.6), chevs = [];
    for (const ring of rings2) for (let i = 0; i < num; i++) { const s = (i + .5) / num * tr.len, [x, z, y] = at(tr, s, 0, ring), [x2, z2] = at(tr, s + .05, 0, ring), q = new T.Group(), c = new T.Mesh(cg, cm); c.rotation.x = -Math.PI / 2; q.add(c); q.position.set(x, .115 + H + y, z); chevs.push(c); q.rotation.y = Math.atan2(-(z2 - z), x2 - x); g.add(q); }
    // Weiche des Doppelrings: Pfeilscheiben zeigen auf den Zielring, um ihn leuchtet ein Reif
    let sw = null; if (tr.rings > 1) {
      const bridge = new T.Mesh(new T.BoxGeometry(.5, .5, 1.0), mat[W.groove]), arrows = [], cx = at(tr, tr.len / 2)[0] / 2 + at(tr, 0)[0] / 2, rad = Math.abs(at(tr, 0)[0] - cx); bridge.position.y = H - .19; g.add(bridge);
      const as = new T.Shape(); [[-.36, .13], [.02, .13], [.02, .34], [.42, 0], [.02, -.34], [.02, -.13], [-.36, -.13]].forEach(([x, y], k) => k ? as.lineTo(x, y) : as.moveTo(x, y)); const ag = new T.ShapeGeometry(as);
      for (const v of [-1, 1]) { const d = new T.Mesh(new T.CylinderGeometry(.62, .68, .3, 32), mat.brass), e = new T.Mesh(new T.CylinderGeometry(.53, .53, .08, 32), mat.go), c = new T.Mesh(ag, new T.MeshBasicMaterial({ color: '#fff' })); d.position.set(0, .15, v * 2.05); e.position.set(0, .33, v * 2.05); d.castShadow = true; c.rotation.x = -Math.PI / 2; c.position.set(0, .385, v * 2.05); g.add(d, e, c); arrows.push(c); }
      const halo = new T.Mesh(new T.TorusGeometry(rad + .68, .085, 10, 72), new T.MeshBasicMaterial({ color: '#2be071' })); halo.rotation.x = Math.PI / 2; halo.position.y = H - .02; g.add(halo); sw = { arrows, halo, cx, k: 0 };
    }
    const dimG = new T.CircleGeometry(.33, 28), dimR = new T.TorusGeometry(.34, .025, 6, 28), dim = (x, z, c) => { const d = new T.Mesh(dimG, c ? disc(c, .8) : mat.dark); d.rotation.x = -Math.PI / 2; d.position.set(x, .236 + H, z); d.receiveShadow = true; d.scale.setScalar(mass); const o = new T.Mesh(dimR, mat.brass); o.scale.setScalar(mass); o.rotation.x = Math.PI / 2; o.position.copy(d.position); g.add(d, o);
      if (c && symbols) { const p = new T.Group(), s = new T.Sprite(sym[c]); s.scale.setScalar(.5 * mass); p.position.copy(d.position); p.add(s); g.add(p); } };
    // Leuchtender Ring zeigt die Farbe, die als nächste fertig werden muss
    const next = new T.Mesh(new T.TorusGeometry(.4, .07, 10, 32), new T.MeshBasicMaterial({ color: '#fff3a0' })); next.rotation.x = Math.PI / 2; next.position.y = .27 + H; next.visible = false; g.add(next);
    Object.assign(g.userData, { tr, tunnel, mitte: TW / 2, hu: hu + TW / 2 + .12, hv: hv + .12, tubes, rings, dim, chevs, rods, stones, lids, gewichte, next, sw, jar, rail, magnet, teller, ort }); return g;
  }
  return { KLEIN, env, mat, marble, panzer, wende, reifen, chain, strecke, key, look, table, CY, MY };
}
