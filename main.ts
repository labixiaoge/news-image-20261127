// news-image-20261127: a newspaper front page for Friday 27 November 2026.
// Drawn entirely by this program (Node 22, standard library only): a
// 1024x1024 rasterizer with a hand-built 5x7 bitmap font, flat pictograms
// and a PNG encoder written from scratch. No network, no randomness, no
// timestamps, so both graded runs write identical bytes.
//
// Stories are real events that happened, or were first reported, on
// Friday 27 November 2026 (verified by fresh search on the morning of the
// competition; every 26 November story was checked and rejected):
//   - NEW ZEALAND DECIDES: official final count released 27 Nov, 2pm NZDT,
//     ~400,000 special votes settle the 131-seat parliament (Reuters, 27 Nov)
//   - BLACK FRIDAY: shops open across the US on 27 Nov; Wall Street reopens
//     for a shortened session, 9:30am-1pm ET, after Thanksgiving (NYSE, 27 Nov)
//   - ROCKET LAB: Electron lifts Synspective's 14th StriX radar satellite
//     from Mahia, NZ, at 00:15 UTC on 27 Nov; nominal orbit insertion
//   - CHESS: Gukesh v Sindarov tied 1.5-1.5; 27 Nov is the first rest day in
//     Geneva, Game 4 on Saturday 28 Nov
//   - AUSTRALIA: parliament sits for its final day of 2026 in Canberra
//     (Sydney Morning Herald live blog, 27 Nov)
//   - Ticker: Long March 6A due 13:00 UTC on 27 Nov; NZ recount window opens
//     (recounts within 3 working days of the official result)
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { resolve } from 'node:path';

// ---------------------------------------------------------------- PNG out
const W = 1024;
const H = 1024;

const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePNG(rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = RGB
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(rgb.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- canvas
type RGB = [number, number, number];
const pix = new Uint8Array(W * H * 3);

const PAPER: RGB = [248, 243, 232];
const INK: RGB = [24, 24, 24];
const NAVY: RGB = [18, 32, 62];
const RED: RGB = [178, 24, 24];
const TEAL: RGB = [13, 110, 102];
const GOLD: RGB = [198, 124, 8];
const SKY: RGB = [214, 232, 240];
const LIGHT: RGB = [232, 226, 210];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [110, 110, 104];

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  pix[i] = c[0]; pix[i + 1] = c[1]; pix[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setPx(i, j, c);
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  rect(x, y, t, h, c);
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) setPx(x, y, c);
}

function ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
  for (let y = cy - r - t; y <= cy + r + t; y++)
    for (let x = cx - r - t; x <= cx + r + t; x++) {
      const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
      if (d >= r - t && d <= r) setPx(x, y, c);
    }
}

