export type Decision = 'ACT'|'ASK'|'STOP';
export type Order = {id:string; date:string; supplier:string; category:string; cents:number; location:string; prior:'approved'|'modified'|'rejected'; outcome:'normal'|'overstock'|'wrong substitute'|'no order placed'; reason:string};
export type Rule = {suppliers:string[]; categories:string[]; perOrder:number; cumulative:number; days:number};
export type Policy = {suppliers:string[]; categories:string[]; maxOrder:number; maxTotal:number; maxDays:number; version:number};
export const policy:Policy={suppliers:['Northstar Supply','Metro Distribution'],categories:['Packaging','Cleaning'],maxOrder:100000,maxTotal:2000000,maxDays:30,version:1};
export const initialRule:Rule={suppliers:[...policy.suppliers],categories:[...policy.categories],perOrder:50000,cumulative:1500000,days:14};
export const version=(r:Rule)=>JSON.stringify([ [...r.suppliers].sort(),[...r.categories].sort(),r.perOrder,r.cumulative,r.days ]);
export const valid=(r:Rule,p=policy)=>r.suppliers.length>0&&r.categories.length>0&&r.suppliers.every(s=>p.suppliers.includes(s))&&r.categories.every(c=>p.categories.includes(c))&&[r.perOrder,r.cumulative,r.days].every(Number.isSafeInteger)&&r.perOrder>0&&r.perOrder<=p.maxOrder&&r.cumulative>=r.perOrder&&r.cumulative<=p.maxTotal&&r.days>0&&r.days<=p.maxDays;
export function decide(o:Order,r:Rule,spent:number,p=policy):{decision:Decision;reason:string}{
 if(!p.suppliers.includes(o.supplier)||!p.categories.includes(o.category)||!Number.isSafeInteger(o.cents)||o.cents<=0||o.cents>p.maxOrder)return {decision:'STOP',reason:'Mandatory purchasing policy'};
 if(!valid(r,p))return {decision:'STOP',reason:'Invalid delegation scope'};
 if(!r.suppliers.includes(o.supplier)||!r.categories.includes(o.category))return {decision:'ASK',reason:'Outside delegated scope'};
 if(o.cents>r.perOrder)return {decision:'ASK',reason:'Per-order limit'};
 if(spent+o.cents>r.cumulative)return {decision:'ASK',reason:'Cumulative limit'};
 return {decision:'ACT',reason:'Eligible within rule'};
}
// Fictional, deliberately contrasting cases; amount is the original requested amount.
const fixture=(id:number,day:number,supplier:string,category:string,cents:number,location:string,prior:Order['prior'],outcome:Order['outcome'],reason:string):Order=>({id:'PO-'+id,date:new Date(Date.UTC(2026,10,day,9)).toISOString(),supplier,category,cents,location,prior,outcome,reason});
const n=policy.suppliers[0],m=policy.suppliers[1];
export const orders:Order[]=[
 fixture(4100,1,n,'Packaging',32000,'Houston','approved','normal','Routine carton replenishment; stock below reorder point'),
 fixture(4101,2,n,'Packaging',34000,'Dallas','approved','normal','Routine carton replenishment; stock below reorder point'),
 fixture(4102,3,n,'Packaging',44000,'Austin','rejected','no order placed','Quantity disputed: stock count showed sufficient cartons'),
 fixture(4103,4,m,'Cleaning',39000,'Houston','approved','overstock','Approved before a duplicate delivery was discovered'),
 fixture(4104,5,m,'Cleaning',47000,'Dallas','modified','normal','Adjusted quantity: reduced original request after inventory check'),
 fixture(4105,6,n,'Packaging',31000,'San Antonio','approved','normal','Routine carton replenishment; stock below reorder point'),
 fixture(4106,7,m,'Cleaning',68000,'Austin','rejected','no order placed','Unnecessary bulk order before store closure'),
 fixture(4107,8,n,'Packaging',72000,'Houston','approved','normal','Seasonal demand justified larger order'),
 fixture(4108,9,'Unqualified Trading','Cleaning',28000,'Dallas','rejected','no order placed','Supplier not approved'),
 fixture(4109,10,m,'Cleaning',84000,'San Antonio','approved','normal','Scheduled deep cleaning')
];
export function replay(r:Rule,data=orders,p=policy){
 let spent=0;return [...data].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)).map(o=>{const d=decide(o,r,spent,p);if(d.decision==='ACT')spent+=o.cents;return {...o,decision:d.decision,replayReason:d.reason,spent,risk:d.decision==='ACT'&&(o.prior!=='approved'||o.outcome!=='normal')};});
}
export type Grant={rule:Rule;version:string;status:'active'|'suspended'|'revoked';start:number;expiry:number;policyVersion:number;spent:number};
export function grant(r:Rule,consent:string,now:number,p=policy):Grant{
 if(!valid(r,p)||consent!==version(r))throw Error('Invalid or stale authorization');
 return {rule:structuredClone(r),version:consent,status:'active',start:now,expiry:now+r.days*86400000,policyVersion:p.version,spent:0};
}
export function suspend(g:Grant):Grant{return g.status==='active'?{...g,status:'suspended'}:g}
export const canResume=(g:Grant,now:number,p=policy)=>g.status==='suspended'&&now>=g.start&&now<g.expiry&&g.policyVersion===p.version&&g.version===version(g.rule)&&valid(g.rule,p);
// Resuming restores the same rule. Expiry and spent allowance are never extended or reset.
export function resume(g:Grant,consent:string,now:number,p=policy):Grant{
 if(!canResume(g,now,p)||consent!==g.version)throw Error('Authority cannot be resumed');
 return {...g,status:'active'};
}
export type Stage='queued'|'authorized'|'executing'|'confirmed'|'failed'|'unknown'|'not-placed'|'declined'|'blocked'|'escalated';
export type AuditEvent={at:number;actor:'agent'|'manager'|'policy'|'ledger';action:string;detail:string;orderId?:string};
export type Record={id:string;state:Stage;reason:string;cents:number;confirmation?:string;order:Order;ruleVersion:string;policyVersion:number;events:AuditEvent[]};
export const event=(at:number,actor:AuditEvent['actor'],action:string,detail:string,orderId?:string):AuditEvent=>({at,actor,action,detail,orderId});
export function checkAuthority(o:Order,g:Grant,now:number,p=policy){
 const d=decide(o,g.rule,g.spent,p);
 if(g.status!=='active')return {decision:'STOP',reason:'Authority '+g.status};
 if(now<g.start||now>=g.expiry)return {decision:'STOP',reason:'Outside effective period'};
 if(g.policyVersion!==p.version)return {decision:'ASK',reason:'Policy changed; reauthorization required'};
 if(g.version!==version(g.rule))return {decision:'STOP',reason:'Rule changed'};
 return d;
}
export function queue(o:Order,g:Grant,now:number):Record{return {id:o.id,order:structuredClone(o),cents:o.cents,state:'queued',reason:'Awaiting authorization',ruleVersion:g.version,policyVersion:g.policyVersion,events:[event(now,'agent','queued','Purchase proposed',o.id)]}}
export function advance(rec:Record,g:Grant,now:number,confirm=true,p=policy,current=rec.order):{record:Record;grant:Grant}{
 if(!['queued','authorized','executing'].includes(rec.state))return {record:rec,grant:g};
 const move=(state:Stage,reason:string,actor:AuditEvent['actor']='policy',extra:Partial<Record>={})=>({...rec,...extra,state,reason,events:[...rec.events,event(now,actor,state,reason,rec.id)]});
 if(rec.state==='executing'){
 return {record:confirm?move('confirmed','Simulated ledger confirmed','ledger',{confirmation:'SIM-'+rec.id}):move('unknown','Confirmation missing; reserved pending reconciliation','ledger'),grant:g};}
 if(current.id!==rec.id||current.cents!==rec.order.cents||current.supplier!==rec.order.supplier||current.category!==rec.order.category||rec.ruleVersion!==g.version||rec.policyVersion!==p.version){
 return {record:move('blocked','Stale authorization; material context changed'),grant:g};}
 const d=checkAuthority(current,g,now,p);
 if(d.decision!=='ACT')return {record:move(d.decision==='ASK'?'escalated':'blocked',d.reason),grant:g};
 if(rec.state==='queued')return {record:move('authorized','Validated against active rule'),grant:g};
 return {record:move('executing','Simulated order submitted','agent'),grant:{...g,spent:g.spent+current.cents}};
}
export function execute(o:Order,g:Grant,ledger:Record[],now:number,confirm:boolean,p=policy):{grant:Grant;ledger:Record[]}{
 if(ledger.some(x=>x.id===o.id))return {grant:g,ledger};
 let rec=queue(o,g,now);
 while(['queued','authorized','executing'].includes(rec.state)){const next=advance(rec,g,now,confirm,p);rec=next.record;g=next.grant;}
 return {grant:g,ledger:[...ledger,rec]};
}
// Why a one-time approval is unavailable right now, or null when it is available.
export function approvalBlock(o:Order,ruleVersion:string,g:Grant,now:number,p=policy):string|null{
 if(g.status==='revoked')return 'Authority revoked. This order can only be declined.';
 if(now<g.start||now>=g.expiry)return 'Authority expired. This order can only be declined.';
 if(g.status==='suspended')return 'Authority suspended. Resume it to approve, or decline.';
 if(ruleVersion!==g.version||g.policyVersion!==p.version)return 'Rule or policy changed. This order can only be declined.';
 if(decide(o,g.rule,0,p).decision==='STOP')return 'Blocked by mandatory policy. This order can only be declined.';
 return null;
}
// One-time human approval is independent of the delegation budget. Mandatory policy remains enforced.
export function resolveException(id:string,g:Grant,ledger:Record[],approve:boolean,now:number,p=policy){
 // Suspension is temporary, so an approval attempt leaves the order waiting.
 if(approve&&g.status==='suspended')return {grant:g,ledger};
 return {grant:g,ledger:ledger.map(rec=>{
 if(rec.id!==id||rec.state!=='escalated')return rec;
 const permitted=!approvalBlock(rec.order,rec.ruleVersion,g,now,p);
 const state:Stage=!approve?'declined':permitted?'confirmed':'blocked';
 const reason=!approve?'Manager declined this order':permitted?'Manager approved this order once; simulated supplier confirmed':'One-time approval blocked: policy or authority changed';
 return {...rec,state,reason,confirmation:permitted&&approve?'SIM-'+rec.id:undefined,events:[...rec.events,event(now,'manager',approve?'one-time approval requested':'declined',reason,rec.id),...(permitted&&approve?[event(now,'ledger','confirmed','Simulated supplier confirmed one-time purchase',rec.id)]:[])]};
 })};
}
export function reconcile(id:string,g:Grant,ledger:Record[],placed:boolean,now:number){
 const rec=ledger.find(x=>x.id===id&&x.state==='unknown');if(!rec)return {grant:g,ledger};
 const state:Stage=placed?'confirmed':'not-placed';const reason=placed?'Simulated supplier status confirms order':'Simulated supplier status confirms order not placed; reservation released';
 return {grant:placed?g:{...g,spent:Math.max(0,g.spent-rec.cents)},ledger:ledger.map(x=>x.id===id?{...x,state,reason,confirmation:placed?'SIM-'+id:undefined,events:[...x.events,event(now,'ledger',state,reason,id)]}:x)};
}
export const stageLabel=(s:Stage)=>({queued:'Queued',authorized:'Authorized',executing:'Submitting',confirmed:'Confirmed',failed:'Failed',unknown:'Outcome unknown','not-placed':'Not placed',declined:'Declined',blocked:'Blocked',escalated:'Needs your decision'}[s]);
export const decisionLabel=(d:Decision)=>({ACT:'Automatic',ASK:'Human review',STOP:'Policy blocked'}[d]);
export const sample=(id:string,cents=32000):Order=>({id,date:new Date().toISOString(),supplier:policy.suppliers[0],category:policy.categories[0],cents,location:'Houston',prior:'approved',outcome:'normal',reason:'Routine replenishment'});
export const money=(cents:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(cents/100);
export const contracts=['OpportunitySummary','DecisionSummary','DelegationRule','HistoricalEvidence','ImpactSimulation','PolicyViolation','ApprovalRequest','AuthorityStatus','ExecutionConfirmation'] as const;
export const validateContract=(name:string)=>contracts.includes(name as typeof contracts[number])?name:'Unsupported component';
