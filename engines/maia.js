/*
 * Runs a Maia chess network in plain JavaScript, inside a worker. GPL-3.0.
 * Network: Maia 1100, https://github.com/CSSLab/maia-chess (GPL-3.0), stored in maia1100.bin.
 * Send { fen: '...', moves: ['e2e4', ...] } with the legal moves, get back { move, share, ms }.
 */
var net = null, C = 64;

function load() {
  var x = new XMLHttpRequest();
  x.open('GET', 'maia1100.bin', false);
  x.responseType = 'arraybuffer';
  x.send();
  if (!x.response || !x.response.byteLength) { throw new Error('maia1100.bin did not load'); }
  var buf = x.response, n = new DataView(buf).getUint32(0, true), bytes = new Uint8Array(buf, 4, n), s = '', i;
  for (i = 0; i < n; i++) { s += String.fromCharCode(bytes[i]); }
  var head = JSON.parse(s), at = 0;
  function next() {
    var h = head[at++], from = new Uint16Array(buf, 4 + n + h[0] * 2, h[1]), to = new Float32Array(h[1]), j;
    for (j = 0; j < h[1]; j++) { to[j] = h[2] + from[j] * h[3]; }
    return to;
  }
  function conv() { var t = next(), b = next(); return { t: t, b: b, out: b.length, inn: t.length / 9 / b.length }; }
  net = { inp: conv(), res: [] };
  for (i = 0; i < 6; i++) { net.res.push({ a: conv(), b: conv(), w1: next(), b1: next(), w2: next(), b2: next() }); }
  net.p1 = conv();
  net.p2 = conv();
}

/* 3 x 3 convolution over the 64 squares. Zero inputs are skipped, which saves about half the work. */
function convolve(x, L, relu) {
  var O = L.out, I = L.inn, T = L.t, y = new Float32Array(64 * O), s, i, v, dr, df, r, f, R, F, t, d, e, q = 0;
  for (s = 0; s < 64; s++) { for (i = 0; i < O; i++) { y[q++] = L.b[i]; } }
  for (s = 0; s < 64; s++) {
    r = s >> 3; f = s & 7;
    for (i = 0; i < I; i++) {
      v = x[s * I + i];
      if (v === 0) { continue; }
      for (dr = -1; dr <= 1; dr++) {
        R = r - dr;
        if (R < 0 || R > 7) { continue; }
        for (df = -1; df <= 1; df++) {
          F = f - df;
          if (F < 0 || F > 7) { continue; }
          t = (i * 9 + (dr + 1) * 3 + df + 1) * O;
          d = (R * 8 + F) * O;
          e = d + O;
          while (d < e) {
            y[d] += v * T[t]; y[d + 1] += v * T[t + 1]; y[d + 2] += v * T[t + 2]; y[d + 3] += v * T[t + 3];
            y[d + 4] += v * T[t + 4]; y[d + 5] += v * T[t + 5]; y[d + 6] += v * T[t + 6]; y[d + 7] += v * T[t + 7];
            d += 8; t += 8;
          }
        }
      }
    }
  }
  if (relu) { for (i = 0; i < y.length; i++) { if (y[i] < 0) { y[i] = 0; } } }
  return y;
}

function run(x) {
  var y = convolve(x, net.inp, true), n, b, u, g, h, k, i, j, s, H, c, v;
  for (n = 0; n < net.res.length; n++) {
    b = net.res[n];
    u = convolve(convolve(y, b.a, true), b.b, false);
    g = new Float32Array(C); H = b.b1.length; h = new Float32Array(H); k = new Float32Array(2 * C);
    for (i = 0; i < u.length; i++) { g[i % C] += u[i] / 64; }
    for (j = 0; j < H; j++) { s = b.b1[j]; for (i = 0; i < C; i++) { s += g[i] * b.w1[i * H + j]; } h[j] = s > 0 ? s : 0; }
    for (j = 0; j < 2 * C; j++) { s = b.b2[j]; for (i = 0; i < H; i++) { s += h[i] * b.w2[i * 2 * C + j]; } k[j] = s; }
    for (i = 0; i < C; i++) { k[i] = 1 / (1 + Math.exp(-k[i])); }
    for (i = 0; i < u.length; i++) { c = i % C; v = y[i] + u[i] * k[c] + k[C + c]; u[i] = v > 0 ? v : 0; }
    y = u;
  }
  return convolve(convolve(y, net.p1, true), net.p2, false);
}

/* The board as the network sees it: always from the side to move, 112 numbers a square. */
function encode(fen) {
  var part = fen.split(' '), black = part[1] === 'b', x = new Float32Array(64 * 112), r = 7, f = 0, i, ch, p, s, mine, right = part[2];
  for (i = 0; i < part[0].length; i++) {
    ch = part[0].charAt(i);
    if (ch === '/') { r--; f = 0; continue; }
    if (ch >= '1' && ch <= '8') { f += +ch; continue; }
    p = 'pnbrqk'.indexOf(ch.toLowerCase());
    mine = (ch === ch.toLowerCase()) === black;
    s = r * 8 + f; if (black) { s ^= 56; }
    x[s * 112 + (mine ? p : p + 6)] = 1;
    f++;
  }
  var me = black ? 'qk' : 'QK', you = black ? 'QK' : 'qk';
  for (s = 0; s < 64; s++) {
    if (right.indexOf(me.charAt(0)) >= 0) { x[s * 112 + 104] = 1; }
    if (right.indexOf(me.charAt(1)) >= 0) { x[s * 112 + 105] = 1; }
    if (right.indexOf(you.charAt(0)) >= 0) { x[s * 112 + 106] = 1; }
    if (right.indexOf(you.charAt(1)) >= 0) { x[s * 112 + 107] = 1; }
    if (black) { x[s * 112 + 108] = 1; }
    x[s * 112 + 109] = +part[4] || 0;
    x[s * 112 + 111] = 1;
  }
  return x;
}

/* Which of the network's 80 outputs on the starting square stands for a move. */
function plane(from, to) {
  var dx = (to & 7) - (from & 7), dy = (to >> 3) - (from >> 3), knight = ['1,2', '2,1', '2,-1', '1,-2', '-1,-2', '-2,-1', '-2,1', '-1,2'].indexOf(dx + ',' + dy);
  if (knight >= 0) { return 56 + knight; }
  var sx = dx > 0 ? 1 : dx < 0 ? -1 : 0, sy = dy > 0 ? 1 : dy < 0 ? -1 : 0;
  return ['0,1', '1,1', '1,0', '1,-1', '0,-1', '-1,-1', '-1,0', '-1,1'].indexOf(sx + ',' + sy) * 7 + Math.max(Math.abs(dx), Math.abs(dy)) - 1;
}
function square(s) { return (s.charCodeAt(1) - 49) * 8 + s.charCodeAt(0) - 97; }

onmessage = function (e) {
  var t = new Date().getTime(), q = e.data, flip = q.fen.split(' ')[1] === 'b' ? 56 : 0, y = run(encode(q.fen)), best = -1, top = -Infinity, sum = 0, i, a, v;
  for (i = 0; i < q.moves.length; i++) {
    a = square(q.moves[i].substr(0, 2)) ^ flip;
    v = Math.exp(y[a * 80 + plane(a, square(q.moves[i].substr(2, 2)) ^ flip)]);
    sum += v;
    if (v > top) { top = v; best = i; }
  }
  postMessage({ move: q.moves[best], share: top / sum, ms: new Date().getTime() - t });
};

load();
postMessage('ready');
