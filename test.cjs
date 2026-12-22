const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const path=require("node:path");
const j=require("./model.js");
const r=j.report(14);
test("One signup, one source, full observation time",()=>{
  assert.equal(j.merchants.length,360);
  assert.equal(new Set(j.merchants.map(m=>m.id)).size,360);
  for(const m of j.merchants) {
    if(m.link!==null)assert.ok(m.ready!==null&&m.link>=m.ready);
    for(const e of m.events.filter(e=>e.live))assert.ok(m.link!==null&&e.at>=m.link);
  }
  assert.deepEqual(r.totals.map(c=>c.counts[0]/c.visits),[.06,.12]);
});
test("Seven-, fourteen- and thirty-day unique merchant totals",()=>{
  const expected=[
    [[240,120,36,12],[120,76,54,30]],
    [[240,144,72,24],[120,90,72,48]],
    [[240,180,120,54],[120,105,84,60]]];
  j.windows.forEach((d,i)=>assert.deepEqual(j.report(d).totals.map(c=>c.counts),expected[i]));
  assert.throws(()=>j.report(13),RangeError);
});
test("The price ranking flips between signup and a credited first payment",()=>{
  assert.deepEqual(r.totals.map(c=>c.cost[0]),[10,20]);
  assert.deepEqual(r.totals.map(c=>c.cost[2]),[2400/72,2400/72]);
  assert.deepEqual(r.totals.map(c=>c.cost[3]),[100,50]);
});
test("Test data, missing credit and unresolved states never activate a merchant",()=>{
  const paid={invoice:"demo",at:60,credited:61,live:true,state:"Paid"};
  const row={link:24,ready:18,events:[]};
  for(const bad of [{live:false},{credited:null},{credited:50},{at:21},{state:"In review"},{state:"Overpaid"},{state:"Underpaid"},{state:"Action required"},{state:"Pending"}]){
    assert.equal(j.firstCredit({...row,events:[{...paid,...bad}]},350),null);
  }
  assert.equal(j.firstCredit({...row,link:null,events:[paid]},350),null);
});
test("Credit at the cutoff counts, delayed credit waits, first event wins in any order",()=>{
  const cleared={live:true,at:100,credited:336,state:"Paid"};
  const row={ready:12,link:38,events:[{...cleared,credited:339},cleared,{...cleared,at:336,credited:340}]};
  assert.equal(j.firstCredit(row,335),null);
  assert.equal(j.firstCredit(row,336),336);
  assert.equal(j.firstCredit(row,350),336);
  assert.equal(j.firstCredit({...row,events:row.events.toReversed()},350),336);
});
test("Replays and second invoices cannot double the activation count",()=>{
  const replay=j.merchants.map(m=>({...m,events:[...m.events,...m.events,...m.events].reverse()}));
  assert.deepEqual(j.report(14,replay),r);
  assert.ok(j.merchants.some(m=>new Set(m.events.filter(e=>e.live&&e.state==="Paid").map(e=>e.invoice)).size>1));
});
test("Consent, active support and the 48-hour cutoff fix the audience before outcomes",()=>{
  const reasons=j.merchants.map(j.audience);
  assert.equal(reasons.filter(x=>x==="No email permission").length,10);
  assert.equal(reasons.filter(x=>x==="Support hold").length,6);
  assert.equal(reasons.filter(x=>x==="Eligible").length,80);
  const merchant={source:0,ready:48,link:null,consent:true,supportHold:false};
  assert.equal(j.audience(merchant),"Eligible");
  assert.equal(j.audience({...merchant,link:48}),"Outside segment");
  assert.equal(j.audience({...merchant,ready:49}),"Outside segment");
  assert.equal(j.audience({...merchant,source:1}),"Outside segment");
});
test("All 243 rollout scenarios replace the segment and leave observed counts intact",()=>{
  for(const [day,baseline,tie] of [[7,4,22],[14,8,32],[30,24,30]]){
    const report=j.report(day);
    assert.deepEqual([report.n,report.base,report.tie],[80,baseline,tie]);
    for(let i=0;i<=80;i++) {
      const p=j.project(report,i);
      assert.equal(p.total,report.totals[0].counts[3]-baseline+i);
      assert.equal(p.cost,2400/p.total);
      assert.equal(p.gap,i-tie);
      assert.ok(p.total<=report.totals[0].counts[1]);
    }
    assert.deepEqual(report,j.report(day));
  }
  for(const x of [-1,81,9.5,NaN])assert.throws(()=>j.project(r,x),RangeError);
});
test("CSV export reconstructs the chart at every horizon and does not leak future events",()=>{
  for(const d of j.windows){
    const rows=j.csv(d).trim().split("\r\n").slice(1).map(line=>line.split(","));
    assert.equal(rows.length,360);
    assert.equal(new Set(rows.map(x=>x[0])).size,360);
    for(const c of j.report(d).totals){
      const group=rows.filter(x=>x[1]===c.name);
      assert.deepEqual([group.length,...[2,3,4].map(k=>group.filter(x=>x[k]!=="").length)],c.counts);
      for(const x of group)assert.ok(x.slice(2,5).every(v=>!v||Number(v)<=d*24));
    }
  }
});
test("Offline build is complete and has no remote scripts, styles, forms or tracking",()=>{
  const html=readFileSync(path.join(__dirname,"index.html"),"utf8");
  assert.match(html,/data:font\/woff2;base64,/);
  assert.doesNotMatch(html,/<(form|iframe|link)\b|<script\b[^>]*src=|fetch\(|sendBeacon|XMLHttpRequest|localStorage|FONT_DATA|\/\* (STYLE|SCRIPT|MODEL) \*\//i);
  assert.match(html,/Fictional data/);
});
