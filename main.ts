const { mkdirSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const FACES = 'URFDLB';
const IDENTITY_CP = [0, 1, 2, 3, 4, 5, 6, 7];
const IDENTITY_EP = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const BASIC = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

class Cube {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];

  constructor(cp = IDENTITY_CP, co = [0, 0, 0, 0, 0, 0, 0, 0], ep = IDENTITY_EP, eo = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) {
    this.cp = cp.slice();
    this.co = co.slice();
    this.ep = ep.slice();
    this.eo = eo.slice();
  }

  clone() {
    return new Cube(this.cp, this.co, this.ep, this.eo);
  }

  turn(move: number) {
    const effect = MOVES[move];
    const cp = new Array(8);
    const co = new Array(8);
    const ep = new Array(12);
    const eo = new Array(12);
    for (let i = 0; i < 8; i++) {
      const from = effect.cp[i];
      cp[i] = this.cp[from];
      co[i] = (this.co[from] + effect.co[i]) % 3;
    }
    for (let i = 0; i < 12; i++) {
      const from = effect.ep[i];
      ep[i] = this.ep[from];
      eo[i] = (this.eo[from] + effect.eo[i]) % 2;
    }
    this.cp = cp;
    this.co = co;
    this.ep = ep;
    this.eo = eo;
    return this;
  }

  isSolved() {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }
}

function multiply(a: any, b: any) {
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    cp[i] = a.cp[b.cp[i]];
    co[i] = (a.co[b.cp[i]] + b.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    ep[i] = a.ep[b.ep[i]];
    eo[i] = (a.eo[b.ep[i]] + b.eo[i]) % 2;
  }
  return { cp, co, ep, eo };
}

const MOVES: any[] = [];
for (let face = 0; face < 6; face++) {
  let effect = { cp: IDENTITY_CP, co: [0, 0, 0, 0, 0, 0, 0, 0], ep: IDENTITY_EP, eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
  for (let power = 0; power < 3; power++) {
    effect = multiply(effect, BASIC[face]);
    MOVES.push(effect);
  }
}
const INVERSE = new Uint8Array(18);
for (let move = 0; move < 18; move++) INVERSE[move] = (move / 3 | 0) * 3 + (2 - move % 3);

const CORNER_FACELET = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EDGE_FACELET = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

function fromFacelets(s: string) {
  if (!/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  const seenC = new Set<number>();
  const seenE = new Set<number>();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const a = s[CORNER_FACELET[i][ori]];
    const b = s[CORNER_FACELET[i][(ori + 1) % 3]];
    const c = s[CORNER_FACELET[i][(ori + 2) % 3]];
    const piece = CORNER_COLOR.findIndex((color) => color[0] === a && color[1] === b && color[2] === c);
    if (piece < 0 || seenC.has(piece)) return null;
    seenC.add(piece);
    cp[i] = piece;
    co[i] = ori;
  }
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]];
    const b = s[EDGE_FACELET[i][1]];
    let piece = EDGE_COLOR.findIndex((color) => color[0] === a && color[1] === b);
    let ori = 0;
    if (piece < 0) {
      piece = EDGE_COLOR.findIndex((color) => color[0] === b && color[1] === a);
      ori = 1;
    }
    if (piece < 0 || seenE.has(piece)) return null;
    seenE.add(piece);
    ep[i] = piece;
    eo[i] = ori;
  }
  const cube = new Cube(cp, co, ep, eo);
  return toFacelets(cube) === s ? cube : null;
}

function toFacelets(cube: Cube) {
  const out = new Array(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
  for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) out[CORNER_FACELET[i][(n + cube.co[i]) % 3]] = CORNER_COLOR[cube.cp[i]][n];
  for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) out[EDGE_FACELET[i][(n + cube.eo[i]) % 2]] = EDGE_COLOR[cube.ep[i]][n];
  return out.join('');
}

function permutationRank(values: number[]) {
  let rank = 0;
  for (let i = 0; i < values.length; i++) {
    let smaller = 0;
    for (let j = i + 1; j < values.length; j++) if (values[j] < values[i]) smaller++;
    rank += smaller * FACTORIAL[values.length - i - 1];
  }
  return rank;
}

