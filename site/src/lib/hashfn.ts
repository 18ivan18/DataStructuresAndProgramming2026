/* Hash functions on text, for the playground of week 11: two well-known ones (FNV-1a, a fast
   function for hash tables, and SHA-256, a cryptographic one) and the one the course's tables use:
   std::hash<std::string> followed by the bit mixing and the mask of `hash` in
   SeparateChainingHashST.cpp and LinearProbingHashST.cpp. Text is hashed as its UTF-8 bytes, which
   is what a std::string holds when the source file is UTF-8. src/lib/week11.test.ts checks them
   against published values, node:crypto and the C++ code. */

import { mix } from './hash';

export const utf8 = (text: string): Uint8Array => new TextEncoder().encode(text);

const M64 = (1n << 64n) - 1n;

/** FNV-1a, 32 bits: for every byte, xor it in and multiply by the FNV prime. */
export function fnv1a(bytes: Uint8Array): number {
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/* ---------- SHA-256 (FIPS 180-4) ---------- */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be,
  0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa,
  0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85,
  0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
  0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f,
  0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const rotr = (x: number, n: number): number => (x >>> n) | (x << (32 - n));

/** SHA-256 of the bytes, as 32 bytes. */
export function sha256(bytes: Uint8Array): Uint8Array {
  const bitLen = bytes.length * 8;
  const total = Math.ceil((bytes.length + 9) / 64) * 64;
  const msg = new Uint8Array(total);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(total - 8, Math.floor(bitLen / 2 ** 32));
  view.setUint32(total - 4, bitLen >>> 0);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let t = 0; t < 16; t++) w[t] = view.getUint32(off + 4 * t);
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a;
    h[1] += b;
    h[2] += c;
    h[3] += d;
    h[4] += e;
    h[5] += f;
    h[6] += g;
    h[7] += hh;
  }
  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) ov.setUint32(4 * i, h[i]);
  return out;
}

/* ---------- std::hash<std::string> of libstdc++ (g++), 64-bit size_t ---------- */

const MUL = 0xc6a4a7935bd1e995n;
const shiftMix = (v: bigint): bigint => v ^ (v >> 47n);

/** std::_Hash_bytes from libstdc++'s hash_bytes.cc, with the seed std::hash<std::string> passes. */
export function stdHash(bytes: Uint8Array, seed = 0xc70f6907n): bigint {
  const len = BigInt(bytes.length);
  const aligned = bytes.length & ~7;
  let hash = (seed ^ (len * MUL)) & M64;
  for (let p = 0; p < aligned; p += 8) {
    let word = 0n;
    for (let i = 7; i >= 0; i--) word = (word << 8n) | BigInt(bytes[p + i]);
    const data = (shiftMix((word * MUL) & M64) * MUL) & M64;
    hash ^= data;
    hash = (hash * MUL) & M64;
  }
  if (bytes.length & 7) {
    let data = 0n;
    for (let i = bytes.length - 1; i >= aligned; i--) data = (data << 8n) | BigInt(bytes[i]);
    hash ^= data;
    hash = (hash * MUL) & M64;
  }
  hash = (shiftMix(hash) * MUL) & M64;
  return shiftMix(hash);
}

/** The course's `hash(key)`: `int h = std::hash<Key>{}(key)` keeps the low 32 bits as a signed int,
    then the bits are mixed and masked. */
export function courseHash(full: bigint, m: number): { h: number; mixed: number; index: number } {
  const h = Number(BigInt.asIntN(32, full));
  const mixed = mix(h);
  return { h, mixed, index: mixed & (m - 1) };
}

/* ---------- showing a hash ---------- */

export const hex = (bytes: Uint8Array): string => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export const bytesOf = (value: bigint, size: number): Uint8Array => {
  const out = new Uint8Array(size);
  for (let i = size - 1; i >= 0; i--, value >>= 8n) out[i] = Number(value & 0xffn);
  return out;
};

/** Number of bits that differ between two hashes of the same size. */
export function bitsDiff(a: Uint8Array, b: Uint8Array): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) for (let x = a[i] ^ b[i]; x; x &= x - 1) n++;
  return n;
}

export type HashFnId = 'fnv' | 'sha' | 'std' | 'int';

export interface HashRow {
  id: HashFnId;
  /** The hash as bytes, most significant first. */
  bytes: Uint8Array;
  /** The hash as a number, when it fits in one. */
  value: bigint;
}

/** Every function applied to one text. `int` is std::hash<int>, present only when the text is an int. */
export function hashAll(text: string): HashRow[] {
  const b = utf8(text);
  const f = BigInt(fnv1a(b));
  const s = stdHash(b);
  const sh = sha256(b);
  const rows: HashRow[] = [
    { id: 'std', bytes: bytesOf(s, 8), value: s },
    { id: 'fnv', bytes: bytesOf(f, 4), value: f },
    { id: 'sha', bytes: sh, value: BigInt(`0x${hex(sh)}`) },
  ];
  const t = text.trim();
  if (/^-?\d{1,10}$/.test(t) && Number(t) >= -(2 ** 31) && Number(t) < 2 ** 31) {
    // std::hash<int> is the value itself, widened to size_t.
    const v = BigInt.asUintN(64, BigInt(Number(t)));
    rows.push({ id: 'int', bytes: bytesOf(v, 8), value: v });
  }
  return rows;
}
