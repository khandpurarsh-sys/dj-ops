#!/usr/bin/env python3
"""Three fixes to the Returns destination in the DJ Ops web app.

1. One destination list. Both navigation branches (nocturne and every other layout) now read
   NAV_DESTS, so a destination added to one cannot be missing from the other. The non-nocturne
   nav gets every detail destination in the list, which puts Returns after Production there.
   Until this ran, Returns existed only in the nocturne layout: a user on Halo, Ledger, Classic
   or Minimal had no way to open it.

2. Counts of one read as one. "1 lines", "1 pieces" and "1 returns" become line, piece, return,
   in the seven-day line, the per-day rows and the exchange rows.

3. The feed banner leaves the Returns page. The "Saved figures - source ages below" banner
   stamps the online and retail feed ages, which say nothing about returns, and its "0 min old"
   next to a returns read from an hour earlier reads as though the returns figure were live. The
   Returns page now carries its own age on its own source line, and the banner and the next-read
   plan are not mounted on it.

Every edit is anchored on an exact string and asserted to occur exactly once, so an upstream
change to app.js fails this loudly instead of writing a half patch.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(os.path.dirname(HERE), 'app.js')

DESTS = ("[['today','Today','t'],['orders','Orders','t'],['best','Sellers','t'],"
         "['stock','Stock','t'],['retail','Retail','t'],['exp','Expenses','t'],"
         "['halo:Insights','Insights','d'],['halo:Production','Production','d'],"
         "['halo:Returns','Returns','d']]")

EDITS = [
    # 1a. Declare the single destination list inside the nav block, before either branch.
    ("if(nav){if(noctOn()){",
     "if(nav){const NAV_DESTS=" + DESTS + ";if(noctOn()){"),

    # 1b. The nocturne menu reads the shared list instead of its own copy.
    (DESTS + ".forEach(x=>{",
     "NAV_DESTS.forEach(x=>{"),

    # 1c. Every other layout appends each detail destination in the shared list that its own
    #     nav does not already carry. That is what puts Returns after Production there.
    ("nav.append(pb);nav.classList.add('halo-menu-panel');",
     "nav.append(pb);"
     "NAV_DESTS.forEach(x=>{if(x[2]!=='d')return;"
     "if(nav.querySelector('[data-d=\"'+x[0]+'\"]'))return;"
     "const db=document.createElement('button');db.dataset.d=x[0];"
     "db.className='halo-insights-tab halo-dest-tab';"
     "const cur=detail===x[0];db.setAttribute('aria-current',cur?'page':'false');"
     "db.setAttribute('aria-label',x[1]);"
     "db.innerHTML=haloIcon(x[0]==='halo:Insights'?'insights':x[0]==='halo:Production'?'production':x[0]==='halo:Returns'?'production':x[0])+'<span>'+x[1]+'</span>';"
     "nav.append(db);});"
     "nav.classList.add('halo-menu-panel');"),

    # 2a. A count helper next to the number formatter.
    ("function rtInt(v){return (v===null||v===undefined||v==='')?'':Number(v).toLocaleString('en-IN')}",
     "function rtInt(v){return (v===null||v===undefined||v==='')?'':Number(v).toLocaleString('en-IN')}\n"
     "function rtPl(n,one,many){return rtInt(n)+' '+(Number(n)===1?one:many)}"),

    # 2b. Seven-day line.
    ("Last 7 days: ${rtInt(winL)} lines, ${rtInt(winP)} pieces (${winN} of 7 days entered)",
     "Last 7 days: ${rtPl(winL,'line','lines')}, ${rtPl(winP,'piece','pieces')} (${winN} of 7 days entered)"),

    # 2c. Per-day rows.
    ("${rtInt(x.lines)} lines<br><small>${rtInt(x.pieces)} pieces</small>",
     "${rtPl(x.lines,'line','lines')}<br><small>${rtPl(x.pieces,'piece','pieces')}</small>"),

    # 2d. Exchange rows.
    ("rtInt(x.returns)+' returns'",
     "rtPl(x.returns,'return','returns')"),

    # 3a. The Returns page carries its own source age.
    ("  const parts=[];",
     "  const atAge=R.readAt?(()=>{const t=Date.parse(R.readAt);if(!Number.isFinite(t))return '';"
     "const n=Math.floor((Date.now()-t)/60000);if(!(n>=0))return '';"
     "return ' ('+(n<60?n+' min':Math.floor(n/60)+'h '+n%60+'m')+' old)'})():'';\n"
     "  const parts=[];"),
    ("read ${esc(at)}", "read ${esc(at)}${atAge}"),

    # 3b. The feed banner and the next-read plan are not mounted on the Returns page.
    (" const old=root.querySelector('#feed-state');if(old)old.remove();if(!data)return;",
     " const old=root.querySelector('#feed-state');if(old)old.remove();if(!data)return;\n"
     " if(detail==='halo:Returns')return;"),
    ("if(!data||DEMO())return;const head=root.querySelector('header');",
     "if(!data||DEMO()||detail==='halo:Returns'){const ex=root.querySelector('.next-read-plan');if(ex)ex.remove();return;}"
     "const head=root.querySelector('header');"),
]


def main():
    src = open(APP, encoding='utf-8').read()
    if 'NAV_DESTS' in src:
        print('already patched: app.js already carries NAV_DESTS')
        return 0
    out = src
    for old, new in EDITS:
        n = out.count(old)
        if n != 1:
            print('FAILED: anchor occurs %d times, expected 1: %r' % (n, old[:90]))
            return 1
        out = out.replace(old, new, 1)
    open(APP, 'w', encoding='utf-8').write(out)
    print('patched app.js: %d -> %d bytes' % (len(src), len(out)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
