#!/usr/bin/env python3
"""Add the Returns destination to the DJ Ops web app.

One run patches app.js in place: it adds a 'halo:Returns' entry to the destination menu, a
render branch that fills the page with returnsView(), and the returnsView() function itself
at the end of the file (function declarations hoist, so the branch can call it).

Every edit is anchored on an exact string and asserted to occur exactly once, so a change
to app.js upstream makes this fail loudly instead of writing a half patch. Running it twice
is a no-op: the presence of 'halo:Returns' in app.js means it has already run.

What the tab shows, and what it refuses to show:
  - data.returns undefined            -> "not read yet", in words, no figures at all
  - data.returns.ok === false         -> "could not read", with the app's own error string
  - channel with no days              -> "no entries"
  - channel with days                 -> last entered date, per-day lines and pieces, and a
                                         seven-day sum labelled with how many days were entered
  - missing split fields              -> only lines and pieces, no invented split
  - no money anywhere                 -> this source has no rupee figure, so none is shown
"""

import io
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(os.path.dirname(HERE), 'app.js')

MARK = 'halo:Returns'

VIEW = r"""
/* ---- Returns ---------------------------------------------------------------------------
   Built from data.returns, published by the returns pipeline. The sheet is entered in
   batches, so a day with no rows means not entered yet, never zero: nothing on this page
   prints a 0 to fill a gap, and a channel with no entries says so in words. */
function rtDay(s){try{const d=new Date(String(s)+'T00:00:00+05:30');if(isNaN(d.getTime()))return esc(String(s));return d.toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'})}catch(e){return esc(String(s))}}
function rtInt(v){return (v===null||v===undefined||v==='')?'':Number(v).toLocaleString('en-IN')}
function rtChannel(key,label,ch){
  const h=[`<h2>${esc(label)}</h2>`];
  if(!ch){h.push('<section class="glass list"><div class="line"><span>Not in this read<br><small>This channel was not part of the returns read.</small></span></div></section>');return h.join('')}
  const days=Array.isArray(ch.days)?ch.days.slice().sort((a,b)=>String(a.d).localeCompare(String(b.d))):null;
  const newest=ch.newestEnteredDay?`last entered ${rtDay(ch.newestEnteredDay)}`:'last entered date not given';
  if(!days||!days.length){
    h.push(`<section class="glass list"><div class="line"><span>No entries<br><small>${esc(newest)}. Nothing has been entered for this channel yet, which is not the same as zero returns.</small></span></div></section>`);
    return h.join('')
  }
  const end=ch.newestEnteredDay?new Date(String(ch.newestEnteredDay)+'T00:00:00+05:30'):null;
  let winN=0,winL=0,winP=0;
  if(end&&!isNaN(end.getTime())){
    const from=new Date(end.getTime()-6*86400000);
    days.forEach(x=>{const d=new Date(String(x.d)+'T00:00:00+05:30');if(!isNaN(d.getTime())&&d>=from&&d<=end){winN++;winL+=Number(x.lines)||0;winP+=Number(x.pieces)||0}});
  }
  h.push(`<section class="glass list"><div class="line"><span>${esc(newest)}<br><small>${winN?`Last 7 days: ${rtInt(winL)} lines, ${rtInt(winP)} pieces (${winN} of 7 days entered)`:'No entered day inside the last seven days'}</small></span><b>›</b></div></section>`);
  const rows=days.slice().reverse().map(x=>{
    const split=(x.customerLines!==undefined&&x.customerLines!==null&&x.courierLines!==undefined&&x.courierLines!==null)
      ?`<br><small>Customer ${rtInt(x.customerLines)} · Courier ${rtInt(x.courierLines)}</small>`
      :'<br><small>Split not available for this day</small>';
    return `<div class="line"><span>${rtDay(x.d)}${split}</span><b>${rtInt(x.lines)} lines<br><small>${rtInt(x.pieces)} pieces</small></b></div>`});
  h.push(`<section class="glass list">${rows.join('')}</section>`);
  h.push(`<p class="note" style="text-align:left">Newest entered day first. Days with no rows are not shown because they have not been entered, not because they were zero. Pieces are as the sheet says; duplicate tracking numbers count as separate lines.</p>`);
  return h.join('')
}
function returnsView(){
  const R=data&&data.returns;
  if(!R){
    return `<section class="glass list"><div class="line"><span>Returns have not been read yet<br><small>Nothing from the returns sheet has reached this app.</small></span></div></section><p class="note" style="text-align:left">This is not zero returns. Until the returns read lands there is no figure to show, and none is shown.</p>`;
  }
  if(R.ok===false){
    return `<section class="glass list"><div class="line"><span>Could not read the returns sheet<br><small>${esc(R.error||'No reason was given.')}</small></span></div></section><p class="note" style="text-align:left">The last read failed. Nothing here is a zero, and nothing is carried over from an earlier day.</p>`;
  }
  const F=R.factory||{}, CH=F.channels||{};
  const at=R.readAt?(()=>{try{const d=new Date(R.readAt);return isNaN(d.getTime())?'time unavailable':d.toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata'})}catch(e){return 'time unavailable'}})():'time unavailable';
  const parts=[];
  parts.push(`<section class="glass list"><div class="line"><span>Source<br><small>${esc(R.source||'factory-return-sheet')}</small></span><b><small>read ${esc(at)}</small></b></div></section>`);
  [['myntra','Myntra'],['shopify','Shopify'],['ajio','Ajio'],['nyka','Nyka']].forEach(([k,l])=>parts.push(rtChannel(k,l,CH[k])));
  const X=R.exchange;
  if(X){
    const xd=Array.isArray(X.days)?X.days:[];
    const rows=xd.length?xd.slice().sort((a,b)=>String(a.d).localeCompare(String(b.d))).reverse().map(x=>`<div class="line"><span>${rtDay(x.d)}</span><b>${(x.returns===undefined||x.returns===null)?'<small>not listed</small>':rtInt(x.returns)+' returns'}</b></div>`).join(''):'<div class="line"><span>No exchange days in this read</span></div>';
    parts.push(`<h2>Exchange</h2><section class="glass list">${rows}</section><p class="note" style="text-align:left">${X.asOfDay?'As of '+rtDay(X.asOfDay)+'. ':''}${esc(X.source||'')}${(X.returns===undefined&&!xd.length)?' Nothing listed for exchange in this read.':''}</p>`);
  }else{
    parts.push(`<h2>Exchange</h2><section class="glass list"><div class="line"><span>Not listed<br><small>No exchange block in this read.</small></span></div></section>`);
  }
  parts.push(`<section class="glass list"><div class="line"><span>Shopify request raised<br><small>Separate from the returns sheet</small></span><b>${data.shopifyRequestRaised===undefined?'<small>not supplied</small>':esc(String(data.shopifyRequestRaised))}</b></div></section>`);
  parts.push(`<p class="note" style="text-align:left">Days are entered in batches, so a missing day means not entered, never zero. This source carries no money and no order numbers, so no rupee figure appears here.</p>`);
  return parts.join('')
}
"""


