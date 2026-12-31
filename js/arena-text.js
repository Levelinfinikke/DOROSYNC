/* 화면 캡처의 글자 읽기(닉네임·레벨). 이미지는 이 기기 안에서만 처리하고 어디로도 보내지 않음.
   글자 모델은 PaddleOCR PP-OCRv5 mobile(Apache-2.0), 실행은 onnxruntime-web(MIT). 처음 쓸 때만 받아서 브라우저에 저장하고,
   받은 파일은 아래 SHA-256 과 같을 때만 씀 */
(function () {
  'use strict';
  const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/', HF = 'https://huggingface.co/PaddlePaddle/';
  const F = {
    js: [ORT + 'ort.wasm.min.js', '65e09376df69107e881b5c34d2d37aed333a366b6d941073ec518168e269b87d', 48327],
    mjs: [ORT + 'ort-wasm-simd-threaded.mjs', '30dd851d9c00622940500f71ddd2ff8820c5cb65270816080175b958705385a8', 20856],
    wasm: [ORT + 'ort-wasm-simd-threaded.wasm', '71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4', 11210254],
    det: [HF + 'PP-OCRv5_mobile_det_onnx/resolve/e6f4fa85f00e168c862bc462aebca69eef9b3d3d/inference.onnx', 'a431985659dc921974177a95adcfbb90fd9e51989a5e04d70d0b75f597b6e61d', 4826518],
    rec: [HF + 'PP-OCRv5_mobile_rec_onnx/resolve/ed152b8b495f84de93cda5709d768548a9127622/inference.onnx', 'da72dc72ca4dc220df0dfde68c1dedc31c58d3e76a25871122e5056227d50092', 16534782],
    recd: [HF + 'PP-OCRv5_mobile_rec_onnx/resolve/ed152b8b495f84de93cda5709d768548a9127622/inference.yml', '5dfeb2777f6d0db8177d8128a8acfcf6e6276dc4ac73ea3bf0dc06d6a5e85d8e', 148345],
    ko: [HF + 'korean_PP-OCRv5_mobile_rec_onnx/resolve/5c6f574b8e2230adf4287b33e736d71b9fabd28e/inference.onnx', '92f0b7785e64fc9090106a241cf4c1eb97472824558272751b88a2a4476d3a08', 13418787],
    kod: [HF + 'korean_PP-OCRv5_mobile_rec_onnx/resolve/5c6f574b8e2230adf4287b33e736d71b9fabd28e/inference.yml', 'f757fa1c40e99edcf27e9cce879b93eb2a51fa46f5ef39095689b8c37dd75998', 96039],
  };
  const BOX = 'dorosync-text-v1', sum = (K) => K.reduce((a, k) => a + F[k][2], 0), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  async function get(k, on) {
    const [u, sha, n] = F[k]; let c = null; try { c = await caches.open(BOX); const h = await c.match(u); if (h) { const b = await h.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', b)) === sha) { on(n); return b; } await c.delete(u); } } catch (e) { /* 저장 공간을 못 쓰면 매번 받음 */ }
    const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); const L = []; let s = 0; const rd = r.body.getReader(); for (;;) { const x = await rd.read(); if (x.done) break; L.push(x.value); s += x.value.length; on(x.value.length); }
    const b = new Uint8Array(s); s = 0; L.forEach((x) => { b.set(x, s); s += x.length; }); if (hex(await crypto.subtle.digest('SHA-256', b)) !== sha) throw new Error('SUM');
    try { if (c) await c.put(u, new Response(b)); } catch (e) { /* 무시 */ } return b.buffer;
  }
  const dict = (b) => { const t = new TextDecoder().decode(b).split(/\r?\n/), i = t.findIndex((x) => /^\s*character_dict:/.test(x)), L = ['']; for (let j = i + 1; j < t.length; j++) { const m = /^\s*- (.*)$/.exec(t[j]); if (!m) break; let v = m[1]; if (/^'.*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'"); else if (/^".*"$/.test(v)) { try { v = JSON.parse(v); } catch (e) { v = v.slice(1, -1); } } L.push(v); } L.push(' '); return L; };
  let P = null, PK = null; const M = {}, K0 = ['js', 'mjs', 'wasm', 'det', 'rec', 'recd'], K1 = ['ko', 'kod'], make = (b) => window.ort.InferenceSession.create(b, { executionProviders: ['wasm'], logSeverityLevel: 3 });
  /* on(받은 비율 0~1). 한국어 모델은 한글 닉네임이 나올 때만 받음(loadKo) */
  function load(on) {
    if (P) return P; let got = 0; const ALL = sum(K0), add = (n) => { got += n; if (on) on(Math.min(1, got / ALL)); };
    P = (async () => {
      const K = K0, B = {}; await Promise.all(K.map(async (k) => { B[k] = await get(k, add); }));
      const url = (b, t) => URL.createObjectURL(new Blob([b], { type: t || 'text/javascript' }));
      if (!window.ort) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = url(B.js); s.onload = ok; s.onerror = () => no(new Error('JS')); document.head.appendChild(s); });
      const W = window.ort.env.wasm; W.numThreads = 1; W.wasmPaths = { mjs: url(B.mjs), wasm: url(B.wasm, 'application/wasm') };
      window.ort.env.logLevel = 'error'; M.det = await make(B.det); M.rec = await make(B.rec); M.recD = dict(B.recd);
    })(); P.catch(() => { P = null; }); return P;
  }
  function loadKo(on) { if (PK) return PK; let got = 0; const ALL = sum(K1), add = (n) => { got += n; if (on) on(Math.min(1, got / ALL)); }; PK = (async () => { const [b, d] = await Promise.all(K1.map((k) => get(k, add))); M.koD = dict(d); M.ko = await make(b); })(); PK.catch(() => { PK = null; }); return PK; }
  const run = async (s, d, dims) => { const o = await s.run({ [s.inputNames[0]]: new window.ort.Tensor('float32', d, dims) }); return o[s.outputNames[0]]; };
  /* 글자 줄 찾기: 확률 지도에서 이어진 칸을 묶어 상자로 */
  async function boxes(cv) {
    const m0 = Math.max(cv.width, cv.height), k = m0 > 960 ? Math.min(1, 1600 / m0) : Math.min(2, 960 / m0), w = Math.max(32, Math.round(cv.width * k / 32) * 32), h = Math.max(32, Math.round(cv.height * k / 32) * 32), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, w, h);
    const p = g.getImageData(0, 0, w, h).data, n = w * h, d = new Float32Array(3 * n), mean = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) d[j * n + i] = (p[i * 4 + 2 - j] / 255 - mean[j]) / sd[j];
    const m = (await run(M.det, d, [1, 3, h, w])).data, seen = new Uint8Array(n), st = [], R = [];
    for (let i = 0; i < n; i++) {
      if (seen[i] || m[i] < 0.3) continue; let x0 = w, x1 = 0, y0 = h, y1 = 0, s = 0, a = 0; st.push(i); seen[i] = 1;
      while (st.length) { const q = st.pop(), x = q % w, y = (q / w) | 0; a++; s += m[q]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, y > 0 ? q - w : -1, y < h - 1 ? q + w : -1].forEach((z) => { if (z >= 0 && !seen[z] && m[z] >= 0.3) { seen[z] = 1; st.push(z); } }); }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (bw < 4 || bh < 4 || s / a < 0.5) continue; const u = bw * bh * 1.6 / (2 * (bw + bh)), X = Math.max(0, x0 - u), Y = Math.max(0, y0 - u);
      R.push({ x: X * cv.width / w, y: Y * cv.height / h, w: (Math.min(w, x1 + 1 + u) - X) * cv.width / w, h: (Math.min(h, y1 + 1 + u) - Y) * cv.height / h });
    }
    return R.sort((a, b) => a.y - b.y || a.x - b.x);
  }
  /* 상자 하나 읽기. k = 'rec'(중국어·일본어·영어·숫자) · 'ko'(한국어·영어·숫자). 돌려주는 것 = [글자, 확신] */
  async function read(cv, b, k) {
    const h = 48, w = Math.max(48, Math.min(1600, Math.ceil(48 * b.w / b.h))), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(cv, b.x, b.y, b.w, b.h, 0, 0, w, h);
    const p = g.getImageData(0, 0, w, h).data, n = w * h, d = new Float32Array(3 * n); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) d[j * n + i] = p[i * 4 + 2 - j] / 127.5 - 1;
    const o = await run(M[k], d, [1, 3, h, w]), T = o.dims[1], C = o.dims[2], v = o.data, D = M[k + 'D']; let t = '', s = 0, a = 0, last = 0; for (let i = 0; i < T; i++) { let m = 0, q = -1; for (let j = 0; j < C; j++) if (v[i * C + j] > q) { q = v[i * C + j]; m = j; } if (m && m !== last) { t += D[m] === undefined ? '' : D[m]; s += q; a++; } last = m; }
    return [t.trim(), a ? s / a : 0];
  }
  /* 이름 한 줄: 확신이 낮으면 한국어로도 읽고, 그래도 낮으면 상자를 조금 넓히거나 좁혀 다시 읽어 가장 확실한 것 */
  async function name(cv, b, on) {
    let u = b.r || await read(cv, b, 'rec'); const up = (r) => { if (r[0] && r[1] > u[1]) u = r; }; if (u[0] && u[1] >= 0.92) return u; await loadKo(on); up(await read(cv, b, 'ko'));
    if (u[1] < 0.9) for (const [dx, dy] of [[0.12, 0.12], [0.3, 0], [0, -0.1], [-0.1, 0.05]]) { const c = { x: Math.max(0, b.x - dx * b.h), y: Math.max(0, b.y - dy * b.h), w: b.w + 2 * dx * b.h, h: b.h * (1 + 2 * dy) }; up(await read(cv, c, 'rec')); up(await read(cv, c, 'ko')); if (u[1] >= 0.95) break; }
    return u;
  }
  /* 랭킹 정보·유니온원 목록·프로필 화면에서 사람 찾기 = [{ n 닉네임, l 지휘관 레벨, u 유니온 }].
     레벨은 초상화 아래 숫자이고, 닉네임은 그 오른쪽 위, 유니온은 바로 오른쪽 줄. 프로필은 'ID : 숫자' 바로 윗줄이 닉네임 */
  async function people(cv, on) {
    const B = await boxes(cv); for (const b of B) { b.r = b.w > b.h * 0.6 ? await read(cv, b, 'rec') : ['', 0]; b.cy = b.y + b.h / 2; }
    const lv = B.filter((b) => /^\d{1,4}$/.test(b.r[0]) && b.r[1] >= 0.75 && b.w > b.h * 0.8 && b.w < b.h * 2.6 && +b.r[0] > 0), ln = (b) => b.w > b.h * 1.1 && !(b.r[1] > 0.8 && /^[\d.,/ ]+$/.test(b.r[0])), R = [];
    const uni = (r) => (r[1] < 0.8 ? '' : r[0].trim()); /* 확인용이라 흐릿하면 비움 */
    const id = B.find((b) => /I\s*D\s*[:：]?\s*\d{6,}/.test(b.r[0]) && !/UNION/i.test(b.r[0]));
    if (id) {
      const nb = B.filter((b) => b.cy < id.y && id.cy - b.cy < id.h * 3.2 && Math.abs(b.x - id.x) < id.h * 1.2 && b.w > b.h * 0.8).sort((a, b) => b.cy - a.cy)[0], L = lv.filter((b) => b.x + b.w < id.x && Math.abs(b.cy - id.cy) < id.h * 1.6)[0];
      const uh = B.find((b) => /UNION\s*NAME/i.test(b.r[0])), ub = uh && B.filter((b) => b.cy > uh.cy && b.cy - uh.cy < uh.h * 2.6 && Math.abs(b.x - uh.x) < uh.h * 1.5)[0]; if (nb && L) R.push({ n: (await name(cv, nb, on))[0], l: +L.r[0], u: ub ? uni(await name(cv, ub, on)).replace(/\s*L?\s*v?\s*[.．]?\s*\d{1,2}$/i, '') : '' }); return R.filter((x) => x.n);
    }
    /* 숫자마다 자기 크기를 기준으로 오른쪽 위에 이름이 있는지 보고, 세로로 나란한 숫자가 가장 많은 줄만 씀(순위·포인트 숫자 빼기) */
    const C = lv.map((v) => { const H = v.h, x1 = v.x + v.w, near = B.filter((b) => b !== v && ln(b) && b.x > x1 && b.x - x1 < H * 4.6).sort((a, b) => a.x - b.x); return { v, H, near, nb: near.filter((b) => v.cy - b.cy > H * 0.6 && v.cy - b.cy < H * 2.4).sort((a, b) => b.w * b.h - a.w * a.h)[0] }; }).filter((c) => c.nb), col = (c) => C.filter((d) => Math.abs(d.v.x + d.v.w / 2 - c.v.x - c.v.w / 2) < c.H * 0.8 && Math.abs(d.H - c.H) < c.H * 0.4);
    const G = C.map(col).sort((a, b) => b.length - a.length || a[0].H - b[0].H)[0] || [];
    for (const { v, H, near, nb } of G) {
      const n = await name(cv, nb, on); if (!n[0] || n[1] < 0.5) continue;
      const ub = near.find((b) => Math.abs(b.cy - v.cy) < H * 0.6 && b.cy > nb.cy); R.push({ n: n[0], l: +v.r[0], u: ub ? uni(await name(cv, ub, on)) : '', y: v.y });
    }
    return R.sort((a, b) => a.y - b.y).map(({ n, l, u }) => ({ n, l, u }));
  }
  window.doroText = { load, people, boxes, read };
})();