function permutationUnrank(rank: number, length: number) {
  const available = [];
  for (let i = 0; i < length; i++) available.push(i);
  const result = new Array(length);
  for (let i = 0; i < length; i++) {
    const factor = FACTORIAL[length - i - 1];
    const index = (rank / factor) | 0;
    rank %= factor;
    result[i] = available.splice(index, 1)[0];
  }
  return result;
}

const FACTORIAL = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const SLICE_INDEX = new Int16Array(4096);
SLICE_INDEX.fill(-1);
const SLICE_MASKS = new Uint16Array(495);
let sliceCount = 0;
for (let mask = 0; mask < 4096; mask++) {
  let bits = 0;
  for (let x = mask; x; x &= x - 1) bits++;
  if (bits === 4) {
    SLICE_INDEX[mask] = sliceCount;
    SLICE_MASKS[sliceCount++] = mask;
  }
}
const SLICE_SOLVED = SLICE_INDEX[0xf00];

function twistCoordinate(cube: Cube) {
  let value = 0;
  for (let i = 0; i < 7; i++) value = value * 3 + cube.co[i];
  return value;
}

function flipCoordinate(cube: Cube) {
  let value = 0;
  for (let i = 0; i < 11; i++) value = value * 2 + cube.eo[i];
  return value;
}

function sliceCoordinate(cube: Cube) {
  let mask = 0;
  for (let i = 0; i < 12; i++) if (cube.ep[i] >= 8) mask |= 1 << i;
  return SLICE_INDEX[mask];
}

function buildPhase1Tables() {
  const twistMoves = new Uint16Array(2187 * 18);
  const flipMoves = new Uint16Array(2048 * 18);
  const sliceMoves = new Uint16Array(495 * 18);
  for (let value = 0; value < 2187; value++) {
    const co = new Array(8).fill(0);
    let rest = value;
    let sum = 0;
    for (let i = 6; i >= 0; i--) {
      co[i] = rest % 3;
      rest = (rest / 3) | 0;
      sum += co[i];
    }
    co[7] = (3 - sum % 3) % 3;
    for (let move = 0; move < 18; move++) {
      const effect = MOVES[move];
      let next = 0;
      for (let i = 0; i < 7; i++) next = next * 3 + (co[effect.cp[i]] + effect.co[i]) % 3;
      twistMoves[value * 18 + move] = next;
    }
  }
  for (let value = 0; value < 2048; value++) {
    const eo = new Array(12).fill(0);
    let rest = value;
    let sum = 0;
    for (let i = 10; i >= 0; i--) {
      eo[i] = rest & 1;
      rest >>= 1;
      sum += eo[i];
    }
    eo[11] = sum & 1;
    for (let move = 0; move < 18; move++) {
      const effect = MOVES[move];
      let next = 0;
      for (let i = 0; i < 11; i++) next = (next << 1) | (eo[effect.ep[i]] ^ effect.eo[i]);
      flipMoves[value * 18 + move] = next;
    }
  }
  for (let value = 0; value < 495; value++) {
    const mask = SLICE_MASKS[value];
    for (let move = 0; move < 18; move++) {
      const effect = MOVES[move];
      let nextMask = 0;
      for (let i = 0; i < 12; i++) if (mask & (1 << effect.ep[i])) nextMask |= 1 << i;
      sliceMoves[value * 18 + move] = SLICE_INDEX[nextMask];
    }
  }
  return { twistMoves, flipMoves, sliceMoves };
}

function buildPrune(moveTable: Uint16Array, size: number, moveCount: number, target: number) {
  const distance = new Int8Array(size);
  distance.fill(-1);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  distance[target] = 0;
  queue[tail++] = target;
  while (head < tail) {
    const current = queue[head++];
    const nextDistance = distance[current] + 1;
    const offset = current * moveCount;
    for (let move = 0; move < moveCount; move++) {
      const next = moveTable[offset + move];
      if (distance[next] < 0) {
        distance[next] = nextDistance;
        queue[tail++] = next;
      }
    }
  }
  return distance;
}

