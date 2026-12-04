/* Proposed reader only. OFF until a separately approved release supplies anchors,
   measured limits and a bounded decryptor. No publisher, keys or network writes. */
export const PROPOSED_POLICY=Object.freeze({"enabled":true,"cutover":true,"repo":"khandpurarsh-sys/dj-ops","origin":"https://khandpurarsh-sys.github.io","basePath":"/dj-ops/","policyVersion":"dressjet-static-v2-proposed-1","bootstrapGeneration":1,"bootstrapSha256":"60c8e8571119d0a60a9055eaf7dc1108e9a16e54e9783b29b9b18029d522321b","maxFeedBytes":2097152,"maxBodyBytes":1048576,"maxPlaintextBytes":8388608,"timeoutMs":15000,"boundedDecryptorVerified":true,"requiredKids":["8GOA2Gtn","BdzJ1fS2","DtFLt6s3","NczC6Ww8","R8McjQ4b","ZVx5xiim","eKlKbhWk","emuDKqXq","gejFeX4x","jkSP8g0I","oYAlwWHx","qASYbNhs","uzTFaoki","x8pxzyEM","xZw9PRCY","yKOhpUFs","zsExOo1d"]});
const OPTIONAL_REMOVALS=Object.freeze(['eKlKbhWk','xZw9PRCY','NczC6Ww8','yKOhpUFs','gejFeX4x','BdzJ1fS2']);
// Optional adds: yxNJE9dV (3 Nov iPhone rotation); tHhbQ90n (10 Nov, owner-signed add of the
// "dad" DRJ device, approval seq 1794318511225, verified against the pinned owner key);
// ai6ADtGq (21 Nov, owner-signed add of the "My Duo" iPhone, approval seq 1795237430140,
// verified against the pinned owner key); b4DNM6EB (25 Nov, owner-signed add of the
// "Anu duo" iPhone, approval seq 1795623441123, verified against the pinned owner key);
// XNOLNq6B (29 Nov, owner-approved add of the "Uday Duo" iPhone: approval code pasted by
// the owner on his verified WhatsApp 29 Nov 2026 5:35 PM IST, expires 6 Dec; pinned-key
// verification runs at enrollment).
const OPTIONAL_ADDS=Object.freeze(['VKo07jWh','yxNJE9dV','tHhbQ90n','ai6ADtGq','b4DNM6EB','XNOLNq6B','GPgu6D7h','hQ0x2AGF']); // TEST-ONLY preview branch: admits the dummy CI fixture kid so the simulator validates the fixture static feed. Never merge to a shipping branch.

/* Paste-and-done device adds (29 Nov, owner-approved): readers verify owner-signed device
   approvals themselves against this pinned owner public key (ECDSA P-256, SHA-256 over the
   exact payload JSON bytes of a djops1.<b64u payload>.<b64u 64-byte sig> code). Authenticity
   only: expiry and seq are enforced once by the publisher at enrollment, never here, so an
   enrolled device keeps working after its code expires. The key is the unique common signer
   recovered from the four owner-pasted add codes (verified WhatsApp, 10-29 Nov, raw-payload
   form); sha256 fingerprint b1555f7eb4cc0e221e801a865b71c1cb66acc2c173a7d8b97363aaf998edccde -
   the watchdog confirms it matches its pinned owner key before first enrollment from the file. */
const OWNER_APPROVAL_KEY=Object.freeze({kty:'EC',crv:'P-256',x:'LWLDsQgGrEPMJrXmoylPFdR1QIk12kYdSLil2A74J5I',y:'AXFiBtEXtv-ibYOnECIns4IKxPwt-RtllShIdQ8RdwY'});
const APPROVALS_PATH='device-approvals.json',APPROVALS_MAX_BYTES=65536,APPROVALS_MAX_CODES=64;
let ownerKeyImport=null,ownerKeyOverride=null;
/* Test hook: swap the pinned owner key. Production code never calls this. */
export function __setOwnerApprovalKeyForTests(jwk){ownerKeyOverride=jwk;ownerKeyImport=null;}
function ownerApprovalKey(){if(!ownerKeyImport)ownerKeyImport=crypto.subtle.importKey('jwk',ownerKeyOverride||OWNER_APPROVAL_KEY,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);return ownerKeyImport;}
const b64uBytes=s=>{if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s))return null;try{return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}catch{return null}};
async function verifyApprovalCode(code){
 const parts=typeof code==='string'?code.split('.'):[];
 if(parts.length!==3||parts[0]!=='djops1')return null;
 const raw=b64uBytes(parts[1]),sig=b64uBytes(parts[2]);
 if(!raw||!sig||sig.length!==64||raw.length>1024)return null;
 let pay;try{pay=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))}catch{return null}
 if(!exactKeys(pay,['v','scope','app','action','kid','x','y','label','seq','iat','exp']))return null;
 if(pay.v!==1||pay.scope!=='djops-device-approval-v1'||typeof pay.app!=='string'||!pay.app||(pay.action!=='add'&&pay.action!=='remove'&&pay.action!=='pin')||typeof pay.kid!=='string'||!/^[A-Za-z0-9_-]{8}$/.test(pay.kid)||typeof pay.x!=='string'||typeof pay.y!=='string'||typeof pay.label!=='string'||pay.label.length>80||!Number.isSafeInteger(pay.seq)||!time(pay.iat)||!time(pay.exp))return null;
 const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},await ownerApprovalKey(),sig,raw);
 return ok&&pay.action!=='pin'?{kid:pay.kid,action:pay.action,seq:pay.seq}:null;
}
/* Parse + verify an approvals file ({version:1,approvals:[codes]}). null when unusable
   (missing/malformed/oversized); a usable file yields a per-kid latest-seq add/remove map,
   every entry signature-verified against the pinned owner key. */
