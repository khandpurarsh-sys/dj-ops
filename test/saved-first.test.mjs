// saved-first instant paint gates. Run: node test/saved-first.test.mjs (no deps, Node 22+)
// loadSaved() must return last saved figures with zero network, through the same
// rehash/revalidate/decrypt pipeline as the stale path - never blind trust.
import {webcrypto as wc, createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {PROPOSED_POLICY,createV2Loader,utf8} from '../feed-v2-loader.mjs';
import {setup,unlock,kid,decryptPayload} from '../crypto.js';

const BASE='https://khandpurarsh-sys.github.io/dj-ops/';
const REPO='khandpurarsh-sys/dj-ops',POLV='dressjet-static-v2-proposed-1';
const b64=u=>Buffer.from(u).toString('base64'),H=x=>createHash('sha256').update(x).digest('hex');
const PASS='test-pass-123',vA=await setup(PASS);
const privA=await unlock(vA.vault,PASS),kidA=await kid(vA.vault.pub);
const REQ=PROPOSED_POLICY.requiredKids.map(k=>k==='zsExOo1d'?kidA:k);
const NON_REMOVABLE=REQ.filter(k=>!['eKlKbhWk','xZw9PRCY','NczC6Ww8','yKOhpUFs','gejFeX4x','BdzJ1fS2'].includes(k));
const ALLKIDS=NON_REMOVABLE.slice().sort();
const mk=(over={})=>({...PROPOSED_POLICY,requiredKids:REQ,...over});
const fakeMsg=k=>({kid:k,epk:{x:'x',y:'y'},iv:'iv',wk:'wk'});

async function env(data,{sid,slim=false,extra={},kids=ALLKIDS}={}){
 const raw=new TextEncoder().encode(JSON.stringify(data)),zraw=gzipSync(raw);
 const dk=wc.getRandomValues(new Uint8Array(32)),div=wc.getRandomValues(new Uint8Array(12));
 const dkey=await wc.subtle.importKey('raw',dk,'AES-GCM',false,['encrypt']);
 const dct=await wc.subtle.encrypt({name:'AES-GCM',iv:div},dkey,zraw);
 const eph=await wc.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const rpk=await wc.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:vA.vault.pub.x,y:vA.vault.pub.y},{name:'ECDH',namedCurve:'P-256'},false,[]);
 const bits=await wc.subtle.deriveBits({name:'ECDH',public:rpk},eph.privateKey,256);
 const hk=await wc.subtle.importKey('raw',bits,'HKDF',false,['deriveKey']);
 const key=await wc.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(0),info:new TextEncoder().encode('djops-v1')},hk,{name:'AES-GCM',length:256},false,['encrypt']);
 const iv=wc.getRandomValues(new Uint8Array(12)),wk=await wc.subtle.encrypt({name:'AES-GCM',iv},key,dk),e=await wc.subtle.exportKey('jwk',eph.publicKey);
 const msgs=kids.map(k=>k===kidA?{kid:k,epk:{x:e.x,y:e.y},iv:b64(iv),wk:b64(wk)}:fakeMsg(k));
 return JSON.stringify({v:2,z:1,iv:b64(div),ct:b64(dct),msgs,sid,...(slim?{slim:1}:{}),...extra});
}
const ISO='2026-11-25T10:00:00Z';
const AUX=await env({kind:'x'},{sid:'aux',slim:true});
async function buildFeed(payload){
 const slim=await env(payload,{sid:'SID-1',slim:true}),full=await env(payload,{sid:'SID-1'});
 const row=(body,source)=>({body,byteLength:utf8(body).length,sha256:H(body),publishedAt:ISO,source});
 return{version:2,repo:REPO,generation:1,previous:null,policyVersion:POLV,mode:'static-primary',publishedAt:ISO,sid:'SID-1',rows:{
  '1':row(slim,{kind:'static',generation:1}),'3':row(full,{kind:'static',generation:1}),
  '2':row(AUX,{kind:'github-comment',commentId:11,owner:'khandpurarsh-sys'}),'87':row(AUX,{kind:'github-comment',commentId:12,owner:'khandpurarsh-sys'}),'88':row(AUX,{kind:'github-comment',commentId:13,owner:'khandpurarsh-sys'})}};
}
const res=(bytes,{status=200,url}={})=>({ok:status===200,status,redirected:false,url,headers:{get:()=>null},
 body:status!==200?null:{getReader:()=>{let o=0;return{read:async()=>{if(o>=bytes.length)return{done:true};const c=bytes.slice(o,o+65536);o+=c.length;return{done:false,value:c}},cancel:async()=>{}}}}});
function memStore(){let rec=null;return{get rec(){return rec},set rec(v){rec=v},async read(){return rec},async commit(r){rec=r}}}
const decrypt=(e,max)=>decryptPayload(e,privA,kidA,{maxPlaintextBytes:max});
const FEEDURL=BASE+'feed-v2.json';

let pass=0,fail=0;
const t=(n,ok)=>{if(ok){pass++;console.log('ok:',n)}else{fail++;console.log('FAIL:',n)}};

const payload={snapshot:{revenue:42,at:ISO}};
const feed=await buildFeed(payload),text=JSON.stringify(feed);
const policy=mk({bootstrapGeneration:1,bootstrapSha256:H(text)});
const store=memStore();
let netCalls=0;
const onlineFetcher=async url=>{netCalls++;if(url!==FEEDURL)return res(new Uint8Array(),{status:404,url});return res(utf8(text),{url});};
const deadFetcher=async()=>{netCalls++;throw Error('offline');};

// empty store: nothing to paint
let l=createV2Loader({policy,store,fetcher:deadFetcher,location:BASE,decrypt});
t('loadSaved with empty store returns null',await l.loadSaved()===null);

// commit via normal load, then saved-first with a dead network
l=createV2Loader({policy,store,fetcher:onlineFetcher,location:BASE,decrypt});
const r=await l.load();
t('normal load commits',!r.stale&&r.data.snapshot.revenue===42&&netCalls===2); // feed + approvals file
netCalls=0;
const l2=createV2Loader({policy,store,fetcher:deadFetcher,location:BASE,decrypt});
const sv=await l2.loadSaved();
t('loadSaved paints last saved figures with no network',!!sv&&sv.stale===true&&sv.data.snapshot.revenue===42&&netCalls===0);
t('loadSaved status names original source times',/original source times/.test(sv.status));

// tampered saved state must fail closed, never paint
const raw=store.rec.raw;store.rec.raw=raw.slice(0,-2)+'xx';
let threw=false;try{await createV2Loader({policy,store,fetcher:deadFetcher,location:BASE,decrypt}).loadSaved()}catch(e){threw=true}
t('tampered saved state rejected, not painted',threw);
store.rec.raw=raw;
const sv2=await createV2Loader({policy,store,fetcher:deadFetcher,location:BASE,decrypt}).loadSaved();
t('untampered saved state still paints',!!sv2&&sv2.data.snapshot.revenue===42);

if(fail){console.log('FAILURES:',fail);process.exit(1)}
console.log('ALL PASS ('+pass+')');