function buildPhase2Tables() {
  const moveList = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];
  const cpMoves = new Uint16Array(40320 * 10);
  const allCpMoves = new Uint16Array(40320 * 18);
  const udMoves = new Uint16Array(40320 * 10);
  const sliceMoves = new Uint8Array(24 * 10);
  for (let value = 0; value < 40320; value++) {
    const permutation = permutationUnrank(value, 8);
    for (let move = 0; move < 18; move++) {
      const effect = MOVES[move];
      const next = new Array(8);
      for (let position = 0; position < 8; position++) next[position] = permutation[effect.cp[position]];
      allCpMoves[value * 18 + move] = permutationRank(next);
    }
    for (let i = 0; i < 10; i++) {
      const effect = MOVES[moveList[i]];
      const next = new Array(8);
      for (let position = 0; position < 8; position++) next[position] = permutation[effect.cp[position]];
      cpMoves[value * 10 + i] = permutationRank(next);
    }
  }
  for (let value = 0; value < 40320; value++) {
    const permutation = permutationUnrank(value, 8);
    for (let i = 0; i < 10; i++) {
      const effect = MOVES[moveList[i]];
      const next = new Array(8);
      for (let position = 0; position < 8; position++) next[position] = permutation[effect.ep[position]];
      udMoves[value * 10 + i] = permutationRank(next);
    }
  }
  for (let value = 0; value < 24; value++) {
    const permutation = permutationUnrank(value, 4);
    for (let i = 0; i < 10; i++) {
      const effect = MOVES[moveList[i]];
      const next = new Array(4);
      for (let position = 0; position < 4; position++) next[position] = permutation[effect.ep[position + 8] - 8];
      sliceMoves[value * 10 + i] = permutationRank(next);
    }
  }
  return { moveList, cpMoves, allCpMoves, udMoves, sliceMoves };
}

function buildCombinedPrune(firstMoves: Uint16Array, sliceMoves: Uint8Array, firstSize: number) {
  const size = firstSize * 24;
  const distance = new Int8Array(size);
  distance.fill(-1);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  distance[0] = 0;
  queue[tail++] = 0;
  while (head < tail) {
    const current = queue[head++];
    const first = (current / 24) | 0;
    const slice = current % 24;
    const nextDistance = distance[current] + 1;
    for (let move = 0; move < 10; move++) {
      const next = firstMoves[first * 10 + move] * 24 + sliceMoves[slice * 10 + move];
      if (distance[next] < 0) {
        distance[next] = nextDistance;
        queue[tail++] = next;
      }
    }
  }
  return distance;
}

function buildPhase1Prune(firstMoves: Uint16Array, firstSize: number, secondMoves = phase1.sliceMoves, secondSize = 495, target = SLICE_SOLVED) {
  const size = firstSize * secondSize;
  const distance = new Int8Array(size);
  distance.fill(-1);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  distance[target] = 0;
  queue[tail++] = target;
  while (head < tail) {
    const current = queue[head++];
    const firstOffset = (current / secondSize | 0) * 18;
    const secondOffset = current % secondSize * 18;
    const nextDistance = distance[current] + 1;
    for (let move = 0; move < 18; move++) {
      const next = firstMoves[firstOffset + move] * secondSize + secondMoves[secondOffset + move];
      if (distance[next] < 0) {
        distance[next] = nextDistance;
        queue[tail++] = next;
      }
    }
  }
  return distance;
}

const PHASE1_HASH_BITS = 27;
const PHASE1_HASH_DEPTH = 7;

function phase1Hash(twist: number, flip: number, slice: number) {
  const coordinate = (twist * 2048 + flip) * 495 + slice;
  return Math.imul(coordinate ^ coordinate >>> 16, 0x9e3779b1) >>> (32 - PHASE1_HASH_BITS);
}