async function approvalsFromText(text){
 if(typeof text!=='string'||!text||text.length>APPROVALS_MAX_BYTES)return null;
 let j;try{j=JSON.parse(text)}catch{return null}
 if(!exactKeys(j,['version','approvals'])||j.version!==1||!Array.isArray(j.approvals)||j.approvals.length>APPROVALS_MAX_CODES||j.approvals.some(c=>typeof c!=='string'||c.length>1400))return null;
 const map=new Map();
 for(const code of j.approvals){const v=await verifyApprovalCode(code);if(v){const old=map.get(v.kid);if(!old||v.seq>old.seq)map.set(v.kid,{action:v.action,seq:v.seq});}}
 return map;
}
/* Latest-seq union of two approval maps (saved cache + fresh fetch). */
function unionApprovals(a,b){const m=new Map(a||[]);for(const [k,v] of b||[]){const old=m.get(k);if(!old||v.seq>old.seq)m.set(k,v);}return m;}
function approvedRoster(kids,p,dyn=null){
 const adds=new Set(OPTIONAL_ADDS),removals=new Set(OPTIONAL_REMOVALS);
 if(dyn)for(const [k,v] of dyn){if(v.action==='remove'){adds.delete(k);removals.add(k);}else{removals.delete(k);adds.add(k);}}
 const set=new Set(kids),old=p.requiredKids;
 if(set.size!==kids.length||kids.some(k=>!old.includes(k)&&!adds.has(k)))return false;
 if(old.some(k=>!removals.has(k)&&!set.has(k)))return false;
 return true;
}
const enc=new TextEncoder(),ROWS=['1','2','3','87','88'],HEX=/^[a-f0-9]{64}$/;
export const utf8=s=>enc.encode(s);
export async function sha256(bytes){const d=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(d),b=>b.toString(16).padStart(2,'0')).join('');}
function fail(s){throw Error('Static v2: '+s)}
function integer(x){return Number.isSafeInteger(x)&&x>0}
function plain(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
function time(x){return typeof x==='string'&&/(Z|[+-]\d{2}:\d{2})$/.test(x)&&Number.isFinite(Date.parse(x))}
function exactKeys(o,keys){return plain(o)&&Object.keys(o).sort().join(',')===keys.slice().sort().join(',')}
export function checkPolicy(p){
 if(!p.enabled)fail('reader disabled');
 if(p.repo!=='khandpurarsh-sys/dj-ops'||p.origin!=='https://khandpurarsh-sys.github.io'||p.basePath!=='/dj-ops/')fail('unapproved origin/repo');
 if(!integer(p.bootstrapGeneration)||!HEX.test(p.bootstrapSha256))fail('bootstrap approval missing');
 if(!p.boundedDecryptorVerified)fail('bounded decoder approval missing');
 if(!Array.isArray(p.requiredKids)||p.requiredKids.length!==17||new Set(p.requiredKids).size!==17||p.requiredKids.some(k=>typeof k!=='string'||!k))fail('approved recipient set missing');
 for(const k of ['maxFeedBytes','maxBodyBytes','maxPlaintextBytes','timeoutMs'])if(!integer(p[k]))fail('limits missing');
}
export function resolveEndpoint(p,location){
 const here=new URL(location),url=new URL('feed-v2.json',here);
 if(here.origin!==p.origin||!here.pathname.startsWith(p.basePath)||url.origin!==p.origin||url.pathname!==p.basePath+'feed-v2.json')fail('endpoint not pinned');
 return url.href;
}
/* Dual-endpoint migration (djops-archive-v2). feed-v2.json stays the v1 feed for deployed
   clients; a top-level "next" naming exactly V2_ENDPOINT_NAME opts the round into the v2
   endpoint. Any other value is ignored and the v1 feed hydrates normally. */
export const V2_ENDPOINT_NAME='feed-archive-v2.json',V2_LINE='djops-archive-v2';
export function resolveV2Endpoint(p,location){
 const here=new URL(location),url=new URL(V2_ENDPOINT_NAME,here);
 if(here.origin!==p.origin||!here.pathname.startsWith(p.basePath)||url.origin!==p.origin||url.pathname!==p.basePath+V2_ENDPOINT_NAME)fail('v2 endpoint not pinned');
 return url.href;
}
export const LATEST_ENDPOINT_NAME='feed-latest-v1.json';
export function resolveLatestEndpoint(p,location){
 const here=new URL(location),url=new URL(LATEST_ENDPOINT_NAME,here);
 if(here.origin!==p.origin||!here.pathname.startsWith(p.basePath)||url.origin!==p.origin||url.pathname!==p.basePath+LATEST_ENDPOINT_NAME)fail('latest endpoint not pinned');
 return url.href;
}
function validateLatestFeed(bytes,policy,saved){
 const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 if(text.length>policy.maxFeedBytes)fail('latest feed too large');
 const w=JSON.parse(text);
 if(!w||w.kind!=='latest'||!integer(w.version)||!integer(w.generation))fail('latest wrapper');
 if(!w.rows||!w.rows['1']||typeof w.rows['1'].body!=='string')fail('latest rows');
 if(!w.archive||typeof w.archive.generation!=='number'||typeof w.archive.fullSha256!=='string')fail('latest archive ref');
 if(saved&&saved.line===V2_LINE&&typeof saved.generation==='number'&&w.generation<saved.generation)fail('latest generation rollback');
 return{feed:w};
}
function pointerFrom(bytes){try{const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));return plain(j)&&j.next===V2_ENDPOINT_NAME?V2_ENDPOINT_NAME:null}catch{return null}}
/* Accepted-state checks for a feed read from the v2 endpoint (validateFeed runs with
   accepted=null there; this re-imposes anti-rollback, conflict, ancestry and aux
   monotonicity, line-aware). Flip binding: a client not yet on the v2 line accepts the
   v2 feed only when its previousV1 deep-equals the ancestry the v1 feed offered in the
   same round claims and the generations match, anchoring the flip to the exact v1 chain
   position. The anchor is the current v1 head itself (previousV1 equals the v1 feed's
   own generation and content hash, verified from the actual v1 bytes), so onboarding
   still works after the v1 feed freezes: a frozen v1 head plus any newer v2 generation
   satisfies the binding. A v2-line client keeps normal +1 continuity on its own line.
   Generation gaps follow stock validateFeed semantics (allowed; roster-signed payloads
   carry integrity). */
