/**
 * ISO/IEC 18004 QR Code SVG Generator (UTF-8 Byte Mode, ECC Level L, Versions 1–20, Auto Optimal Mask 0–7)
 * Supports up to 858 UTF-8 bytes offline with automatic mask penalty scoring for fast camera scanning.
 */
(function (global) {
  'use strict';

  // [ecCodewordsPerBlock, g1Blocks, g1DataCw, g2Blocks, g2DataCw] — ECC Level L (ISO/IEC 18004 Table 9)
  const VERSION_SPECS_L = [
    null,
    [7, 1, 19, 0, 0],     // V1:  19
    [10, 1, 34, 0, 0],    // V2:  34
    [15, 1, 55, 0, 0],    // V3:  55
    [20, 1, 80, 0, 0],    // V4:  80
    [26, 1, 108, 0, 0],   // V5:  108
    [18, 2, 68, 0, 0],    // V6:  136
    [20, 2, 78, 0, 0],    // V7:  156
    [24, 2, 97, 0, 0],    // V8:  194
    [30, 2, 116, 0, 0],   // V9:  232
    [18, 2, 68, 2, 69],   // V10: 274
    [20, 4, 81, 0, 0],    // V11: 324
    [24, 2, 92, 2, 93],   // V12: 370
    [26, 4, 107, 0, 0],   // V13: 428
    [30, 3, 115, 1, 116], // V14: 461
    [22, 5, 87, 1, 88],   // V15: 523
    [24, 5, 98, 1, 99],   // V16: 589
    [28, 1, 107, 5, 108], // V17: 647
    [30, 5, 120, 1, 121], // V18: 721
    [28, 3, 113, 4, 114], // V19: 795
    [28, 3, 107, 5, 108]  // V20: 861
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
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90]
  ];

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
      for (let j = 0; j < degree; j++) rem[j] ^= gfMul(gen[j + 1], factor);
    }
    return rem;
  }

  function appendBits(bitBuf, val, len) {
    for (let i = len - 1; i >= 0; i--) bitBuf.push((val >>> i) & 1);
  }

  function maskBit(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function evaluatePenalty(mat) {
    const n = mat.length;
    let penalty = 0;

    // Rule 1: 5+ same-color consecutive modules in rows/cols
    for (let y = 0; y < n; y++) {
      let runC = mat[y][0], runLen = 1;
      for (let x = 1; x < n; x++) {
        if (mat[y][x] === runC) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runC = mat[y][x];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }
    for (let x = 0; x < n; x++) {
      let runC = mat[0][x], runLen = 1;
      for (let y = 1; y < n; y++) {
        if (mat[y][x] === runC) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runC = mat[y][x];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    // Rule 2: 2x2 same-color blocks
    for (let y = 0; y < n - 1; y++) {
      for (let x = 0; x < n - 1; x++) {
        const c = mat[y][x];
        if (c === mat[y][x + 1] && c === mat[y + 1][x] && c === mat[y + 1][x + 1]) penalty += 3;
      }
    }

    // Rule 4: Dark/light ratio balance
    let dark = 0;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) dark += mat[y][x];
    }
    const pct = (dark * 100) / (n * n);
    penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;

    return penalty;
  }

  function writeFormatBits(modules, size, mask) {
    const fmtData = (0b01 << 3) | mask; // ECC Level L = 01
    let fRem = fmtData;
    for (let i = 0; i < 10; i++) fRem = (fRem << 1) ^ ((fRem >>> 9) * 0x537);
    const fmtBits = ((fmtData << 10) | fRem) ^ 0x5412;

    for (let i = 0; i <= 5; i++) modules[i][8] = (fmtBits >>> i) & 1;
    modules[7][8] = (fmtBits >>> 6) & 1;
    modules[8][8] = (fmtBits >>> 7) & 1;
    modules[8][7] = (fmtBits >>> 8) & 1;
    for (let i = 9; i < 15; i++) modules[8][14 - i] = (fmtBits >>> i) & 1;

    for (let i = 0; i < 8; i++) modules[8][size - 1 - i] = (fmtBits >>> i) & 1;
    for (let i = 8; i < 15; i++) modules[size - 15 + i][8] = (fmtBits >>> i) & 1;
    modules[size - 8][8] = 1;
  }

  function encodeQRMatrix(text) {
    const bytes = new TextEncoder().encode(String(text || ''));
    let ver = 0;
    for (let v = 1; v < VERSION_SPECS_L.length; v++) {
      const spec = VERSION_SPECS_L[v];
      const capCw = spec[1] * spec[2] + spec[3] * spec[4];
      const lenBits = v <= 9 ? 8 : 16;
      if (4 + lenBits + bytes.length * 8 <= capCw * 8) {
        ver = v;
        break;
      }
    }
    if (!ver) throw new Error('Nội dung QR quá dài (> 858 bytes)');

    const [ecLen, g1Blocks, g1Cw, g2Blocks, g2Cw] = VERSION_SPECS_L[ver];
    const totalDataCw = g1Blocks * g1Cw + g2Blocks * g2Cw;

    const bits = [];
    appendBits(bits, 0b0100, 4);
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

    const finalCodewords = [];
    const maxBlockLen = Math.max(g1Cw, g2Cw);
    for (let i = 0; i < maxBlockLen; i++) {
      for (let b = 0; b < blocksData.length; b++) {
        if (i < blocksData[b].length) finalCodewords.push(blocksData[b][i]);
      }
    }
    for (let i = 0; i < ecLen; i++) {
      for (let b = 0; b < blocksEc.length; b++) finalCodewords.push(blocksEc[b][i]);
    }

    const size = 17 + ver * 4;
    const baseModules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(x, y, dark) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      baseModules[y][x] = dark ? 1 : 0;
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

    for (let i = 0; i < size; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    drawFinder(3, 3);
    drawFinder(size - 4, 3);
    drawFinder(3, size - 4);

    const coords = ALIGN_COORDS[ver];
    for (let i = 0; i < coords.length; i++) {
      for (let j = 0; j < coords.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === coords.length - 1) || (i === coords.length - 1 && j === 0)) continue;
        drawAlignment(coords[i], coords[j]);
      }
    }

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
    setFunc(8, size - 8, true);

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
            baseModules[y][x] = (finalCodewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
        }
      }
    }

    // Evaluate all 8 ISO/IEC 18004 masks and pick the lowest penalty for crispest camera scanning
    let bestMat = null;
    let bestPenalty = Infinity;
    for (let m = 0; m < 8; m++) {
      const candidate = baseModules.map((row) => new Uint8Array(row));
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (!isFunc[y][x] && maskBit(m, x, y)) candidate[y][x] ^= 1;
        }
      }
      writeFormatBits(candidate, size, m);
      const p = evaluatePenalty(candidate);
      if (p < bestPenalty) {
        bestPenalty = p;
        bestMat = candidate;
      }
    }
    return bestMat;
  }

  function renderQRSvg(text, pixelSize = 210) {
    try {
      const mat = encodeQRMatrix(text);
      const n = mat.length;
      const border = 4;
      const dim = n + border * 2;
      let path = '';
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (mat[y][x]) path += `M${x + border},${y + border}h1v1h-1z`;
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" class="qr-svg"><rect width="100%" height="100%" rx="2" fill="#ffffff"/><path d="${path}" fill="#1C1917"/></svg>`;
    } catch (err) {
      return `<div class="qr-error">Không tạo được QR: ${err.message}</div>`;
    }
  }

  global.GoalQR = { renderQRSvg, encodeQRMatrix };
})(window);