function buildPhase1HashPrune() {
  const maximum = PHASE1_HASH_DEPTH;
  const distance = new Uint8Array(1 << (PHASE1_HASH_BITS - 2));
  distance.fill(255);
  const seen = new Uint32Array(1 << 22);
  let queue = new Uint32Array(1 << 21);
  let head = 0;
  let tail = 1;
  queue[0] = SLICE_SOLVED;
  const rootHash = phase1Hash(0, 0, SLICE_SOLVED);
  distance[rootHash >>> 2] &= ~(3 << ((rootHash & 3) * 2));
  const rootIndex = Math.imul(SLICE_SOLVED, 0x9e3779b1) >>> 0 & (seen.length - 1);
  seen[rootIndex] = SLICE_SOLVED + 1;
  for (let depth = 1; depth <= maximum; depth++) {
    const end = tail;
    while (head < end) {
      const current = queue[head++];
      const twistOffset = (current / (2048 * 495) | 0) * 18;
      const flipOffset = (current / 495 | 0) % 2048 * 18;
      const sliceOffset = current % 495 * 18;
      for (let move = 0; move < 18; move++) {
        const next = (phase1.twistMoves[twistOffset + move] * 2048 + phase1.flipMoves[flipOffset + move]) * 495 + phase1.sliceMoves[sliceOffset + move];
        const hash = Math.imul(next ^ next >>> 16, 0x9e3779b1) >>> 0;
        const index = hash >>> (32 - PHASE1_HASH_BITS);
        const offset = index >>> 2;
        const shift = (index & 3) * 2;
        const value = Math.max(0, depth - maximum + 2);
        if ((distance[offset] >>> shift & 3) > value) distance[offset] = distance[offset] & ~(3 << shift) | value << shift;
        if (depth === maximum) continue;
        let bucket = hash & (seen.length - 1);
        while (seen[bucket] !== 0 && seen[bucket] !== next + 1) bucket = (bucket + 1) & (seen.length - 1);
        if (seen[bucket] !== 0) continue;
        seen[bucket] = next + 1;
        if (tail === queue.length) {
          const larger = new Uint32Array(queue.length * 2);
          larger.set(queue);
          queue = larger;
        }
        queue[tail++] = next;
      }
    }
  }
  return distance;
}

const phase1 = buildPhase1Tables();
const phase1PruneTwist = buildPrune(phase1.twistMoves, 2187, 18, 0);
const phase1PruneFlip = buildPrune(phase1.flipMoves, 2048, 18, 0);
const phase1PruneSlice = buildPrune(phase1.sliceMoves, 495, 18, SLICE_SOLVED);
const phase1PruneTwistSlice = buildPhase1Prune(phase1.twistMoves, 2187);
const phase1PruneFlipSlice = buildPhase1Prune(phase1.flipMoves, 2048);
const phase1PruneTwistFlip = buildPhase1Prune(phase1.twistMoves, 2187, phase1.flipMoves, 2048, 0);
const phase1PruneHash = buildPhase1HashPrune();
const phase2 = buildPhase2Tables();
const phase2PruneCorner = buildPrune(phase2.cpMoves, 40320, 10, 0);
const phase2PruneCp = buildCombinedPrune(phase2.cpMoves, phase2.sliceMoves, 40320);
const phase2PruneUd = buildCombinedPrune(phase2.udMoves, phase2.sliceMoves, 40320);

const FACELET_POSITIONS: number[][] = [];
const FACELET_NORMALS: number[][] = [];
for (let face = 0; face < 6; face++) {
  for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) {
    let position: number[];
    let normal: number[];
    if (face === 0) { position = [column - 1, 1, row - 1]; normal = [0, 1, 0]; }
    else if (face === 1) { position = [1, 1 - row, 1 - column]; normal = [1, 0, 0]; }
    else if (face === 2) { position = [column - 1, 1 - row, 1]; normal = [0, 0, 1]; }
    else if (face === 3) { position = [column - 1, -1, 1 - row]; normal = [0, -1, 0]; }
    else if (face === 4) { position = [-1, 1 - row, column - 1]; normal = [-1, 0, 0]; }
    else { position = [1 - column, 1 - row, -1]; normal = [0, 0, -1]; }
    FACELET_POSITIONS.push(position);
    FACELET_NORMALS.push(normal);
  }
}

function vectorKey(position: number[], normal: number[]) {
  return `${position[0]},${position[1]},${position[2]}|${normal[0]},${normal[1]},${normal[2]}`;
}

const FACELET_INDEX = new Map<string, number>();
for (let i = 0; i < 54; i++) FACELET_INDEX.set(vectorKey(FACELET_POSITIONS[i], FACELET_NORMALS[i]), i);

function cross(a: number[], b: number[]) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function rotateMinusQuarter(vector: number[], normal: number[]) {
  const dot = vector[0] * normal[0] + vector[1] * normal[1] + vector[2] * normal[2];
  const perpendicular = cross(normal, vector);
  return [normal[0] * dot - perpendicular[0], normal[1] * dot - perpendicular[1], normal[2] * dot - perpendicular[2]];
}