def main():
    with io.open(APP, encoding='utf-8') as fh:
        src = fh.read()
    if MARK in src:
        print('already patched, nothing to do')
        return 0

    edits = []

    # 1. the destination menu entry, next to Insights and Production
    old_nav = "['halo:Insights','Insights','d'],['halo:Production','Production','d']"
    new_nav = "['halo:Insights','Insights','d'],['halo:Production','Production','d'],['halo:Returns','Returns','d']"
    edits.append((old_nav, new_nav))

    # 2. its icon, so the menu button is not blank
    old_icon = "haloIcon(x[0]==='halo:Insights'?'insights':x[0]==='halo:Production'?'production':x[0])"
    new_icon = "haloIcon(x[0]==='halo:Insights'?'insights':x[0]==='halo:Production'?'production':x[0]==='halo:Returns'?'production':x[0])"
    edits.append((old_icon, new_icon))

    # 3. the render branch, beside the other two detail pages
    old_render = "if(detail==='halo:Production'){main.innerHTML=prodView();title.textContent='Production';if(hp)hp.textContent='Daily production sheet';}"
    new_render = old_render + " if(detail==='halo:Returns'){main.innerHTML=returnsView();title.textContent='Returns';if(hp)hp.textContent='Returns from the factory sheet';}"
    edits.append((old_render, new_render))

    for old, new in edits:
        n = src.count(old)
        if n != 1:
            print('FAIL: anchor found %d times, wanted 1: %s' % (n, old[:70]))
            return 1
        src = src.replace(old, new, 1)

    src = src + '\n' + VIEW
    with io.open(APP, 'w', encoding='utf-8') as fh:
        fh.write(src)
    print('patched app.js, %d bytes' % len(src))
    return 0


if __name__ == '__main__':
    sys.exit(main())
