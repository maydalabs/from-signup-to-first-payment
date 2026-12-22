/* Independent fictional cohorts. All times are hours since signup. */
const Journey = (() => {
  "use strict";
  const channels = [
    { name: "Paid social", key: "social", spend: 2400, visits: 4000 },
    { name: "Creator referrals", key: "creator", spend: 2400, visits: 1000 }
  ];
  const windows = [7, 14, 30];
  const steps = ["Signup", "Account ready", "Link created", "First payment"];
  // Each group has cumulative counts at days 7, 14, 30. Separate the
  // pre-specified social audience so future outcomes cannot select it.
  const groups = [
    { source:0, n:80, ready:[80,80,80], links:[12,24,44], paid:[4,8,24], earlyReady:80 },
    { source:0, n:16, ready:[16,16,16], links:[0,0,4], paid:[0,0,0], earlyReady:16, blocked:true },
    { source:0, n:144, ready:[24,48,84], links:[24,48,72], paid:[8,16,30], earlyReady:12, earlyLink:12 },
    { source:1, n:120, ready:[76,90,105], links:[54,72,84], paid:[30,48,60], earlyReady:32, earlyLink:18 }
  ];
  function eventHour(i, counts, hours) {
    const bucket = counts.findIndex(c => i < c);
    return bucket === -1 ? null : hours[bucket] + (i % 9);
  }
  function buildMerchants() {
    const rows = [];
    for (const g of groups) {
      for(let i=0; i<g.n; i++) {
        const id = (g.source ? "C" : "S") + String(rows.length+1).padStart(3,"0");
        const ready = i<g.earlyReady ? 19+i%9 : eventHour(i,g.ready,[58,180,380]);
        const link = i<(g.earlyLink||0) ? 34+i%9 : eventHour(i,g.links,[84,205,416]);
        const paid = eventHour(i,g.paid,[111,252,510]);
        const events = [];
        if (paid!==null) {
          const win = { invoice:id+"-A", live:true, state:"Paid", at:paid, credited:paid };
          events.push(win);
          if(i%4===0) events.push({...win}); // Duplicate delivery
          if(i%6===0) events.push({...win,invoice:id+"-B",at:paid+20,credited:paid+20});
          if(i%3===0) events.push({invoice:win.invoice,live:true,state:"In review",at:paid-2,credited:null});
        } else if(link!==null) {
          const states = ["In review","Underpaid","Pending","Action required","Expired"];
          events.push({invoice:id+"-A",live:true,state:states[i%states.length],at:link+3,credited:null});
        }
        if(i%5===0) events.push({invoice:id+"-TEST",live:false,state:"Paid",at:12,credited:12});
        rows.push({id, source:g.source, ready, link, events,
          consent:!g.blocked || i>=10, supportHold:Boolean(g.blocked && i>=10)});
      }
    }
    return rows;
  }
  const merchants=buildMerchants();
  const seen=(hour,by)=>Number.isFinite(hour) && hour>=0 && hour<=by;
  function firstCredit(row,by) {
    if(!seen(row.ready,by)||!seen(row.link,by)||row.ready>row.link) return null;
    const eligible = row.events.filter(e=> e.live===true && e.state==="Paid" &&
      seen(e.at,by) && e.at>=row.link && seen(e.credited,by) && e.credited>=e.at);
    return eligible.length ? Math.min(...eligible.map(e=>e.credited)) : null;
  }
  function audience(row) {
    if(row.source!==0 || !seen(row.ready,48) || seen(row.link,48)) return "Outside segment";
    if(!row.consent) return "No email permission";
    if(row.supportHold) return "Support hold";
    return "Eligible";
  }
  function report(days, rows=merchants) {
    if(!windows.includes(days)) throw new RangeError("Unsupported window");
    const cutoff=days*24;
    const totals=channels.map((channel,source)=>{
      const cohort=rows.filter(m=>m.source===source);
      const counts=[cohort.length,cohort.filter(m=>seen(m.ready,cutoff)).length,
        cohort.filter(m=>seen(m.ready,cutoff)&&seen(m.link,cutoff)&&m.ready<=m.link).length,
        cohort.filter(m=>firstCredit(m,cutoff)!==null).length];
      return {...channel,counts,cost:counts.map(n=>n?channel.spend/n:null)};
    });
    const segment=rows.filter(m=>audience(m)==="Eligible");
    const base=segment.filter(m=>firstCredit(m,cutoff)!==null).length;
    const outside=totals[0].counts[3]-base;
    const tie=totals[1].counts[3]-outside; // Both budgets are equal.
    return {days,totals,n:segment.length,base,outside,tie};
  }
  function project(r,converts) {
    if(!Number.isInteger(converts)||converts<0||converts>r.n) throw new RangeError("Outside audience");
    const total=r.outside+converts;
    return {total, delta:converts-r.base,cost:total?r.totals[0].spend/total:null,
      gap:total-r.totals[1].counts[3]};
  }
  function csv(days) {
    const r=report(days);
    const lines=["merchant,source,ready_hour,link_hour,first_paid_and_credited_hour,segment_at_48h"];
    for(const m of merchants) {
      const by=days*24;
      lines.push([m.id,r.totals[m.source].name,seen(m.ready,by)?m.ready:"",
        seen(m.link,by)?m.link:"",firstCredit(m,by)??"",audience(m)].join(","));
    }
    return lines.join("\r\n")+"\r\n";
  }
  return {channels,steps,windows,merchants,firstCredit,audience,report,project,csv};
})();
if(typeof module!=="undefined") module.exports=Journey;