function makeFaceletMove(face: number) {
  const normal = FACELET_NORMALS[face * 9 + 4];
  const permutation = new Uint8Array(54);
  for (let i = 0; i < 54; i++) {
    let position = FACELET_POSITIONS[i];
    let stickerNormal = FACELET_NORMALS[i];
    if (position[0] * normal[0] + position[1] * normal[1] + position[2] * normal[2] === 1) {
      position = rotateMinusQuarter(position, normal);
      stickerNormal = rotateMinusQuarter(stickerNormal, normal);
    }
    permutation[i] = FACELET_INDEX.get(vectorKey(position, stickerNormal))!;
  }
  return permutation;
}

function makeRotation(axis: number[], quarterTurns: number) {
  const permutation = new Uint8Array(54);
  for (let i = 0; i < 54; i++) {
    let position = FACELET_POSITIONS[i];
    let normal = FACELET_NORMALS[i];
    for (let k = 0; k < quarterTurns; k++) {
      position = rotateMinusQuarter(position, axis);
      normal = rotateMinusQuarter(normal, axis);
    }
    permutation[i] = FACELET_INDEX.get(vectorKey(position, normal))!;
  }
  return permutation;
}

const FACELET_MOVES = FACES.split('').map((_, face) => makeFaceletMove(face));
const ROTATE_FB = makeRotation([1, 0, 0], 3);
const ROTATE_LR = makeRotation([0, 0, 1], 1);

function permuteFacelets(facelets: string, permutation: Uint8Array) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[permutation[i]] = facelets[i];
  return out.join('');
}

function rotatedFacelets(facelets: string, permutation: Uint8Array) {
  const rotated = permuteFacelets(facelets, permutation).split('');
  const colors = new Map<string, string>();
  for (let face = 0; face < 6; face++) colors.set(rotated[9 * face + 4], FACES[face]);
  for (let i = 0; i < 54; i++) rotated[i] = colors.get(rotated[i])!;
  return rotated.join('');
}

function rotationFaceMap(permutation: Uint8Array) {
  const faceMap = new Array(6);
  for (let face = 0; face < 6; face++) faceMap[face] = (permutation[face * 9 + 4] / 9) | 0;
  return faceMap;
}

function applyFacelets(facelets: string, moves: number[]) {
  let result = facelets;
  for (const move of moves) {
    const permutation = FACELET_MOVES[move / 3 | 0];
    for (let power = 0; power <= move % 3; power++) result = permuteFacelets(result, permutation);
  }
  return result;
}

function inverseCube(cube: Cube) {
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  for (let position = 0; position < 8; position++) {
    cp[cube.cp[position]] = position;
    co[cube.cp[position]] = (3 - cube.co[position]) % 3;
  }
  for (let position = 0; position < 12; position++) {
    ep[cube.ep[position]] = position;
    eo[cube.ep[position]] = (2 - cube.eo[position]) % 2;
  }
  return new Cube(cp, co, ep, eo);
}

function rotateCube(cube: Cube, permutation: Uint8Array) {
  return fromFacelets(rotatedFacelets(toFacelets(cube), permutation))!;
}

function phase1Coordinates(cube: Cube) {
  return [twistCoordinate(cube), flipCoordinate(cube), sliceCoordinate(cube)];
}

function phase2Coordinates(cube: Cube) {
  return [permutationRank(cube.cp), permutationRank(cube.ep.slice(0, 8)), permutationRank(cube.ep.slice(8).map((value) => value - 8))];
}

const PHASE2_FACES = [0, 0, 0, 3, 3, 3, 1, 4, 2, 5];
const PHASE1_ORDER = [0, 1, 2, 3, 4, 5];
const POWER_ORDER = [0, 1, 2];