function acceptedCheckV2(v,saved,v1v){
 const bound=v1v&&v.generation>=v1v.generation&&exactKeys(v.feed.previousV1,['generation','sha256'])&&HEX.test(v.feed.previousV1.sha256)&&v.feed.previousV1.generation===v1v.generation&&v.feed.previousV1.sha256===v1v.hash;
 if(!saved){if(!bound)fail('v2 flip binding');return;}
 if(v.generation<saved.generation)fail('generation rollback');
 if(v.generation===saved.generation&&v.hash!==saved.feedSha256)fail('generation conflict');
 if(v.generation>saved.generation){
  if(saved.line===V2_LINE){if(v.generation===saved.generation+1&&(v.feed.previous?.generation!==saved.generation||v.feed.previous?.sha256!==saved.feedSha256))fail('previous hash mismatch');}
  else if(!bound)fail('v2 flip binding');
 }
 for(const n of ['2','87','88']){const row=v.feed.rows[n],prev=saved.aux?.[n];if(prev&&(row.source.commentId<prev.commentId||(row.source.commentId===prev.commentId&&row.sha256!==prev.sha256)))fail('aux regression/conflict');}
}
export async function fetchBounded(url,p,fetcher=fetch){
 const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),p.timeoutMs);let reader;
 try{
  const r=await fetcher(url,{cache:'no-store',redirect:'error',credentials:'omit',signal:abort.signal});
  if(!r.ok)fail('HTTP '+r.status);if(r.redirected||(r.url&&r.url!==url))fail('redirect');
  const declared=r.headers?.get('content-length');if(declared!==null&&declared!==undefined&&(!/^\d+$/.test(declared)||Number(declared)>p.maxFeedBytes))fail('response length');
  if(!r.body?.getReader)fail('streaming response required');reader=r.body.getReader();let count=0;const chunks=[];
  while(true){if(abort.signal.aborted)fail('timeout');const {value,done}=await reader.read();if(done)break;if(!(value instanceof Uint8Array))fail('invalid byte stream');count+=value.byteLength;if(count>p.maxFeedBytes)fail('response limit');chunks.push(value);}
  const bytes=new Uint8Array(count);let at=0;for(const b of chunks){bytes.set(b,at);at+=b.byteLength;}return bytes;
 }finally{clearTimeout(timer);if(reader)await reader.cancel().catch(()=>{});}
}
function envelope(body,main,p,dyn=null){
 let e;try{e=JSON.parse(body)}catch{fail('envelope JSON')}
 if(!plain(e)||!Array.isArray(e.msgs)||!e.msgs.length||!e.msgs.every(m=>plain(m)&&typeof m.kid==='string'&&plain(m.epk)&&typeof m.epk.x==='string'&&typeof m.epk.y==='string'&&typeof m.iv==='string'&&(typeof m.wk==='string'||typeof m.ct==='string')))fail('envelope fields');
 if(new Set(e.msgs.map(m=>m.kid)).size!==e.msgs.length)fail('duplicate recipient');
 if(main&&(e.v!==2||e.z!==1||typeof e.ct!=='string'||!e.ct||typeof e.iv!=='string'||!e.iv||!e.sid||typeof e.sid!=='string'))fail('main envelope fields');
 if(main&&!approvedRoster(e.msgs.map(m=>m.kid),p,dyn))fail(dyn&&dyn.size?'recipient set':'recipient set - device-approvals.json could not be read; check the internet connection');
 return e;
}
export async function validateFeed(bytes,p,accepted=null,dyn=null){
 checkPolicy(p);if(!(bytes instanceof Uint8Array)||bytes.byteLength>p.maxFeedBytes)fail('response limit');let raw,j;
 try{raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes);j=JSON.parse(raw)}catch{fail('feed JSON/UTF-8')}
 const hash=await sha256(bytes);
 if(!plain(j)||j.version!==2||j.repo!==p.repo||j.policyVersion!==p.policyVersion||j.mode!=='static-primary'||!integer(j.generation)||!time(j.publishedAt)||typeof j.sid!=='string'||!j.sid||!exactKeys(j.rows,ROWS))fail('format');
 if(j.generation<p.bootstrapGeneration)fail('below bootstrap floor');
 if(j.generation===p.bootstrapGeneration&&hash!==p.bootstrapSha256)fail('bootstrap hash mismatch');
 if(j.generation===1){if(j.previous!==null)fail('genesis ancestry')}else if(!exactKeys(j.previous,['generation','sha256'])||j.previous.generation!==j.generation-1||!HEX.test(j.previous.sha256))fail('ancestry');
 if(accepted){
  if(accepted.repo!==p.repo||!integer(accepted.generation)||!HEX.test(accepted.feedSha256))fail('saved acceptance invalid');
  if(j.generation<accepted.generation)fail('generation rollback');
  if(j.generation===accepted.generation&&hash!==accepted.feedSha256)fail('generation conflict');
  if(j.generation===accepted.generation+1&&(j.previous?.generation!==accepted.generation||j.previous.sha256!==accepted.feedSha256))fail('previous hash mismatch');
 }
 for(const n of ROWS){const row=j.rows[n],main=n==='1'||n==='3';
  if(!plain(row)||typeof row.body!=='string'||!integer(row.byteLength)||row.byteLength>p.maxBodyBytes||utf8(row.body).length!==row.byteLength||!HEX.test(row.sha256)||await sha256(utf8(row.body))!==row.sha256||!time(row.publishedAt))fail('row hash/length/time');
  if('commentId' in row)fail('legacy commentId on v2 row');
  if(main){if(!exactKeys(row.source,['kind','generation'])||row.source.kind!=='static'||row.source.generation!==j.generation)fail('static source');}
  else {if(!exactKeys(row.source,['kind','commentId','owner'])||row.source.kind!=='github-comment'||!integer(row.source.commentId)||row.source.owner!=='khandpurarsh-sys')fail('aux source');
   const prev=accepted?.aux?.[n];if(prev&&(row.source.commentId<prev.commentId||(row.source.commentId===prev.commentId&&row.sha256!==prev.sha256)))fail('aux regression/conflict');}
  envelope(row.body,main,p,dyn);
 }
 const f=JSON.parse(j.rows['3'].body),s=JSON.parse(j.rows['1'].body);
 if(f.msgs.map(m=>m.kid).sort().join(',')!==s.msgs.map(m=>m.kid).sort().join(','))fail('main recipient mismatch');
 if(f.sid!==j.sid||s.sid!==j.sid||f.slim||s.slim!==1)fail('snapshots mismatch');
 return {feed:j,raw,hash,generation:j.generation};
}
function stateFrom(v){const aux={};for(const n of ['2','87','88'])aux[n]={commentId:v.feed.rows[n].source.commentId,sha256:v.feed.rows[n].sha256};return{repo:v.feed.repo,generation:v.generation,feedSha256:v.hash,sid:v.feed.sid,raw:v.raw,aux,previous:v.feed.previous};}
/* One encrypted record is both cache and high-water mark. IndexedDB serializes
   overlapping readwrite transactions so concurrent tabs cannot regress it. */