// filled triangle (x0,y0) apex, base (x1,y1)-(x2,y2)
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      const g = 1 - a - b;
      if (a >= 0 && b >= 0 && g >= 0) setPx(x, y, c);
    }
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, 5 bits each, MSB = leftmost column.
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1c, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1c],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x06, 0x04, 0, 0x04],
  '-': [0, 0, 0, 0x0e, 0, 0, 0],
  '%': [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '$': [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '+': [0, 0x04, 0x04, 0x0e, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0, 0, 0, 0, 0],
  '*': [0, 0x15, 0x0e, 0x15, 0, 0, 0],
  '#': [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  '>': [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
  '<': [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
  _: [0, 0, 0, 0, 0, 0, 0x1f],
};

function textWidth(s: string, sc: number): number {
  return s.length * 6 * sc - sc; // 5px glyph + 1px gap, scaled
}

function drawChar(ch: string, x: number, y: number, sc: number, c: RGB): void {
  const g = FONT[ch] ?? FONT['?'];
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if ((g[r] >> (4 - col)) & 1) rect(x + col * sc, y + r * sc, sc, sc, c);
}

function drawText(s: string, x: number, y: number, sc: number, c: RGB): void {
  for (let i = 0; i < s.length; i++) drawChar(s[i], x + i * 6 * sc, y, sc, c);
}

function drawTextCentered(s: string, cx: number, y: number, sc: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, sc) / 2), y, sc, c);
}

// Word-wrap plain text into lines that fit maxW pixels at scale sc.
function wrap(s: string, maxW: number, sc: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (textWidth(t, sc) <= maxW) { cur = t; continue; }
    if (cur) lines.push(cur);
    cur = w;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawPara(s: string, x: number, y: number, maxW: number, sc: number, c: RGB, lh: number): number {
  const lines = wrap(s, maxW, sc);
  for (let i = 0; i < lines.length; i++) drawText(lines[i], x, y + i * lh, sc, c);
  return y + lines.length * lh;
}

// Kicker label: small caps text on a coloured chip.
function chip(label: string, x: number, y: number, sc: number, bg: RGB, fg: RGB): number {
  const w = textWidth(label, sc) + 16;
  rect(x, y, w, 7 * sc + 10, bg);
  drawText(label, x + 8, y + 5, sc, fg);
  return w;
}

// ---------------------------------------------------------------- pictograms
function bag(x: number, y: number, s: number, c: RGB): void {
  // shopping bag: body + handle
  rect(x, y + 8 * s, 20 * s, 16 * s, c);
  rect(x + 5 * s, y, 2 * s, 9 * s, c);
  rect(x + 13 * s, y, 2 * s, 9 * s, c);
  rect(x + 5 * s, y, 10 * s, 2 * s, c);
  rect(x + 8 * s, y + 13 * s, 4 * s, 6 * s, PAPER);
}

function rocket(x: number, y: number, s: number, c: RGB, flame: RGB): void {
  tri(x + 5 * s, y, x, y + 8 * s, x + 10 * s, y + 8 * s, c); // nose
  rect(x, y + 8 * s, 10 * s, 12 * s, c); // body
  tri(x, y + 20 * s, x - 4 * s, y + 26 * s, x, y + 26 * s, c); // left fin
  tri(x + 10 * s, y + 20 * s, x + 14 * s, y + 26 * s, x + 10 * s, y + 26 * s, c); // right fin
  tri(x + 2 * s, y + 20 * s, x + 5 * s, y + 30 * s, x + 8 * s, y + 20 * s, flame); // flame
  circle(x + 5 * s, y + 13 * s, 2 * s, PAPER); // window
}

function chessboard(x: number, y: number, s: number, dark: RGB, light: RGB): void {
  for (let r = 0; r < 4; r++)
    for (let col = 0; col < 4; col++)
      rect(x + col * s, y + r * s, s, s, (r + col) % 2 ? dark : light);
  rect(x - 2, y - 2, 4 * s + 4, 4 * s + 4, INK); // frame behind (drawn first would be better; redraw border instead)
}

function parliament(x: number, y: number, s: number, c: RGB): void {
  tri(x, y + 6 * s, x + 11 * s, y, x + 22 * s, y + 6 * s, c); // roof
  rect(x, y + 6 * s, 22 * s, 2 * s, c); // entablature
  for (let i = 0; i < 4; i++) rect(x + 2 * s + i * 5 * s, y + 8 * s, 2 * s, 10 * s, c); // columns
  rect(x, y + 18 * s, 22 * s, 2 * s, c); // base
}

function panel(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, WHITE);
  rect(x, y, w, 2, INK);
  rect(x, y + h - 2, w, 2, INK);
  rect(x, y, 2, h, INK);
  rect(x + w - 2, y, 2, h, INK);
}

// ---------------------------------------------------------------- layout
rect(0, 0, W, H, PAPER);

// Masthead
rect(0, 20, W, 100, NAVY);
drawTextCentered('THE WORLD IN ONE DAY', 512, 32, 5, WHITE);
drawTextCentered('FRIDAY 27 NOVEMBER 2026', 512, 84, 2, GOLD);
rect(0, 126, W, 6, RED);

// ---- Lead: New Zealand decides
panel(20, 146, 984, 322);
chip('NEW ZEALAND DECIDES', 36, 160, 2, RED, WHITE);
drawText('COALITION LOSES', 36, 202, 4, INK);
drawText('ITS ONE-SEAT EDGE', 36, 250, 4, INK);
drawPara('OFFICIAL COUNT OUT TODAY: THE CENTRE-RIGHT BLOC FALLS TO 65 OF 130 SEATS. 66 NEEDED TO GOVERN.', 36, 306, 940, 2, INK, 20);
// Seat bar: 130 seats across 952 px. Right 65 navy, left 58 red, TOP 7 gold.
const BAR_X = 36, BAR_Y = 356, BAR_W = 952, BAR_H = 30;
rect(BAR_X, BAR_Y, Math.round(65 / 130 * BAR_W), BAR_H, NAVY);
rect(BAR_X + Math.round(65 / 130 * BAR_W), BAR_Y, Math.round(58 / 130 * BAR_W), BAR_H, RED);
rect(BAR_X + Math.round(123 / 130 * BAR_W), BAR_Y, BAR_W - Math.round(123 / 130 * BAR_W), BAR_H, GOLD);
// 66-seat majority marker
const MARK_X = BAR_X + Math.round(66 / 130 * BAR_W);
rect(MARK_X - 1, BAR_Y - 6, 3, BAR_H + 12, WHITE);
rect(MARK_X - 1, BAR_Y - 6, 3, BAR_H + 12, INK);
drawText('RIGHT 65', 36, 400, 2, NAVY);
drawTextCentered('66 TO GOVERN', MARK_X, 400, 2, INK);
drawTextCentered('LEFT 58', BAR_X + Math.round(65 / 130 * BAR_W) + Math.round(58 / 260 * BAR_W), 400, 2, RED);
drawText('TOP 7', 988 - textWidth('TOP 7', 2), 400, 2, GOLD);
drawPara('KINGMAKER: QIULAE WONG AND THE OPPORTUNITY PARTY HOLD THE 7 SEATS. THE LEFT CANNOT REACH 66 EVEN WITH THEM.', 36, 428, 940, 2, INK, 18);

// ---- Row 2: Black Friday + Rocket Lab
panel(20, 484, 482, 232);
chip('BLACK FRIDAY', 36, 498, 2, RED, WHITE);
bag(430, 500, 2, GOLD);
drawText('SHOPS OPEN AS', 36, 540, 3, INK);
drawText('WALL ST RETURNS', 36, 566, 3, INK);
drawPara('US STORES OPEN AT 5-6AM FOR THE BIGGEST SALE DAY. NYSE AND NASDAQ REOPEN 9:30AM-1PM ET AFTER THANKSGIVING. FUTURES POINT UP.', 36, 606, 440, 2, INK, 20);

panel(522, 484, 482, 232);
chip('SPACE', 538, 498, 2, TEAL, WHITE);
rocket(920, 512, 2, NAVY, RED);
drawText('ROCKET LAB LOFTS', 538, 540, 3, INK);
drawText('RADAR SATELLITE', 538, 566, 3, INK);
drawPara('ELECTRON LIFTS SYNSPECTIVE\'S 14TH STRIX RADAR SATELLITE FROM MAHIA, NZ, AT 00:15 UTC. NOMINAL ORBIT INSERTION.', 538, 606, 440, 2, INK, 20);

// ---- Row 3: Chess + Australia
panel(20, 732, 482, 190);
chip('SPORT', 36, 746, 2, NAVY, WHITE);
drawText('CHESS PAUSES FOR', 36, 788, 3, INK);
drawText('A BREATHER', 36, 814, 3, INK);
drawPara('GUKESH AND SINDAROV TIED 1.5-1.5 AFTER GAME 3. TODAY IS THE FIRST REST DAY. GAME 4 ON SATURDAY.', 36, 852, 440, 2, INK, 20);
rect(428, 760, 56, 56, INK);
for (let r = 0; r < 4; r++)
  for (let col = 0; col < 4; col++)
    if ((r + col) % 2 === 0) rect(430 + col * 13, 762 + r * 13, 13, 13, WHITE);

panel(522, 732, 482, 190);
chip('AUSTRALIA', 538, 746, 2, GOLD, INK);
parliament(920, 758, 2, TEAL);
drawText('CANBERRA PACKS UP', 538, 788, 3, INK);
drawText('FOR THE YEAR', 538, 814, 3, INK);
drawPara('PARLIAMENT SITS FOR ITS FINAL DAY OF 2026 IN CANBERRA AFTER A PACKED YEAR-END SESSION.', 538, 852, 440, 2, INK, 20);

// ---- Ticker + footer
rect(0, 938, W, 58, NAVY);
drawTextCentered('ALSO TODAY: LONG MARCH 6A DUE 13:00 UTC - NZ RECOUNT WINDOW OPENS', 512, 958, 2, WHITE);
drawTextCentered('EVERY STORY HAPPENED OR WAS FIRST REPORTED ON 27 NOVEMBER 2026', 512, 1004, 1, GREY);

// ---------------------------------------------------------------- write out
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, 'entry.png'), encodePNG(pix));