function solveBounded(cube: Cube, upperBound: number, budget: { phase1: number; phase2: number }, shares = 1) {
  const initial = phase1Coordinates(cube);
  const edgeStack = Array.from({ length: 24 }, () => new Uint8Array(12));
  edgeStack[0].set(cube.ep);
  let validEdges = 0;
  const path: number[] = [];
  const counters = { phase1: 0, phase2: 0 };
  const limits = { phase1: Math.floor(budget.phase1 / shares), phase2: Math.floor(budget.phase2 / shares) };
  let best: number[] | null = null;
  let bestLength = upperBound + 1;
  const shortenBudget = () => {
    const cap = bestLength <= 17 ? 1000 : bestLength <= 18 ? 600000 : limits.phase1;
    limits.phase1 = Math.min(limits.phase1, counters.phase1 + cap);
  };
  shortenBudget();
  const phase2Search = (corner: number, edge: number, slice: number, depth: number, lastFace: number): boolean => {
    if (counters.phase2 >= limits.phase2) return false;
    counters.phase2++;
    if (corner === 0 && edge === 0 && slice === 0) return true;
    if (depth === 0) return false;
    if (Math.max(phase2PruneCp[corner * 24 + slice], phase2PruneUd[edge * 24 + slice]) > depth) return false;
    for (let move = 0; move < 10; move++) {
      const face = PHASE2_FACES[move];
      if (face === lastFace || face === lastFace - 3) continue;
      path.push(phase2.moveList[move]);
      if (phase2Search(phase2.cpMoves[corner * 10 + move], phase2.udMoves[edge * 10 + move], phase2.sliceMoves[slice * 10 + move], depth - 1, face)) return true;
      path.pop();
      if (counters.phase2 >= limits.phase2) break;
    }
    return false;
  };
  const tryPhase2 = (phase1Depth: number, lastFace: number, corner: number) => {
    if (phase1Depth + phase2PruneCorner[corner] >= bestLength) return;
    for (; validEdges < phase1Depth; validEdges++) {
      const effect = MOVES[path[validEdges]].ep;
      const current = edgeStack[validEdges];
      const next = edgeStack[validEdges + 1];
      for (let position = 0; position < 12; position++) next[position] = current[effect[position]];
    }
    const edges = edgeStack[phase1Depth];
    const edge = permutationRank(edges.subarray(0, 8));
    const middle = permutationRank(edges.subarray(8));
    const minimum = Math.max(phase2PruneCp[corner * 24 + middle], phase2PruneUd[edge * 24 + middle]);
    if (phase1Depth + minimum >= bestLength) return;
    const maximum = bestLength - 1 - phase1Depth;
    for (let depth = minimum; depth <= maximum; depth++) {
      if (phase2Search(corner, edge, middle, depth, lastFace)) {
        best = path.slice();
        bestLength = best.length;
        shortenBudget();
        path.length = phase1Depth;
        return;
      }
      path.length = phase1Depth;
      if (counters.phase2 >= limits.phase2) break;
    }
  };
  const minimum = Math.max(phase1PruneTwistSlice[initial[0] * 495 + initial[2]], phase1PruneFlipSlice[initial[1] * 495 + initial[2]], phase1PruneTwistFlip[initial[0] * 2048 + initial[1]]);
  for (let phase1Depth = minimum; phase1Depth <= 14 && phase1Depth < bestLength; phase1Depth++) {
    const search = (twist: number, flip: number, slice: number, corner: number, depth: number, lastFace: number): void => {
      if (counters.phase1 >= limits.phase1 || counters.phase2 >= limits.phase2) return;
      counters.phase1++;
      const remaining = phase1Depth - depth;
      if (remaining === 0) {
        tryPhase2(phase1Depth, lastFace, corner);
        return;
      }
      if (remaining < 5 && twist === 0 && flip === 0 && slice === SLICE_SOLVED) return;
      for (let faceIndex = 0; faceIndex < 6; faceIndex++) {
        const face = PHASE1_ORDER[faceIndex];
        if (face === lastFace || face === lastFace - 3) continue;
        for (let powerIndex = 0; powerIndex < 3; powerIndex++) {
          const move = face * 3 + POWER_ORDER[powerIndex];
          const nextTwist = phase1.twistMoves[twist * 18 + move];
          const nextSlice = phase1.sliceMoves[slice * 18 + move];
          const twistBound = phase1PruneTwistSlice[nextTwist * 495 + nextSlice];
          if (twistBound > remaining) break;
          if (twistBound === remaining) continue;
          const nextFlip = phase1.flipMoves[flip * 18 + move];
          const flipBound = phase1PruneFlipSlice[nextFlip * 495 + nextSlice];
          if (flipBound > remaining) break;
          if (flipBound === remaining) continue;
          const jointBound = phase1PruneTwistFlip[nextTwist * 2048 + nextFlip];
          if (jointBound > remaining) break;
          if (jointBound === remaining) continue;
          if (remaining <= PHASE1_HASH_DEPTH + 1) {
            const hash = phase1Hash(nextTwist, nextFlip, nextSlice);
            const hashBound = phase1PruneHash[hash >>> 2] >>> ((hash & 3) * 2) & 3;
            if (hashBound > 0 && hashBound + PHASE1_HASH_DEPTH - 2 > remaining) break;
            if (hashBound > 0 && hashBound + PHASE1_HASH_DEPTH - 2 === remaining) continue;
          }
          const nextCorner = phase2.allCpMoves[corner * 18 + move];
          path.push(move);
          search(nextTwist, nextFlip, nextSlice, nextCorner, depth + 1, face);
          path.pop();
          if (validEdges > depth) validEdges = depth;
          if (counters.phase1 >= limits.phase1 || counters.phase2 >= limits.phase2) break;
        }
        if (counters.phase1 >= limits.phase1 || counters.phase2 >= limits.phase2) break;
      }
    };
    path.length = 0;
    search(initial[0], initial[1], initial[2], permutationRank(cube.cp), 0, -1);
    if (counters.phase1 >= limits.phase1 || counters.phase2 >= limits.phase2) break;
  }
  budget.phase1 -= counters.phase1;
  budget.phase2 -= counters.phase2;
  return { moves: best, counters };
}

