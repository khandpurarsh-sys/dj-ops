// latest-first progressive load gates. Run: node test/progressive.test.mjs (no deps, Node 22+)
// Today's figures must paint after the feed fetch + decrypt ONLY (no chunk fetches);
// the archive hydrate must complete in the background with every per-chunk check.
import {webcrypto as wc, createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {PROPOSED_POLICY,createV2Loader,utf8,sha256} from '../feed-v2-loader.mjs';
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
async function buildFeed({gen=1,sid='SID-1',payload}){
 const slim=await env(payload,{sid,slim:true}),full=await env(payload,{sid});
 const row=(body,source)=>({body,byteLength:utf8(body).length,sha256:H(body),publishedAt:ISO,source});
 return{version:2,repo:REPO,generation:gen,previous:null,policyVersion:POLV,mode:'static-primary',publishedAt:ISO,sid,rows:{
  '1':row(slim,{kind:'static',generation:gen}),'3':row(full,{kind:'static',generation:gen}),
  '2':row(AUX,{kind:'github-comment',commentId:11,owner:'khandpurarsh-sys'}),'87':row(AUX,{kind:'github-comment',commentId:12,owner:'khandpurarsh-sys'}),'88':row(AUX,{kind:'github-comment',commentId:13,owner:'khandpurarsh-sys'})}};
}
const sorted=ALLKIDS,EPOCH='roster-'+await sha256(utf8(sorted.join(',')));
async function archive({entries=[[1,2],[3]],gen=1,chunkMut=null}={}){
 const sid='SID-A',chunks=[],wire={};let all=[];
 for(const arr of entries){
  const raw=utf8(JSON.stringify(arr)),ph=H(raw),csid=EPOCH+'-'+ph;
  const wtext=await env({raw:b64(raw)},{sid:csid,extra:{archiveSchema:'djops-retail-archive-v1',archiveEpoch:EPOCH}});
  const wb=utf8(wtext),path='archives/retail-v1/'+H(wtext)+'.json';
  const m={path,wireBytes:wb.length,wireSha256:H(wb),plainBytes:raw.length,plainSha256:ph,entries:arr.length};if(chunkMut)chunkMut(m,wtext);
  chunks.push(m);wire[BASE+path]=wtext;all=all.concat(arr);
 }
 const prefix='{"snapshot":{"at":"'+ISO+'"},"retail":{"priorReadObservations":',suffix='}}';
 const full=prefix+JSON.stringify(all)+suffix,fb=utf8(full);
 const a={schema:'djops-retail-archive-v1',path:'retail.priorReadObservations',generation:gen,sid,epoch:EPOCH,kids:sorted,fullBytes:fb.length,fullSha256:H(fb),entries:all.length,chunks,prefix,suffix};
 const feed=await buildFeed({gen,sid,payload:{archiveTransport:a}});return{feed,wire,all};
}
const res=(bytes,{status=200,url}={})=>({ok:status===200,status,redirected:false,url,headers:{get:()=>null},
 body:status!==200?null:{getReader:()=>{let o=0;return{read:async()=>{if(o>=bytes.length)return{done:true};const c=bytes.slice(o,o+65536);o+=c.length;return{done:false,value:c}},cancel:async()=>{}}}}});
function net(map,log){return async(url,opts)=>{log&&log.push({url});const v=map[url];if(v===undefined)return res(new Uint8Array(),{status:404,url});return res(typeof v==='string'?utf8(v):v,{url});};}
function memStore(){let rec=null;return{get rec(){return rec},set rec(v){rec=v},async read(){return rec},async commit(r){rec=r}}}
const decrypt=(e,max)=>decryptPayload(e,privA,kidA,{maxPlaintextBytes:max});
const FEEDURL=BASE+'feed-v2.json';
async function loader(feed,{policy,store=memStore(),fetcher,extra={}}={}){
 const text=typeof feed==='string'?feed:JSON.stringify(feed);
 if(!policy)policy=mk({bootstrapGeneration:feed.generation,bootstrapSha256:H(text)});
 return{store,policy,loader:createV2Loader({policy,store,fetcher:fetcher||net({[FEEDURL]:text,...extra}),location:BASE,decrypt}),text};
}
let pass=0,fail=0;
const t=(n,ok)=>{if(ok){pass++;console.log('ok:',n)}else{fail++;console.log('FAIL:',n)}};

// ---- archive feed: quick paint has today's figures, no chunk fetched yet ----
{
 const {feed,wire,all}=await archive();
 const log=[],L=await loader(feed,{extra:wire});
 const fetcher=net({[FEEDURL]:JSON.stringify(feed),...wire},log);
 const l=createV2Loader({policy:L.policy,store:L.store,fetcher,location:BASE,decrypt});
 let hist=null;const got=new Promise(r=>{hist=r});
 const q=await l.loadLatestFirst({onHistory:r=>hist(r)});
 t('quick paint marks history pending',q.history==='pending'&&/Loading history/.test(q.status));
 t('quick paint has latest figures',q.data.snapshot&&q.data.snapshot.at===ISO);
 t('quick paint has empty history array',Array.isArray(q.data.retail.priorReadObservations)&&q.data.retail.priorReadObservations.length===0);
 t('quick paint fetched only the pinned feed + approvals',log.length===2&&log.some(x=>x.url===FEEDURL)&&log.some(x=>x.url===BASE+'device-approvals.json')); 
 t('record not committed before hydrate',L.store.rec===null);
 const h=await got;
 t('background hydrate delivers full history',!!h.data&&JSON.stringify(h.data.retail.priorReadObservations)===JSON.stringify(all));
 t('record committed with chunk cache after hydrate',!!L.store.rec&&Object.keys(L.store.rec.archiveChunks||{}).length===2);
 t('chunk fetches stayed under the pinned base',log.filter(x=>x.url!==FEEDURL&&x.url!==BASE+'device-approvals.json').every(x=>x.url.startsWith(BASE+'archives/retail-v1/'))&&log.filter(x=>x.url.startsWith(BASE+'archives/')).length===2);
}
// ---- tampered chunk: quick paint still happens, hydrate reports error, no commit ----
{
 const {feed,wire}=await archive();
 const paths=Object.keys(wire);wire[paths[0]]=wire[paths[0]].slice(0,-2)+'xx';
 const L=await loader(feed,{extra:wire});
 let hist=null;const got=new Promise(r=>{hist=r});
 const q=await createV2Loader({policy:L.policy,store:L.store,fetcher:net({[FEEDURL]:JSON.stringify(feed),...wire}),location:BASE,decrypt}).loadLatestFirst({onHistory:r=>hist(r)});
 t('tampered chunk: latest figures still paint',q.history==='pending'&&q.data.snapshot.at===ISO);
 const h=await got;
 t('tampered chunk: hydrate reports error, never swaps bad data',!!h.error&&!h.data);
 t('tampered chunk: nothing committed',L.store.rec===null);
}
// ---- non-archive feed: complete immediately ----
{
 const feed=await buildFeed({payload:{snapshot:{revenue:7,at:ISO}}});
 const L=await loader(feed);
 const q=await L.loader.loadLatestFirst({});
 t('plain feed: history complete immediately',q.history==='complete'&&q.data.snapshot.revenue===7&&q.status==='');
 t('plain feed: record committed',!!L.store.rec&&L.store.rec.generation===1);
}
if(fail){console.log('FAILURES:',fail);process.exit(1)}
console.log('ALL PASS ('+pass+')');
