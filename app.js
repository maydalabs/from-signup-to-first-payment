(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const J = Journey;
  const money = value => value===null ? "—" : "$"+value.toLocaleString("en-US",{minimumFractionDigits:Number.isInteger(value)?0:2,maximumFractionDigits:2});
  const pct = (a,b) => (100*a/b).toLocaleString("en-US",{maximumFractionDigits:1})+"%";
  const icon = name=>'<svg class="i" aria-hidden="true"><use href="#'+name+'"/></svg>';
  const source = (link,text)=>'<a href="'+link+'" target="_blank" rel="noopener noreferrer">'+text+' ↗</a>';
  let r=J.report(14), stage=3;
  const bases=[54,161];
  const labels=["Cost per signup","Cost per ready account","Cost per link creator","Cost per paid merchant"];
  const names=["signups","ready accounts","link creators","paid merchants"];
  const buttons=J.steps.map((label,s)=>{
    const b=document.createElement("button");
    b.type="button";b.className="step";
    b.innerHTML='<span class="lbl">'+label+'</span><span class="points"></span>';
    b.addEventListener("click",()=>choose(s));
    $("steps").append(b);
    return b;
  });
  // Keep one y scale across sources, milestones and observation windows.
  // Each contour follows a constant quantile within the shrinking band.
  const height=n=>n*.39;
  function ribbon(c,i) {
    const color=i?"#f47e2b":"#6048ee";
    const y=(j,f)=>bases[i]+height(c.counts[j])*f;
    function curve(f,reverse=false) {
      const order=reverse?[3,2,1,0]:[0,1,2,3];
      let line=(reverse?" L":"M")+(order[0]*220)+","+y(order[0],f);
      for(let j=1;j<4;j++){
        const a=order[j-1],b=order[j],mid=(a+b)*110;
        line+=" C"+mid+","+y(a,f)+" "+mid+","+y(b,f)+" "+b*220+","+y(b,f);
      }
      return line;
    }
    let svg='<defs><linearGradient id="tone'+i+'" x1="0" x2="1" y1="0" y2="0"><stop stop-color="'+color+'" stop-opacity=".17"/><stop offset="1" stop-color="'+color+'" stop-opacity=".44"/></linearGradient></defs>';
    svg+='<path fill="url(#tone'+i+')" d="'+curve(-.5)+curve(.5,true)+'Z"/>';
    for(let k=0;k<=10;k++){
      svg+='<path d="'+curve(k/10-.5)+'" fill="none" stroke="'+color+'" stroke-width="1.05" stroke-opacity="'+((k===0||k===10) ? .85 : .38)+'" vector-effect="non-scaling-stroke"/>';
    }
    return svg;
  }
  function choose(s) {
    stage=s;
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===s)));
    const [a,b]=r.totals;
    const na=a.counts[s],nb=b.counts[s];
    let expl;
    if(s===3) expl="<strong>"+pct(na,a.counts[0])+"</strong> of paid social signups got paid, compared with <strong>"+pct(nb,b.counts[0])+"</strong> of creator referrals.";
    if(s===2) expl="By day "+r.days+", "+pct(na,a.counts[1])+" of ready social accounts and "+pct(nb,b.counts[1])+" of ready referrals had made a live link.";
    if(s===1) expl="Of those who signed up, "+pct(na,a.counts[0])+" from paid social and "+pct(nb,b.counts[0])+" from creators completed account setup.";
    if(s===0) expl="It brought in twice as many signups, though only "+pct(na,a.visits)+" of visitors signed up versus "+pct(nb,b.visits)+" for creators.";
    const top=na===nb?"Both channels tie.":(na>nb?"Paid social leads.":"Creators lead.");
    const price=c=>'<div class="price flex"><span><i class="dot '+c.key+'"></i>'+c.name+'</span><b>'+money(c.cost[s])+'</b></div>';
    $("result").innerHTML='<div class="micro">Day '+r.days+' &nbsp; / &nbsp; '+(s===3?'Activation':J.steps[s])+'</div><h2>'+labels[s]+'</h2>'+price(a)+price(b)+'<p><strong>'+top+'</strong> '+expl+'</p>';
    $("flip").firstElementChild.textContent=stage===3?"Compare signup costs":"See who got paid";
  }
  function project() {
    const val=Number($("target").value), p=J.project(r,val);
    $("targetValue").textContent=val;
    $("target").setAttribute("aria-valuetext",val+" of "+r.n+" merchants paid by day "+r.days);
    $("target").style.setProperty("--p",pct(val,r.n));
    const result=p.gap===0?"That matches creators.":p.gap<0?Math.abs(p.gap)+" more needed to match creators.":"That beats creators by "+p.gap+".";
    $("projection").innerHTML="<strong>"+p.total+" paid · "+money(p.cost)+" each</strong><p>Paid social projection. "+result+"</p>";
  }
  function initial(){
    $("target").value=r.base+Math.round((r.tie-r.base)/2);
    project();
  }
  function render(days) {
    r=J.report(days);
    document.querySelectorAll("[data-day]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.day)===days)));
    $("flow").innerHTML=r.totals.map(ribbon).join("");
    buttons.forEach((b,j)=>{
      b.querySelector(".points").innerHTML=r.totals.map((c,i)=>{
        const num=c.counts[j];
        return '<span class="point '+c.key+'" style="top:'+pct(bases[i],212)+';height:'+pct(height(num),212)+'"><em>'+num+'</em></span>';
      }).join("");
      b.setAttribute("aria-label",J.steps[j]+". "+r.totals.map(c=>c.name+" "+c.counts[j]+", "+money(c.cost[j])+" each").join(". "));
    });
    choose(stage);
    $("baseline").innerHTML="Without the guide, <strong>"+r.base+" of "+r.n+"</strong> got paid by day "+days+". Try a different outcome for those same merchants.";
    $("tie").textContent="Match creators at "+r.tie;
    $("target").max=r.n;
    initial();
  }
  function dataView(){
    const [a,b]=r.totals;
    const row=(title,x,y)=>'<tr><th scope="row">'+title+'</th><td>'+x+'</td><td>'+y+'</td></tr>';
    let tr=row("Spend (USD)",money(a.spend),money(b.spend))+row("Unique visitors","4,000","1,000");
    J.steps.forEach((label,j)=>{
      tr+=row(label,a.counts[j],b.counts[j]);
      if(j===0)tr+=row("Visit → signup",pct(a.counts[0],a.visits),pct(b.counts[0],b.visits));
    });
    tr+=row("Signup → paid",pct(a.counts[3],a.counts[0]),pct(b.counts[3],b.counts[0]))+row("Cost per paid merchant",money(a.cost[3]),money(b.cost[3]));
    return '<p>All 360 fictional merchants have a full '+r.days+' days of observation. Each column follows one acquisition source.</p><table><thead><tr><th>Stage</th><th>Paid social</th><th>Creators</th></tr></thead><tbody>'+tr+'</tbody></table><p><strong>Read the drop.</strong> '+(a.counts[1]-a.counts[2])+' paid social merchants finished setup without creating a payment link. Another '+(a.counts[2]-a.counts[3])+' made a link but had no credited payment by day '+r.days+'. We can’t tell how many customers saw those links.</p><button class="btn ink" id="download">'+icon("down")+'Download cohort CSV</button><small>Fictional merchant records through day '+r.days+'. Times are hours after signup. Blanks mean the stage was not reached within this window. Visits and spend are separate campaign inputs.</small><button class="plain" data-open="methods">How the counts work '+icon("arrow")+'</button>';
  }
  function methodView(){
    return '<p>This independent simulation uses <strong>fictional acquisition data</strong> and public EukaPay documentation. No customer records, funds or live accounts are involved.</p>'+
    '<h3>One merchant, one channel</h3><p>Each cohort spent $2,400 in USD including placement fees. The model assigns one first-touch source to each merchant and gives everyone the full observation window. Paid social drew 4,000 unique visitors. Creators drew 1,000. Visitor totals are fixed inputs.</p>'+
    '<h3>What counts</h3><ol><li><strong>Signup.</strong> A new merchant account.</li><li><strong>Account ready.</strong> This example assumes completed business verification and bank setup for merchants receiving bank payouts.</li><li><strong>Link created.</strong> The first live payment link. A merchant still needs to share it.</li><li><strong>First payment.</strong> A live invoice marked Paid and credited to the merchant balance by the cutoff. A later bank payout is separate.</li></ol>'+
    '<p>Test payments, duplicate notifications, repeat invoices and unresolved payments add no extra activations. A reviewed payment only counts once cleared and credited. Band thickness represents unique merchants on one scale. The active stage determines the cost denominator.</p>'+
    '<h3>Decision rule</h3><p>Divide channel spend by unique merchants reaching each step. I would test more creator traffic in a small second cohort, then compare repeat payments, refunds and net revenue before scaling. A lower first-payment cost alone cannot establish profit or incremental impact.</p>'+
    '<h3>Product references</h3><ul><li>'+source("https://support.eukapay.com/sign-up-eukapay-account","Business signup")+' and '+source("https://support.eukapay.com/connect-bank-account","bank setup")+'</li><li>'+source("https://support.eukapay.com/use-payment-links","Creating payment links")+' and '+source("https://eukapay.com/blog/pay-by-link","sharing them")+'</li><li>'+source("https://eukapay.com/legal/terms","Invoice completion and settlement")+' and '+source("https://docs.eukapay.com/docs/webhooks","payment events")+'</li></ul><p>These sources describe product behavior. The channels, costs, counts and experiment design are my own assumptions.</p><button class="btn ink" data-open="counts">View numbers '+icon("arrow")+'</button>';
  }
  function planView() {
    return '<h3>At hour 48</h3><p>Of 240 paid social signups, 96 had completed setup without creating a link. Ten had no email permission and six had open support issues. That leaves <strong>80 eligible merchants</strong>. Eligibility uses only information available at that point.</p>'+
      '<h3>What I would send</h3><p>Randomly assign eligible merchants equally to the existing onboarding flow or that flow plus one payment-link guide. Recheck eligibility before sending. Suppress the guide after a link is created, consent changes, a payment goes into review or a support issue opens. Keep everyone in their assigned group for analysis.</p>'+
      '<h3>How I would decide</h3><p>Set day 14 as the primary cutoff before launch. Measure the share with a first credited payment in each group, including merchants who never open the email. Track unsubscribes, support requests and refunds. Use day 7 and day 30 to distinguish faster action from lasting lift.</p>'+
      '<p>Use the first 80 as a pilot. Estimate the sample needed for a meaningful lift, then run fresh cohorts before drawing a conclusion. Read the estimate with an uncertainty interval and check the guardrails before rollout.</p>'+
      '<h3>Scenario math · day '+r.days+'</h3><p>The slider models full rollout to the same 80 merchants. Replace the '+r.base+' baseline payers in this segment and keep the other '+r.outside+' payers fixed. To match creators, the segment needs <strong>'+r.tie+' of 80 ('+pct(r.tie,r.n)+')</strong>. Spend is fixed and the guide has no added cost in this model. These are hypothetical outcomes.</p><button class="btn ink" data-open="preview">'+icon("mail")+'Preview the email</button>';
  }
  function preview() {
    return '<div class="email"><div class="eyebrow">Sample email · Hour 48</div><h3>Have a customer ready to pay in Bitcoin?</h3><p>Hi there,</p><p>You can send a payment request without adding a checkout to your website.</p><p>Open <strong>Quick Actions</strong> in your dashboard and choose <strong>Payment Link</strong>. Enter the amount for an order, create the link and share it with your customer in the conversation you already have open.</p><p>Once they pay, check the transaction in your dashboard. Look for <strong>Paid</strong> and the credit to your balance before you fulfill the order.</p><span class="cta">Create a payment link →</span><small>Example only · No active link or email delivery</small></div><h3>Why this message?</h3><p>It gives the merchant one concrete use for a link. I would measure success by credited first payments and watch support volume for signs of confusion.</p><button class="plain" data-open="plan">Read the test plan '+icon("arrow")+'</button>';
  }
  function brief(){
    return '<div class="eyebrow">Internal memo · Fictional campaigns</div>'+
      '<h3>One more placement. No budget increase.</h3><p>At $10 per signup, paid social looked twice as efficient as creators. Fourteen days later it cost $100 to acquire a merchant who received a payment. Creators did it for $50.</p>'+
      '<p>Both groups reached 72 merchants with a payment link. The gap opened after that. Did the merchant share the link? Did a customer open it? Was an invoice still under review? The current data cannot tell us.</p>'+
      '<h3>What I would do with the next $600</h3><p>Move $600 of the next social allocation into a second, capped creator test. Choose someone who teaches merchants how to invoice customers. Give them one campaign link and count each new merchant once. At $600, <strong>12 new merchants</strong> would need to receive a first payment by day 14 to match the first creator cohort’s cost.</p>'+
      '<p>Track link opens, invoice creation, credit and unresolved cases separately. Review repeat payments, refunds and net revenue at day 30 before expanding. The first two cohorts describe behavior. They do not establish that a creator caused the difference.</p>'+
      '<h3>Draft for a merchant newsletter</h3><div class="email"><strong>Your customer asked to pay in Bitcoin. Now what?</strong><p>You agreed on the price by email. You can send a payment link in that same thread. Create one for the order, share it with your customer and check the invoice in your dashboard. When the invoice says Paid and the balance shows the credit, you can mark the order paid in your records.</p><p>Keep the order reference handy. When the money reaches your bank later, you’ll have a way to match the payout to the sale.</p></div>'+
      '<small>Example allocation and messaging for discussion. No campaign has run.</small><button class="plain" data-open="plan">See the separate onboarding test '+icon("arrow")+'</button>';
  }
  function openView(type) {
    const cases={brief:["Campaign brief · Day 14",brief],counts:["Day "+r.days+" · Campaign numbers",dataView],methods:["Method & data",methodView],preview:["Onboarding email",preview],plan:["Test plan",planView]};
    const [title,body]=cases[type];
    $("modal-title").textContent=title;
    $("detail").innerHTML=body();
    if(!$("modal").open) $("modal").showModal();
    $("modal").scrollTop=0;
    document.querySelector(".close").focus();
  }
  function saveCSV(){
    const a=document.createElement("a");
    const url=URL.createObjectURL(new Blob([J.csv(r.days)],{type:"text/csv;charset=utf-8"}));
    a.href=url;a.download="fictional-merchants-day-"+r.days+".csv";document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  document.addEventListener("click",e=>{
    const button=e.target.closest("button");
    if(!button)return;
    if(button.dataset.open)openView(button.dataset.open);
    if(button.dataset.day && Number(button.dataset.day)!==r.days)render(Number(button.dataset.day));
    if(button.id==="download")saveCSV();
  });
  $("arcs").innerHTML=Array.from({length:19},(_,i)=>'<circle cx="156" cy="-22" r="'+(36+i*5.5)+'" stroke="#ada0ff" fill="none" opacity="'+(.34-i/60)+'"/>').join("");
  $("flip").onclick=()=>choose(stage===3?0:3);
  $("target").oninput=project;
  $("reset").onclick=initial;
  $("tie").onclick=()=>{$("target").value=r.tie;project()};
  document.querySelector(".close").onclick=()=>$("modal").close();
  $("modal").onclick=e=>{if(e.target===$("modal")){
    const b=e.target.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();
  }};
  render(14);
})();
