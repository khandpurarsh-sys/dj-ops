import sys
p=sys.argv[1]
s=open(p,encoding='utf-8').read()
anchor='  parts.push(`<section class="glass list"><div class="line"><span>Shopify request raised<br><small>Separate from the returns sheet</small></span><b>${data.shopifyRequestRaised===undefined?\'<small>not supplied</small>\':esc(String(data.shopifyRequestRaised))}</b></div></section>`);'
new='  const SR=data.shopifyRequestRaised;\n  const srObj=(SR!==null&&typeof SR===\'object\');\n  const srDays=srObj&&Array.isArray(SR.days)?SR.days.slice().sort((a,b)=>String(a.d).localeCompare(String(b.d))).reverse():[];\n  const srHead=srObj?`${esc(SR.source||\'Shopify\')}${SR.asOfDay?\' · as of \'+rtDay(SR.asOfDay):\'\'}${srDays.length?\'\':\' · no day rows in this read\'}`:\'Separate from the returns sheet\';\n  const srBody=(SR===undefined||SR===null)?\'<small>not supplied</small>\':(srObj?\'\':esc(String(SR)));\n  const srRows=srDays.map(x=>{\n    const rq=(x.requests===undefined||x.requests===null)?\'<small>requests not listed</small>\':rtPl(x.requests,\'request\',\'requests\');\n    const rf=(x.refunds===undefined||x.refunds===null)?\'–\':rtPl(x.refunds,\'refund\',\'refunds\');\n    const ex=(x.exchanges===undefined||x.exchanges===null)?\'–\':rtPl(x.exchanges,\'exchange\',\'exchanges\');\n    return `<div class="line"><span>${rtDay(x.d)}</span><b>${rq}<br><small>${rf} · ${ex}</small></b></div>`;\n  }).join(\'\');\n  parts.push(`<section class="glass list"><div class="line"><span>Shopify request raised<br><small>${srHead}</small></span><b>${srBody}</b></div>${srRows}</section>`);'
n=s.count(anchor)
print('anchor occurrences:',n)
if n!=1:
    raise SystemExit('anchor count is not 1, refusing to patch')
open(p,'w',encoding='utf-8').write(s.replace(anchor,new))
print('patched, bytes now',len(s.replace(anchor,new)))
