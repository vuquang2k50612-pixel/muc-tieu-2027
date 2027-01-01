/**
 * Lightweight, dependency-free ISO/IEC 18004 QR Code SVG Generator (UTF-8 Byte Mode, ECC Level L, V1-V15)
 * Generates crisp, scannable QR codes 100% locally offline without sending URLs/keys to external APIs.
 */
(function (global) {
  'use strict';

  // [ecCodewordsPerBlock, group1Blocks, group1DataCw, group2Blocks, group2DataCw]
  const VERSION_SPECS_L = [
    null,
    [7, 1, 19, 0, 0],
    [10, 1, 34, 0, 0],
    [15, 1, 55, 0, 0],
    [20, 1, 80, 0, 0],
    [26, 1, 108, 0, 0],
    [18, 2, 68, 0, 0],
    [20, 2, 78, 0, 0],
    [24, 2, 97, 0, 0],
    [30, 2, 116, 0, 0],
    [18, 2, 68, 2, 69],
    [20, 4, 81, 0, 0],
    [24, 2, 92, 2, 93],
    [26, 4, 107, 0, 0],
    [30, 3, 115, 1, 116],
    [22, 5, 87, 1, 88]
  ];

  const ALIGN_COORDS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70]
  ];

  // GF(256) tables
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, degree) {
    const gen = rsGeneratorPoly(degree);
    const rem = new Uint8Array(degree);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < degree - 1; j++) rem[j] = rem[j + 1];
      rem[degree - 1] = 0;
      for (let j = 0; j < degree; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return rem;
  }

  function appendBits(bitBuf, val, len) {
    for (let i = len - 1; i >= 0; i--) {
      bitBuf.push((val >>> i) & 1);
    }
  }

  function encodeQRMatrix(text) {
    const bytes = new TextEncoder().encode(String(text || ''));
    let ver = 0;
    for (let v = 1; v <= 15; v++) {
      const spec = VERSION_SPECS_L[v];
      const capCw = spec[1] * spec[2] + spec[3] * spec[4];
      const lenBits = v <= 9 ? 8 : 16;
      const neededBits = 4 + lenBits + bytes.length * 8;
      if (neededBits <= capCw * 8) {
        ver = v;
        break;
      }
    }
    if (!ver) throw new Error('Nội dung QR quá dài');

    const spec = VERSION_SPECS_L[ver];
    const [ecLen, g1Blocks, g1Cw, g2Blocks, g2Cw] = spec;
    const totalDataCw = g1Blocks * g1Cw + g2Blocks * g2Cw;

    const bits = [];
    appendBits(bits, 0b0100, 4); // Byte mode
    appendBits(bits, bytes.length, ver <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) appendBits(bits, bytes[i], 8);

    const maxBits = totalDataCw * 8;
    appendBits(bits, 0, Math.min(4, maxBits - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = new Uint8Array(totalDataCw);
    for (let i = 0; i < bits.length / 8; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
      dataCw[i] = b;
    }
    for (let i = bits.length / 8, padIdx = 0; i < totalDataCw; i++, padIdx++) {
      dataCw[i] = padIdx % 2 === 0 ? 0xec : 0x11;
    }

    // Split into blocks & compute Reed-Solomon EC
    const blocksData = [];
    const blocksEc = [];
    let offset = 0;
    for (let b = 0; b < g1Blocks + g2Blocks; b++) {
      const len = b < g1Blocks ? g1Cw : g2Cw;
      const slice = dataCw.slice(offset, offset + len);
      offset += len;
      blocksData.push(slice);
      blocksEc.push(rsRemainder(slice, ecLen));
    }

    // Interleave data and EC codewords
    const finalCodewords = [];
    const maxBlockLen = Math.max(g1Cw, g2Cw);
    for (let i = 0; i < maxBlockLen; i++) {
      for (let b = 0; b < blocksData.length; b++) {
        if (i < blocksData[b].length) finalCodewords.push(blocksData[b][i]);
      }
    }
    for (let i = 0; i < ecLen; i++) {
      for (let b = 0; b < blocksEc.length; b++) {
        finalCodewords.push(blocksEc[b][i]);
      }
    }

    const size = 17 + ver * 4;
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(x, y, dark) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      modules[y][x] = dark ? 1 : 0;
      isFunc[y][x] = 1;
    }

    function drawFinder(cx, cy) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          setFunc(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
      }
    }

    function drawAlignment(cx, cy) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFunc(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }

    // Timing patterns
    for (let i = 0; i < size; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Finder patterns
    drawFinder(3, 3);
    drawFinder(size - 4, 3);
    drawFinder(3, size - 4);

    // Alignment patterns
    const coords = ALIGN_COORDS[ver];
    for (let i = 0; i < coords.length; i++) {
      for (let j = 0; j < coords.length; j++) {
        if (
          (i === 0 && j === 0) ||
          (i === 0 && j === coords.length - 1) ||
          (i === coords.length - 1 && j === 0)
        ) continue;
        drawAlignment(coords[i], coords[j]);
      }
    }

    // Reserve format info bits
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(size - 1 - i, 8, false);
      setFunc(8, size - 1 - i, false);
    }
    setFunc(8, size - 8, true); // Dark module

    // Version info for ver >= 7
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const vBits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >>> i) & 1) !== 0;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // Place data bits zig-zag
    let bitIdx = 0;
    const totalBits = finalCodewords.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!isFunc[y][x] && bitIdx < totalBits) {
            const bit = ((finalCodewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
            modules[y][x] = bit ? 1 : 0;
            bitIdx++;
          }
        }
      }
    }

    // Apply mask 0 ((x + y) % 2 === 0) and write format info for ECC Level L (01) + Mask 0 (000)
    const mask = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!isFunc[y][x] && (x + y) % 2 === 0) {
          modules[y][x] ^= 1;
        }
      }
    }

    const fmtData = (0b01 << 3) | mask; // Level L = 01
    let fRem = fmtData;
    for (let i = 0; i < 10; i++) fRem = (fRem << 1) ^ ((fRem >>> 9) * 0x537);
    const fmtBits = ((fmtData << 10) | fRem) ^ 0x5412;

    for (let i = 0; i <= 5; i++) setFunc(8, i, ((fmtBits >>> i) & 1) !== 0);
    setFunc(8, 7, ((fmtBits >>> 6) & 1) !== 0);
    setFunc(8, 8, ((fmtBits >>> 7) & 1) !== 0);
    setFunc(7, 8, ((fmtBits >>> 8) & 1) !== 0);
    for (let i = 9; i < 15; i++) setFunc(14 - i, 8, ((fmtBits >>> i) & 1) !== 0);

    for (let i = 0; i < 8; i++) setFunc(size - 1 - i, 8, ((fmtBits >>> i) & 1) !== 0);
    for (let i = 8; i < 15; i++) setFunc(8, size - 15 + i, ((fmtBits >>> i) & 1) !== 0);
    setFunc(8, size - 8, true);

    return modules;
  }

  function renderQRSvg(text, pixelSize = 210) {
    try {
      const mat = encodeQRMatrix(text);
      const n = mat.length;
      const border = 3;
      const dim = n + border * 2;
      let path = '';
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (mat[y][x]) {
            path += `M${x + border},${y + border}h1v1h-1z`;
          }
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" class="qr-svg"><rect width="100%" height="100%" rx="2" fill="#ffffff"/><path d="${path}" fill="#0f172a"/></svg>`;
    } catch (err) {
      return `<div class="qr-error">Không tạo được QR: ${err.message}</div>`;
    }
  }

  global.GoalQR = { renderQRSvg, encodeQRMatrix };
})(window);