function mapBack(moves: number[], faceMap: number[]) {
  const inverseFaces = new Array(6);
  for (let oldFace = 0; oldFace < 6; oldFace++) inverseFaces[faceMap[oldFace]] = oldFace;
  return moves.map((move) => inverseFaces[move / 3 | 0] * 3 + move % 3);
}

function invertMoves(moves: number[]) {
  const result = [];
  for (let i = moves.length - 1; i >= 0; i--) result.push(INVERSE[moves[i]]);
  return result;
}

function reduceMoves(moves: number[]) {
  const result: number[] = [];
  for (const move of moves) {
    const face = move / 3 | 0;
    let merged = false;
    for (let index = result.length - 1; index >= 0; index--) {
      const previousFace = result[index] / 3 | 0;
      if (previousFace === face) {
        const power = (result[index] % 3 + move % 3 + 2) % 4;
        if (power === 0) result.splice(index, 1);
        else result[index] = face * 3 + power - 1;
        merged = true;
        break;
      }
      if (previousFace % 3 !== face % 3) break;
    }
    if (!merged) result.push(move);
  }
  return result;
}

function verify(original: Cube, facelets: string, moves: number[]) {
  const cubie = original.clone().apply(moves);
  return cubie.isSolved() && applyFacelets(facelets, moves) === 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
}

Cube.prototype.apply = function (moves: number[]) {
  for (const move of moves) this.turn(move);
  return this;
};

function makeCandidates(cube: Cube) {
  const views = [
    { permutation: null, faceMap: [0, 1, 2, 3, 4, 5] },
    { permutation: ROTATE_FB, faceMap: rotationFaceMap(ROTATE_FB) },
    { permutation: ROTATE_LR, faceMap: rotationFaceMap(ROTATE_LR) },
  ];
  const candidates: { cube: Cube; faceMap: number[]; niss: boolean }[] = [];
  for (const view of views) {
    const viewed = view.permutation ? rotateCube(cube, view.permutation) : cube.clone();
    candidates.push({ cube: viewed, faceMap: view.faceMap, niss: false });
    candidates.push({ cube: inverseCube(viewed), faceMap: view.faceMap, niss: true });
  }
  return candidates;
}

