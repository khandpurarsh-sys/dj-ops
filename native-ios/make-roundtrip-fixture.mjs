// CI-only fixture builder for the iOS preview job. Loads the committed DUMMY
// identity vault (wrapped with the dummy passphrase 'dummy-pass-1234') and the
// synthetic encrypted fixtures, and writes the driver seeds. All data is
// synthetic; no real keys or business data. Writes:
//   /tmp/dj-seed.json           legacy decrypt-only roundtrip seed
//   /tmp/dj-seed-{match,mismatch,solo}.json   v6 render seeds (ops + expenses)
// Each seed also carries .staticFeed: a generation-931 static-v2 archive and
// latest wrapper built from the same dummy fixtures so the preview driver's
// fetch stub can serve a feed the app validates, decrypts and paints.
// previousV1 pins the frozen live v1 head (gen 930, sid golive-v1f, frozen
// since 1 Dec) for the v1->v2 flip binding; if that file is ever republished
// the preview fails with 'v2 flip binding' and the hash below must be updated.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir = 'native-ios/test-fixtures/';
const vault = JSON.parse(readFileSync(dir + 'vault.json', 'utf8'));
const payloadSlim = JSON.parse(readFileSync(dir + 'payload_slim.json', 'utf8'));
const payloadFull = JSON.parse(readFileSync(dir + 'payload_full.json', 'utf8'));
const expA = JSON.parse(readFileSync(dir + 'expense_a.json', 'utf8'));
const expBMatch = JSON.parse(readFileSync(dir + 'expense_b_match.json', 'utf8'));
const expBMismatch = JSON.parse(readFileSync(dir + 'expense_b_mismatch.json', 'utf8'));