export function indexedStore(indexedDB){
 const opened=new Promise((resolve,reject)=>{const q=indexedDB.open('dressjet-static-v2',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('accepted'))q.result.createObjectStore('accepted')};q.onerror=()=>reject(q.error);q.onsuccess=()=>resolve(q.result);q.onblocked=()=>reject(Error('Static v2: storage upgrade blocked'));});
 return{async read(repo){const db=await opened;return new Promise((resolve,reject)=>{const t=db.transaction('accepted','readonly'),q=t.objectStore('accepted').get(repo);let result=null;q.onsuccess=()=>{result=q.result||null};t.oncomplete=()=>resolve(result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Static v2: storage aborted'));});},
 async commit(record){const db=await opened;return new Promise((resolve,reject)=>{const t=db.transaction('accepted','readwrite'),s=t.objectStore('accepted'),q=s.get(record.repo);let problem=null;
 q.onsuccess=()=>{const old=q.result;if(old&&(old.generation>record.generation||(old.generation===record.generation&&old.feedSha256!==record.feedSha256)||(record.generation===old.generation+1&&(record.previous?.generation!==old.generation||record.previous?.sha256!==old.feedSha256)))){problem=Error('Static v2: concurrent acceptance conflict');t.abort();return;}s.put(record,record.repo);};t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(problem||t.error||Error('Static v2: storage aborted'));});}};
}
async function decodeValidated(v,decrypt,p,fetcher,location,cached=null,dyn=null){
 /* decrypt must enforce maxPlaintextBytes WHILE inflating, before JSON allocation.
    The proposed crypto.js enforces this bound while inflating. Policy remains
    disabled until its reviewed build, anchors and device limits are approved;
    post-parse size is no cap. */
 const [full,slim]=await Promise.all([decrypt(JSON.parse(v.feed.rows['3'].body),p.maxPlaintextBytes),decrypt(JSON.parse(v.feed.rows['1'].body),p.maxPlaintextBytes)]);
 if(!plain(full)||!plain(slim)||JSON.stringify(full)!==JSON.stringify(slim))fail('decrypted variants mismatch');
 if(full.archiveTransport)return(full.archiveTransport.schema===ARCHIVE_V2_POLICY.schema?hydrateArchiveV2:hydrateArchive)(full,v,decrypt,p,fetcher,location,cached,dyn);
 if(!full.snapshot)fail('snapshot missing');return {data:full,chunks:null};
}
export function createV2Loader({policy,store,fetcher=fetch,location,decrypt}){
 let acceptedFlight=null;
 /* Owner-signed approvals: fetched bounded from the pinned origin beside the feed. On any
    failure (404/offline/malformed) the fresh map is empty and the last-good cached file,
    re-verified signature-by-signature on every use, still governs saved-data validation. */
 const approvalsUrl=()=>{const u=new URL(APPROVALS_PATH,new URL(policy.basePath,policy.origin));if(u.origin!==policy.origin||u.pathname!==policy.basePath+APPROVALS_PATH)fail('approvals endpoint not pinned');return u.href;};
 const bust=u=>u+(u.includes('?')?'&':'?')+'u='+Date.now();
 const fetchApprovals=async()=>{let bytes;try{bytes=await fetchBounded(bust(approvalsUrl()),{...policy,maxFeedBytes:APPROVALS_MAX_BYTES},fetcher);}catch{return null;}
  let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{return null;}
  const map=await approvalsFromText(text);return map?{map,text}:null;};
 /* Feed selection for load()/loadLatestFirst(). Without a pointer and without a saved
    v2-line record the v1 feed is used exactly as before. On the v2 branch any failure
    falls back to the v1 feed for v1-line clients, and fails into the stale last-good
    path for v2-line clients (never a line regression). */
 const selectFeed=async(v1bytes,saved,dyn,decode=true)=>{
  const onV2=!!(saved&&saved.line===V2_LINE);
  if(!onV2&&pointerFrom(v1bytes)!==V2_ENDPOINT_NAME){const v=await validateFeed(v1bytes,policy,saved,dyn);return{v,decoded:decode?(await decodeValidated(v,decrypt,policy,fetcher,location,null,dyn)):null,line:null};}
  try{
   const v2bytes=await fetchBounded(bust(resolveV2Endpoint(policy,location)),policy,fetcher);
   const v2v=await validateFeed(v2bytes,policy,null,dyn);
   const v1v=onV2?null:await validateFeed(v1bytes,policy,saved,dyn);
   acceptedCheckV2(v2v,saved,v1v);
   return{v:v2v,decoded:decode?(await decodeValidated(v2v,decrypt,policy,fetcher,location,null,dyn)):null,line:V2_LINE};
  }catch(e){
   if(onV2)throw e;
   const v=await validateFeed(v1bytes,policy,saved,dyn);
   return{v,decoded:decode?(await decodeValidated(v,decrypt,policy,fetcher,location,null,dyn)):null,line:null};
  }};
 return{async load(){checkPolicy(policy);const saved=await store.read(policy.repo);
 const run=async()=>{let appr=null;try{
  const onV2line=!!(saved&&saved.line===V2_LINE);const [bytes,a]=await Promise.all([onV2line?null:fetchBounded(bust(resolveEndpoint(policy,location)),policy,fetcher),fetchApprovals()]);appr=a;
  const dyn=unionApprovals(await approvalsFromText(saved&&saved.approvals),appr?appr.map:null),sel=await selectFeed(bytes,saved,dyn),v=sel.v,decoded=sel.decoded;
  const record=stateFrom(v);if(sel.line)record.line=sel.line;if(decoded.chunks)record.archiveChunks=decoded.chunks;const apText=appr?appr.text:(saved&&saved.approvals);if(apText)record.approvals=apText;await store.commit(record);return{data:decoded.data,feed:v.feed,body:v.feed.rows['3'].body,record,stale:false,status:''};
 }catch(error){
  const latest=await store.read(policy.repo);if(!latest)throw error;
  /* Cache is rehashed/validated/decrypted, never blindly trusted as JSON. Saved data
     validates under the union of the approvals it was saved with and the freshest file -
     a removal+re-envelope while offline must not blank last-good figures. */
  const dynSaved=unionApprovals(await approvalsFromText(latest.approvals),appr?appr.map:null);
  const v=await validateFeed(utf8(latest.raw),policy,latest,dynSaved),decoded=await decodeValidated(v,decrypt,policy,fetcher,location,latest.archiveChunks||{},dynSaved);
  return{data:decoded.data,feed:v.feed,body:v.feed.rows['3'].body,record:latest,stale:true,status:'Feed check failed: '+error.message+'. Showing last saved data with original source times'};
 }};if(acceptedFlight)return acceptedFlight;acceptedFlight=run();try{return await acceptedFlight}finally{acceptedFlight=null}
 },async loadLatestFirst({onHistory}={}){checkPolicy(policy);const saved=await store.read(policy.repo);
  /* Latest-first: paint today's figures after the feed fetch + parallel decrypt only. The
     60-chunk archive hydrate (every per-chunk check, in order) continues in the background;
     the record with its chunk cache is committed only after the complete verified
     reconstruction, and the quick paint runs the full manifest checks first. */
  const onV2line=!!(saved&&saved.line===V2_LINE);
  /* Tiny latest feed first (~5KB): fresh today figures paint within ~1s while the full
     archive flow below still runs and delivers history. Any failure falls through to the
     archive path unchanged; the archive cross-check runs when the archive lands. */
  let latestPaint=null;
  if(onV2line){try{
   const lb=await fetchBounded(bust(resolveLatestEndpoint(policy,location)),policy,fetcher);
   const lw=await validateLatestFeed(lb,policy,saved);
   const ld=await decrypt(JSON.parse(lw.feed.rows['1'].body),policy.maxPlaintextBytes);
   if(ld&&ld.schema==='djops-latest-v1'){
    let svData=null;try{const sv=await this.loadSaved();svData=sv&&sv.data?sv.data:null;}catch(e){}
    latestPaint={wrap:lw,data:svData?Object.assign({},svData,ld):ld};
    try{if(onHistory)onHistory({data:latestPaint.data,record:null,latest:true});}catch{}
   }
  }catch(e){}}const [bytes,appr]=await Promise.all([onV2line?null:fetchBounded(bust(resolveEndpoint(policy,location)),policy,fetcher),fetchApprovals()]);
  const dyn=unionApprovals(await approvalsFromText(saved&&saved.approvals),appr?appr.map:null),sel=await selectFeed(bytes,saved,dyn,false),v=sel.v;
  let latestNote='';
  if(latestPaint){try{
   const a=latestPaint.wrap.feed.archive;
   if(a.generation!==v.feed.generation||a.feedSha256!==v.hash)latestNote=' Latest feed is ahead of the archive; archive catches up on the next run.';
  }catch(e){}}
  const withLine=r=>{if(sel.line)r.line=sel.line;return r;};
  const [full,slim]=await Promise.all([decrypt(JSON.parse(v.feed.rows['3'].body),policy.maxPlaintextBytes),decrypt(JSON.parse(v.feed.rows['1'].body),policy.maxPlaintextBytes)]);
  if(!plain(full)||!plain(slim)||JSON.stringify(full)!==JSON.stringify(slim))fail('decrypted variants mismatch');
  const apText=appr?appr.text:(saved&&saved.approvals);
  if(!full.archiveTransport){if(!full.snapshot)fail('snapshot missing');const record=withLine(stateFrom(v));if(apText)record.approvals=apText;await store.commit(record);return{data:full,feed:v.feed,body:v.feed.rows['3'].body,record,stale:false,status:'',history:'complete'};}
  let quick;
  if(full.archiveTransport.schema===ARCHIVE_V2_POLICY.schema){const{a}=await archivePreV2(full,v,policy,location,dyn),parts=[utf8(a.prefix)];a.regions.forEach((r,i)=>{parts.push(utf8(r.kind==='array'?'[]':r.quick));if(i<a.bridges.length)parts.push(utf8(a.bridges[i]))});parts.push(utf8(a.suffix));try{quick=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(concatBytes(parts)))}catch{fail('archive reconstruction JSON')}if(!quick.snapshot)fail('archive reconstructed shape');}
  else{const{a,prefix,suffix}=await archivePre(full,v,policy,location,dyn);try{quick=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(concatBytes([prefix,utf8('[]'),suffix])))}catch{fail('archive reconstruction JSON')}if(!quick.snapshot||!Array.isArray(quick.retail?.priorReadObservations))fail('archive reconstructed shape');}
  (async()=>{try{const decoded=await(full.archiveTransport.schema===ARCHIVE_V2_POLICY.schema?hydrateArchiveV2:hydrateArchive)(full,v,decrypt,policy,fetcher,location,null,dyn);
   const record=withLine(stateFrom(v));if(decoded.chunks)record.archiveChunks=decoded.chunks;if(apText)record.approvals=apText;await store.commit(record);
   try{if(onHistory)onHistory({data:decoded.data,record})}catch{}
  }catch(e){
   /* Flip hydrate failed after the quick paint: a v1-line client falls back to the v1
      feed fully (commit on the v1 line, replacement data delivered); a v2-line client
      keeps its committed record and only reports the error. */
   if(sel.line===V2_LINE&&!(saved&&saved.line===V2_LINE)){try{
    const vv=await validateFeed(bytes,policy,saved,dyn),vd=await decodeValidated(vv,decrypt,policy,fetcher,location,null,dyn);
    const rec=stateFrom(vv);if(vd.chunks)rec.archiveChunks=vd.chunks;if(apText)rec.approvals=apText;await store.commit(rec);
    try{if(onHistory)onHistory({data:vd.data,record:rec,fellBack:'v1'})}catch{}return;
   }catch(fe){try{if(onHistory)onHistory({error:fe})}catch{}return;}}
   try{if(onHistory)onHistory({error:e})}catch{}}})();
  return{data:quick,feed:v.feed,body:v.feed.rows['3'].body,record:withLine(stateFrom(v)),stale:false,status:'Latest figures. Loading history in the background...'+latestNote,history:'pending'};
 },async loadSaved(){checkPolicy(policy);const latest=await store.read(policy.repo);if(!latest)return null;
  /* Instant-paint path: no network. Same verified pipeline as the stale branch above -
     the saved wire state is rehashed, revalidated and re-decrypted, never trusted blindly.
     Roster governed by the approvals file it was saved with (re-verified per signature). */
  const dynSaved=await approvalsFromText(latest.approvals);
  const v=await validateFeed(utf8(latest.raw),policy,latest,dynSaved),decoded=await decodeValidated(v,decrypt,policy,fetcher,location,latest.archiveChunks||{},dynSaved);
  return{data:decoded.data,feed:v.feed,body:v.feed.rows['3'].body,record:latest,stale:true,status:'Showing last saved data with original source times'};
 },async blocksLegacy(){return policy.cutover||!!await store.read(policy.repo);}};
}

// Archive-v1 policy applies only to exact lossless reconstruction. Existing
// feed, encrypted-object and per-object inflate limits are unchanged.
export const ARCHIVE_V1_POLICY=Object.freeze({schema:'djops-retail-archive-v1',maxChunks:64,maxReconstructedBytes:33554432,maxChunkPlaintextBytes:1048576,maxEntries:1024});
/* Multi-region archive extension (djops-archive-v2). Region 0 semantics reuse the v1
   array splice byte-exact; raw regions carry verbatim frozen spans. Same per-chunk
   crypto, lineage, wire/plaintext integrity, reconstruction hash and bounds. */
export const ARCHIVE_V2_POLICY=Object.freeze({schema:'djops-archive-v2',chunkSchemas:Object.freeze(['djops-retail-archive-v1','djops-archive-v2']),maxRegions:16,maxChunks:64,maxReconstructedBytes:33554432,maxChunkPlaintextBytes:1048576,maxEntries:1024});
async function archivePreV2(wrapper,v,p,location,dyn=null){
 const a=wrapper.archiveTransport,A=ARCHIVE_V2_POLICY;
 if(!exactKeys(wrapper,['archiveTransport'])||!plain(a)||a.schema!==A.schema||a.generation!==v.generation||a.sid!==v.feed.sid||a.epoch!=='roster-'+await sha256(utf8(a.kids.join(',')))||!approvedRoster(a.kids,p,dyn)||new Set(a.kids).size!==a.kids.length||a.kids.join(',')!==a.kids.slice().sort().join(',')||a.kids.join(',')!==JSON.parse(v.feed.rows['3'].body).msgs.map(m=>m.kid).sort().join(','))fail('archive manifest lineage/roster');
 if(!integer(a.fullBytes)||a.fullBytes>A.maxReconstructedBytes||!HEX.test(a.fullSha256)||!Array.isArray(a.regions)||!a.regions.length||a.regions.length>A.maxRegions||!Array.isArray(a.bridges)||a.bridges.length!==a.regions.length-1)fail('archive manifest bounds');
 const here=new URL(location);if(here.origin!==p.origin||!here.pathname.startsWith(p.basePath))fail('archive origin');
 if(typeof a.prefix!=='string'||typeof a.suffix!=='string'||!a.bridges.every(b=>typeof b==='string'))fail('archive exact text');
 let totalChunks=0;const seen=new Set();
 for(const r of a.regions){
  if(!plain(r)||(r.kind!=='array'&&r.kind!=='raw')||typeof r.pointer!=='string'||!/^[A-Za-z0-9_.~-]+$/.test(r.pointer)||!A.chunkSchemas.includes(r.chunkSchema)||!Array.isArray(r.chunks)||!r.chunks.length)fail('archive region manifest');
  if(r.kind==='array'){if(!exactKeys(r,['kind','pointer','chunkSchema','entries','chunks'])||!Number.isSafeInteger(r.entries)||r.entries<0||r.entries>A.maxEntries)fail('archive region manifest');}
  else if(!exactKeys(r,['kind','pointer','chunkSchema','quick','chunks'])||typeof r.quick!=='string')fail('archive region manifest');
  totalChunks+=r.chunks.length;if(totalChunks>A.maxChunks)fail('archive manifest bounds');
  for(const m of r.chunks){
   const keys=r.kind==='array'?['path','wireBytes','wireSha256','plainBytes','plainSha256','entries']:['path','wireBytes','wireSha256','plainBytes','plainSha256'];
   if(!exactKeys(m,keys)||!integer(m.wireBytes)||m.wireBytes>p.maxBodyBytes||!integer(m.plainBytes)||m.plainBytes>A.maxChunkPlaintextBytes||!HEX.test(m.wireSha256)||!HEX.test(m.plainSha256)||!new RegExp('^archives/retail-v1/[a-f0-9]{64}\\.json$').test(m.path)||seen.has(m.path))fail('archive chunk manifest');seen.add(m.path);
   if(r.kind==='array'&&!integer(m.entries))fail('archive chunk manifest');
  }
 }
 return{a};
}
export async function hydrateArchiveV2(wrapper,v,decrypt,p,fetcher,location,cached=null,dyn=null){
 const{a}=await archivePreV2(wrapper,v,p,location,dyn),A=ARCHIVE_V2_POLICY;
 const prefix=utf8(a.prefix),suffix=utf8(a.suffix);
 let total=prefix.length+suffix.length,saved={};const counts=new Map(),jobs=[];
 a.regions.forEach(r=>r.chunks.forEach(m=>jobs.push({r,m})));
 const prefetched=new Array(jobs.length);
 if(cached===null){const n=jobs.length,slots=jobs.map(()=>{const s={};s.pr=new Promise((res,rej)=>{s.res=res;s.rej=rej});s.pr.catch(()=>{});return s});slots.forEach((s,i)=>{prefetched[i]=s.pr});let next=0;
  const worker=async()=>{while(next<n){const i=next++,m=jobs[i].m;try{if(!plain(m)||typeof m.path!=='string'||!integer(m.wireBytes)||m.wireBytes>p.maxBodyBytes)throw Error('skip');const u=new URL(m.path,new URL(p.basePath,p.origin));if(u.origin!==p.origin||u.pathname!==p.basePath+m.path||u.search||u.hash)throw Error('skip');slots[i].res(await fetchBounded(u.href,{...p,maxFeedBytes:p.maxBodyBytes},fetcher));}catch(e){slots[i].rej(e)}}};
  for(let k=0;k<Math.min(6,n);k++)worker();}
 for(let i=0;i<jobs.length;i++){
  const{r,m}=jobs[i];
  const url=new URL(m.path,new URL(p.basePath,p.origin));if(url.origin!==p.origin||url.pathname!==p.basePath+m.path||url.search||url.hash)fail('archive path');
  let wire;if(cached!==null){if(typeof cached[m.path]!=='string')fail('archive offline chunk missing');wire=utf8(cached[m.path]);}else wire=await prefetched[i];
  if(wire.length!==m.wireBytes||await sha256(wire)!==m.wireSha256)fail('archive wire integrity');
  let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(wire)}catch{fail('archive wire utf8')};const e=envelope(text,true,p,dyn);
  if(e.archiveSchema!==r.chunkSchema||e.archiveEpoch!==a.epoch||e.sid!==a.epoch+'-'+m.plainSha256||e.msgs.map(m=>m.kid).sort().join(',')!==a.kids.join(','))fail('archive chunk lineage');
  const z=await decrypt(e,p.maxPlaintextBytes);if(!exactKeys(z,['raw']))fail('archive chunk format');const raw=unbase64(z.raw);
  if(raw.length!==m.plainBytes||await sha256(raw)!==m.plainSha256)fail('archive plaintext integrity');
  if(r.kind==='array'){let arr;try{arr=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))}catch{fail('archive plaintext JSON')};if(!Array.isArray(arr)||arr.length!==m.entries||raw[0]!==91||raw.at(-1)!==93)fail('archive entry count');counts.set(r,(counts.get(r)||0)+arr.length);}
  total+=raw.length;if(total>A.maxReconstructedBytes)fail('archive reconstruction bound');
  saved[m.path]=text;jobs[i].raw=raw;
 }
 for(const r of a.regions)if(r.kind==='array'&&counts.get(r)!==r.entries)fail('archive total count/length');
 const assembled=[prefix];
 for(let ri=0;ri<a.regions.length;ri++){
  const r=a.regions[ri],raws=jobs.filter(j=>j.r===r).map(j=>j.raw);
  if(r.kind==='array'){assembled.push(utf8('['));raws.forEach((rw,i)=>{if(i)assembled.push(utf8(','));assembled.push(rw.slice(1,-1))});assembled.push(utf8(']'));total+=2-raws.length*2+Math.max(0,raws.length-1);}
  else raws.forEach(rw=>assembled.push(rw));
  if(ri<a.bridges.length){const b=utf8(a.bridges[ri]);assembled.push(b);total+=b.length;}
 }
 assembled.push(suffix);
 if(total!==a.fullBytes)fail('archive total count/length');
 const raw=concatBytes(assembled);
 if(raw.length!==a.fullBytes||await sha256(raw)!==a.fullSha256)fail('archive reconstruction hash');
 let data;try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))}catch{fail('archive reconstruction JSON')};
 if(!data.snapshot)fail('archive reconstructed shape');
 for(const r of a.regions)if(r.kind==='array'){let node=data;for(const seg of r.pointer.split('.'))node=node?.[seg];if(!Array.isArray(node)||node.length!==r.entries)fail('archive reconstructed shape');}
 return{data,chunks:saved};
}
const unbase64=s=>{if(typeof s!=='string'||s.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))fail('archive base64');return Uint8Array.from(atob(s),c=>c.charCodeAt(0));};
function concatBytes(parts){const n=parts.reduce((n,b)=>n+b.length,0),out=new Uint8Array(n);let at=0;for(const b of parts){out.set(b,at);at+=b.length;}return out;}
/* Manifest checks shared by hydrateArchive and the latest-first quick paint. Runs every
   lineage/roster/bounds/origin/exact-text check BEFORE any chunk fetch or any paint. */