function solveCube(cube: Cube, facelets: string) {
  const candidates = makeCandidates(cube);
  let best: number[] | null = null;
  const budget = { phase1: 5400000, phase2: 18000000 };
  const weights = [1, 5, 1, 5, 1, 5];
  for (const [index, candidate] of candidates.entries()) {
    const bound = best === null ? 22 : best.length - 1;
    if (bound < 0) break;
    const shares = weights.slice(index).reduce((sum, weight) => sum + weight, 0) / weights[index];
    const found = solveBounded(candidate.cube, bound, budget, shares);
    if (found.moves !== null) {
      let mapped = mapBack(found.moves, candidate.faceMap);
      if (candidate.niss) mapped = invertMoves(mapped);
      if (best === null || mapped.length < best.length) best = mapped;
    }
  }
  for (let preMove = 0; preMove < 18; preMove++) {
    const allTrials = makeCandidates(cube.clone().turn(preMove));
    const face = preMove / 3 | 0;
    const trials = allTrials.filter((candidate) => {
      const mappedFace = candidate.faceMap[face];
      return candidate.niss === (preMove % 3 !== 1) && mappedFace !== 0 && mappedFace !== 3;
    });
    const preBudget = { phase1: 10000, phase2: 500000 };
    for (const [index, candidate] of trials.entries()) {
      const bound = best === null ? 21 : best.length;
      if (bound < 0) break;
      const found = solveBounded(candidate.cube, bound, preBudget, trials.length - index);
      if (found.moves === null) continue;
      let mapped = mapBack(found.moves, candidate.faceMap);
      if (candidate.niss) mapped = invertMoves(mapped);
      mapped = reduceMoves([preMove, ...mapped]);
      if (best === null || mapped.length < best.length) best = mapped;
    }
  }
  if (best !== null && verify(cube, facelets, best)) return best;

  for (const candidate of candidates) {
    const rescued = solveBounded(candidate.cube, 22, { phase1: 20000000, phase2: 40000000 });
    if (rescued.moves === null) continue;
    let mapped = mapBack(rescued.moves, candidate.faceMap);
    if (candidate.niss) mapped = invertMoves(mapped);
    if (verify(cube, facelets, mapped)) return mapped;
  }

  const fallback = solveBounded(cube, 22, { phase1: 4000000, phase2: 8000000 });
  if (fallback.moves !== null && verify(cube, facelets, fallback.moves)) return fallback.moves;
  return [];
}

const solvedFacelets = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
for (let face = 0; face < 6; face++) {
  const cube = new Cube().turn(face * 3);
  if (toFacelets(cube) !== applyFacelets(solvedFacelets, [face * 3])) throw new Error(`facelet move mismatch ${FACES[face]}`);
}
const testScramble = [0, 4, 8, 9, 13, 16, 3, 15];
for (const rotation of [ROTATE_FB, ROTATE_LR]) {
  const map = rotationFaceMap(rotation);
  for (let move = 0; move < 18; move++) {
    const mappedMove = map[move / 3 | 0] * 3 + move % 3;
    const lhs = rotatedFacelets(applyFacelets(solvedFacelets, [move]), rotation);
    const rhs = applyFacelets(solvedFacelets, [mappedMove]);
    if (lhs !== rhs) throw new Error(`rotation facelet mapping mismatch ${move} -> ${mappedMove} ${lhs} ${rhs}`);
  }
  const original = new Cube().apply(testScramble);
  const rotated = rotateCube(original, rotation);
  const faceMap = map;
  const mapped = invertMoves(testScramble).map((move) => faceMap[move / 3 | 0] * 3 + move % 3);
  if (!rotated.clone().apply(mapped).isSolved()) {
    const inverseMap = new Array(6);
    for (let face = 0; face < 6; face++) inverseMap[faceMap[face]] = face;
    const inverseMapped = invertMoves(testScramble).map((move) => inverseMap[move / 3 | 0] * 3 + move % 3);
    throw new Error(`cube rotation conjugation mismatch ${faceMap} mapped=${rotated.clone().apply(mapped).isSolved()} inv=${rotated.clone().apply(inverseMapped).isSolved()}`);
  }
}

const inputDirectory = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (const id of readdirSync(inputDirectory).sort()) {
  const facelets = readFileSync(join(inputDirectory, id, 'cube.txt'), 'utf8').trim();
  const cube = fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solveCube(cube, facelets);
  if (!verify(cube, facelets, moves)) throw new Error(`${id} could not be verified`);
  const text = moves.map((move) => FACES[move / 3 | 0] + ['', '2', "'"][move % 3]).join(' ') + '\n';
  mkdirSync(join(outputDirectory, id), { recursive: true });
  writeFileSync(join(outputDirectory, id, 'solution.txt'), text);
}
