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
const slimEnv = {...payloadSlim, slim: 1, msgs: paddedMsgs(payloadSlim)};
const fullEnv = {...payloadFull, msgs: paddedMsgs(payloadFull)};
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