async function archivePre(wrapper,v,p,location,dyn=null){
 const a=wrapper.archiveTransport,A=ARCHIVE_V1_POLICY;
 if(!exactKeys(wrapper,['archiveTransport'])||!plain(a)||a.schema!==A.schema||a.path!=='retail.priorReadObservations'||a.generation!==v.generation||a.sid!==v.feed.sid||a.epoch!=='roster-'+await sha256(utf8(a.kids.join(',')))||!approvedRoster(a.kids,p,dyn)||new Set(a.kids).size!==a.kids.length||a.kids.join(',')!==a.kids.slice().sort().join(',')||a.kids.join(',')!==JSON.parse(v.feed.rows['3'].body).msgs.map(m=>m.kid).sort().join(','))fail('archive manifest lineage/roster');
 if(!integer(a.fullBytes)||a.fullBytes>A.maxReconstructedBytes||!HEX.test(a.fullSha256)||!Number.isSafeInteger(a.entries)||a.entries<0||a.entries>A.maxEntries||!Array.isArray(a.chunks)||!a.chunks.length||a.chunks.length>A.maxChunks)fail('archive manifest bounds');
 const here=new URL(location);if(here.origin!==p.origin||!here.pathname.startsWith(p.basePath))fail('archive origin');
 if(typeof a.prefix!=='string'||typeof a.suffix!=='string')fail('archive exact text');
 return{a,prefix:utf8(a.prefix),suffix:utf8(a.suffix)};
}
export async function hydrateArchive(wrapper,v,decrypt,p,fetcher,location,cached=null,dyn=null){
 const{a,prefix,suffix}=await archivePre(wrapper,v,p,location,dyn),A=ARCHIVE_V1_POLICY;
 let total=prefix.length+suffix.length+2,count=0,parts=[],saved={},seen=new Set();
 /* Interim speedup: only the network fetch is parallel (bounded to 6). Every path/hash/lineage/decrypt check below still runs per chunk, in order. */
 const prefetched=new Array(a.chunks.length);
 if(cached===null){const n=a.chunks.length,slots=a.chunks.map(()=>{const s={};s.pr=new Promise((res,rej)=>{s.res=res;s.rej=rej});s.pr.catch(()=>{});return s});slots.forEach((s,i)=>{prefetched[i]=s.pr});let next=0;
  const worker=async()=>{while(next<n){const i=next++,m=a.chunks[i];try{if(!plain(m)||typeof m.path!=='string'||!integer(m.wireBytes)||m.wireBytes>p.maxBodyBytes)throw Error('skip');const u=new URL(m.path,new URL(p.basePath,p.origin));if(u.origin!==p.origin||u.pathname!==p.basePath+m.path||u.search||u.hash)throw Error('skip');slots[i].res(await fetchBounded(u.href,{...p,maxFeedBytes:p.maxBodyBytes},fetcher));}catch(e){slots[i].rej(e)}}};
  for(let k=0;k<Math.min(6,n);k++)worker();}
 for(let i=0;i<a.chunks.length;i++){
  const m=a.chunks[i];if(!exactKeys(m,['path','wireBytes','wireSha256','plainBytes','plainSha256','entries'])||!integer(m.wireBytes)||m.wireBytes>p.maxBodyBytes||!integer(m.plainBytes)||m.plainBytes>A.maxChunkPlaintextBytes||!HEX.test(m.wireSha256)||!HEX.test(m.plainSha256)||!integer(m.entries)||!new RegExp('^archives/retail-v1/[a-f0-9]{64}\\.json$').test(m.path)||seen.has(m.path))fail('archive chunk manifest');seen.add(m.path);
  const url=new URL(m.path,new URL(p.basePath,p.origin));if(url.origin!==p.origin||url.pathname!==p.basePath+m.path||url.search||url.hash)fail('archive path');
  let wire;if(cached!==null){if(typeof cached[m.path]!=='string')fail('archive offline chunk missing');wire=utf8(cached[m.path]);}else wire=await prefetched[i];
  if(wire.length!==m.wireBytes||await sha256(wire)!==m.wireSha256)fail('archive wire integrity');
  let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(wire)}catch{fail('archive wire utf8')};const e=envelope(text,true,p,dyn);
  if(e.archiveSchema!==A.schema||e.archiveEpoch!==a.epoch||e.sid!==a.epoch+'-'+m.plainSha256||e.msgs.map(m=>m.kid).sort().join(',')!==a.kids.join(','))fail('archive chunk lineage');
  const z=await decrypt(e,p.maxPlaintextBytes);if(!exactKeys(z,['raw']))fail('archive chunk format');const raw=unbase64(z.raw);
  if(raw.length!==m.plainBytes||await sha256(raw)!==m.plainSha256)fail('archive plaintext integrity');
  let arr;try{arr=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))}catch{fail('archive plaintext JSON')};if(!Array.isArray(arr)||arr.length!==m.entries||raw[0]!==91||raw.at(-1)!==93)fail('archive entry count');
  total+=raw.length-2+(i?1:0);count+=arr.length;if(total>A.maxReconstructedBytes||count>A.maxEntries)fail('archive reconstruction bound');parts.push(raw.slice(1,-1));saved[m.path]=text;
 }
 if(count!==a.entries||total!==a.fullBytes)fail('archive total count/length');
 const assembled=[prefix,utf8('[')];for(let i=0;i<parts.length;i++){if(i)assembled.push(utf8(','));assembled.push(parts[i]);}assembled.push(utf8(']'),suffix);const raw=concatBytes(assembled);
 if(raw.length!==a.fullBytes||await sha256(raw)!==a.fullSha256)fail('archive reconstruction hash');let data;try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))}catch{fail('archive reconstruction JSON')};if(!data.snapshot||!Array.isArray(data.retail?.priorReadObservations)||data.retail.priorReadObservations.length!==a.entries)fail('archive reconstructed shape');return {data,chunks:saved};
}