// Retail fallback proof (ops87-retailfix): decrypt the fixture payloads, mutate
// them into the gen1050 shape - top-level retail stays a STALE final from
// 2026-12-02, today's verified-partial sits at today.retail and
// snapshot.retailTodayObservation - then re-encrypt to the fixture kid. The
// app under test must whole-block pick the fresh retail (pickRetail) and paint
// Rs 82,430 / 13 bills / 22 units. Synthetic data only.
import {webcrypto as wc} from 'node:crypto';
const subtle = wc.subtle;
const enc8 = new TextEncoder(), dec8 = new TextDecoder();
const b64u = (u) => Buffer.from(u).toString('base64');
const ub64 = (s) => Uint8Array.from(Buffer.from(s, 'base64'));
async function pbkdf(pass, salt) {
  const k = await subtle.importKey('raw', enc8.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey({name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256'}, k, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
}
async function unlockJwk(v, pass) {
  const pt = await subtle.decrypt({name: 'AES-GCM', iv: ub64(v.iv)}, await pbkdf(pass, ub64(v.salt)), ub64(v.ct));
  return JSON.parse(dec8.decode(pt));
}
async function kidOf(pub) {
  const d = await subtle.digest('SHA-256', enc8.encode(pub.x + pub.y));
  return b64u(d).slice(0, 8).replace(/[+\/=]/g, 'x');
}
async function hkdfWrapKey(bits, usage) {
  const hk = await subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return subtle.deriveKey({name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc8.encode('djops-v1')}, hk, {name: 'AES-GCM', length: 256}, false, [usage]);
}
async function inflateBytes(bytes) {
  const r = new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
  return new Uint8Array(await r.arrayBuffer());
}
async function decryptEnv(env, privJwk, myKid) {
  const m = env.msgs.find((x) => x.kid === myKid);
  if (!m) throw new Error('fixture payload not encrypted for the fixture kid');
  const priv = await subtle.importKey('jwk', privJwk, {name: 'ECDH', namedCurve: 'P-256'}, false, ['deriveBits']);
  const epk = await subtle.importKey('jwk', {kty: 'EC', crv: 'P-256', x: m.epk.x, y: m.epk.y}, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  const bits = await subtle.deriveBits({name: 'ECDH', public: epk}, priv, 256);
  const key = await hkdfWrapKey(bits, 'decrypt');
  const raw = await subtle.decrypt({name: 'AES-GCM', iv: ub64(m.iv)}, key, ub64(m.wk));
  const dkey = await subtle.importKey('raw', new Uint8Array(raw), 'AES-GCM', false, ['decrypt']);
  const bytes = new Uint8Array(await subtle.decrypt({name: 'AES-GCM', iv: ub64(env.iv)}, dkey, ub64(env.ct)));
  return JSON.parse(env.z ? dec8.decode(await inflateBytes(bytes)) : dec8.decode(bytes));
}
async function deflateBytes(bytes) {
  const r = new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip')));
  return new Uint8Array(await r.arrayBuffer());
}
async function encryptEnv(plain, pub, keep) {
  const dk = wc.getRandomValues(new Uint8Array(32)), div = wc.getRandomValues(new Uint8Array(12));
  const dkey = await subtle.importKey('raw', dk, 'AES-GCM', false, ['encrypt']);
  const ct = await subtle.encrypt({name: 'AES-GCM', iv: div}, dkey, await deflateBytes(enc8.encode(JSON.stringify(plain))));
  const eph = await subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']);
  const rpk = await subtle.importKey('jwk', {kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y}, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  const bits = await subtle.deriveBits({name: 'ECDH', public: rpk}, eph.privateKey, 256);
  const key = await hkdfWrapKey(bits, 'encrypt');
  const iv = wc.getRandomValues(new Uint8Array(12));
  const wk = await subtle.encrypt({name: 'AES-GCM', iv}, key, dk);
  const e = await subtle.exportKey('jwk', eph.publicKey);
  const out = {v: 2, z: 1, iv: b64u(div), ct: b64u(new Uint8Array(ct)), msgs: [{kid: await kidOf(pub), epk: {x: e.x, y: e.y}, iv: b64u(iv), wk: b64u(new Uint8Array(wk))}]};
  if (keep.sid != null) out.sid = keep.sid;
  if (keep.slim != null) out.slim = keep.slim;
  if (keep.fixture != null) out.fixture = keep.fixture;
  return out;
}
const DUMMY_PASS = 'dummy-pass-1234';
const privJwk = await unlockJwk(vault, DUMMY_PASS);
const myKid = await kidOf(vault.pub);
const istDay = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const istReadAt = () => new Date(Date.now() + 19800000).toISOString().slice(0, 19) + '+05:30';
const freshRetail = {
  day: istDay(), readAt: istReadAt(), status: 'verified-partial', verifiedToday: true,
  partial: true, dayComplete: false,
  revenue: 82430, bills: 13, units: 22,
  stores: [
    {name: 'PTG Tagore Garden', sales: 45150, bills: 5, units: 12, billList: [
      {no: 'PTG-101', amt: 12050, units: 3}, {no: 'PTG-102', amt: 9850, units: 2},
      {no: 'PTG-103', amt: 11250, units: 3}, {no: 'PTG-104', amt: 6500, units: 2},
      {no: 'PTG-105', amt: 5500, units: 2}]},
    {name: 'DRJ Jaipur', sales: 37280, bills: 8, units: 10, billList: [
      {no: 'JPR-201', amt: 5200, units: 1}, {no: 'JPR-202', amt: 4800, units: 1},
      {no: 'JPR-203', amt: 6100, units: 2}, {no: 'JPR-204', amt: 3980, units: 1},
      {no: 'JPR-205', amt: 5200, units: 1}, {no: 'JPR-206', amt: 4400, units: 2},
      {no: 'JPR-207', amt: 3800, units: 1}, {no: 'JPR-208', amt: 3800, units: 1}]},
  ],
};
function mutateRetail(plain) {
  const p = JSON.parse(JSON.stringify(plain));
  const r = p.retail && typeof p.retail === 'object' ? p.retail : {};
  p.retail = {...r, day: '2026-12-02', readAt: '2026-12-02T01:09:00+05:30', status: 'verified', verifiedToday: true, partial: false, dayComplete: true};
  p.today = {...(p.today && typeof p.today === 'object' ? p.today : {}), retail: freshRetail};
  p.snapshot = {...(p.snapshot && typeof p.snapshot === 'object' ? p.snapshot : {}), retailTodayObservation: freshRetail};
  return p;
}
const slimEnvR = await encryptEnv(mutateRetail(await decryptEnv(payloadSlim, privJwk, myKid)), vault.pub, {sid: payloadSlim.sid, slim: 1, fixture: payloadSlim.fixture});
const fullEnvR = await encryptEnv(mutateRetail(await decryptEnv(payloadFull, privJwk, myKid)), vault.pub, {sid: payloadFull.sid, fixture: payloadFull.fixture});

const V1_GEN = 930;
const V1_SHA256 = '659f94d519455147a005a323c14f53366774bfab7dea0c62455d907f82096d99';
const GEN = 931;
const sha256hex = (s) => createHash('sha256').update(s, 'utf8').digest('hex');

const REQUIRED_KIDS = ['8GOA2Gtn','BdzJ1fS2','DtFLt6s3','NczC6Ww8','R8McjQ4b','ZVx5xiim','eKlKbhWk','emuDKqXq','gejFeX4x','jkSP8g0I','oYAlwWHx','qASYbNhs','uzTFaoki','x8pxzyEM','xZw9PRCY','yKOhpUFs','zsExOo1d'];

// Roster filler: the loader requires every policy kid present in each main
// envelope; only the dummy fixture kid's message is ever decrypted here.
function paddedMsgs(env) {
  const real = env.msgs[0];
  const out = [real];
  for (const k of REQUIRED_KIDS) {
    if (k === real.kid) continue;
    out.push({kid: k, epk: {x: real.epk.x, y: real.epk.y}, iv: real.iv, wk: real.wk});
  }
  return out;
}

const now = new Date().toISOString();
const SID = payloadFull.sid;
const slimEnv = {...slimEnvR, slim: 1, msgs: paddedMsgs(slimEnvR)};
const fullEnv = {...fullEnvR, msgs: paddedMsgs(fullEnvR)};
delete fullEnv.slim;

function mainRow(env) {
  const body = JSON.stringify(env);
  return {body, sha256: sha256hex(body), byteLength: Buffer.byteLength(body, 'utf8'), publishedAt: now, source: {kind: 'static', generation: GEN}};
}
function auxRow(env, commentId) {
  const body = JSON.stringify(env);
  return {body, sha256: sha256hex(body), byteLength: Buffer.byteLength(body, 'utf8'), publishedAt: now, source: {kind: 'github-comment', commentId, owner: 'khandpurarsh-sys'}};
}

const archive = {
  version: 2,
  repo: 'khandpurarsh-sys/dj-ops',
  generation: GEN,
  previous: {generation: GEN - 1, sha256: sha256hex('djops-fixture-ancestry-placeholder')},
  previousV1: {generation: V1_GEN, sha256: V1_SHA256},
  sid: SID,
  publishedAt: now,
  policyVersion: 'dressjet-static-v2-proposed-1',
  mode: 'static-primary',
  rows: {
    '1': mainRow(slimEnv),
    '2': auxRow(expA, 900002),
    '3': mainRow(fullEnv),
    '87': auxRow(expA, 900087),
    '88': auxRow(expBMatch, 900088),
  },
};
const archiveRaw = JSON.stringify(archive);
const latest = {
  kind: 'latest',
  version: 1,
  generation: GEN,
  sid: SID,
  rows: {'1': {body: archive.rows['1'].body}},
  archive: {generation: GEN, fullSha256: sha256hex(archiveRaw), feedSha256: sha256hex(archiveRaw)},
};
const staticFeed = {archiveRaw, latestRaw: JSON.stringify(latest)};

writeFileSync('/tmp/dj-seed.json', JSON.stringify({vault, payloadSlim, payloadFull, staticFeed}));
for (const [mode, expB] of [['match', expBMatch], ['mismatch', expBMismatch], ['solo', null]]) {
  writeFileSync('/tmp/dj-seed-' + mode + '.json', JSON.stringify({vault, payloadSlim, payloadFull, expA, expB, mode, staticFeed}));
}
console.log('fixture ok: legacy seed + 3 render seeds + static feed (gen ' + GEN + ') written');
