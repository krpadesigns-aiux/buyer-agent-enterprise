import {orders,replay,policy,valid,money,stageLabel,decisionLabel,initialRule,type Rule,type Grant,type Record as ExecutionRecord} from './core';
export type Mode='Discover'|'Spaces'|'Jobs';
type Replay=ReturnType<typeof replay>;
export type Component=
 |{kind:'OpportunitySummary';total:number;approved:number;modified:number;rejected:number}
 |{kind:'DecisionSummary';text:string}
 |{kind:'DelegationRule';rule:Rule}
 |{kind:'HistoricalEvidence';rows:Replay}
 |{kind:'ImpactSimulation';rows:Replay}
 |{kind:'PolicyViolation';reason:string}
 |{kind:'ApprovalRequest';text:string}
 |{kind:'AuthorityStatus';authority:Grant|null}
 |{kind:'ExecutionConfirmation';record:ExecutionRecord};
export const opportunity=():Component=>({kind:'OpportunitySummary',total:orders.length,approved:orders.filter(x=>x.prior==='approved').length,modified:orders.filter(x=>x.prior==='modified').length,rejected:orders.filter(x=>x.prior==='rejected').length});
export const impact=(rule:Rule):Component=>({kind:'ImpactSimulation',rows:replay(rule)});
export type Context={mode:Mode;rule:Rule;authority:Grant|null;ledger:ExecutionRecord[];selectedOrder?:string};
export type Intent='discovery'|'explanation'|'simulation'|'evidence'|'policy'|'authority'|'intervention'|'pause'|'unsupported';
export type Response={intent:Intent;components:Component[];target?:Mode;draft?:Rule;revocationReview?:boolean;suspendReview?:boolean;recordId?:string};
export function interpret(input:string,ctx:Context):Response{
 const q=input.trim().toLowerCase();
 const out=(intent:Intent,components:Component[],extra:Partial<Response>={}):Response=>({intent,components,...extra});
 const stopWords=q.match(/^(?:(?:can|could|would) you )?(?:please )?(?:i want to )?(stop|pause|revoke|suspend|halt|cancel|disable|turn off)(?:\s+(?:all|autonomous|purchasing|purchases|buying|authority|the|agent|now|my|trial|temporarily|for now))*[.!?]?$/);
 if(stopWords){
 const a=ctx.authority,expired=!!a&&Date.now()>=a.expiry,temporary=/^(pause|suspend)$/.test(stopWords[1])||/temporarily|for now/.test(q);
 const state=!a?'none':a.status==='revoked'?'revoked':expired?'expired':a.status;
 const status:Component={kind:'AuthorityStatus',authority:a};
 const say=(text:string):Component=>({kind:'ApprovalRequest',text});
 if(state==='none'||state==='revoked'||state==='expired')return out(temporary?'pause':'intervention',[status,say(state==='none'?'No authority has been granted. There is nothing to '+(temporary?'pause.':'revoke.'):'Authority is already '+state+'. It cannot be paused or resumed.')],{target:'Jobs'});
 if(temporary)return out('pause',[status,say(state==='suspended'?'Authority is already suspended. You can resume it in Purchasing Activity.':'Suspension is temporary: you can resume until the trial expires. No authority has changed.')],{target:'Jobs',suspendReview:state==='active'});
 return out('intervention',[status,say('Revocation is permanent. To stop only for a while, ask to pause. No authority has changed.')],{target:'Jobs',revocationReview:true});
 }
 const m=q.match(/^what happens if i (?:increase|change|set|decrease) the purchase limit to \$?(\d+(?:\.\d{1,2})?)\??$/);
 if(m){const draft={...ctx.rule,perOrder:Math.round(Number(m[1])*100)};if(!valid(draft))return out('simulation',[{kind:'PolicyViolation',reason:'Proposed limit exceeds policy or cumulative allowance.'}]);return out('simulation',[{kind:'DelegationRule',rule:draft},impact(draft),{kind:'ApprovalRequest',text:'Preview only. Use in draft to apply; active authority is unchanged.'}],{draft,target:'Spaces'});}
 if(/^which purchasing decisions am i repeatedly approving\??$/.test(q))return out('discovery',[opportunity(),{kind:'HistoricalEvidence',rows:replay(ctx.rule).filter(x=>x.prior==='approved')}],{target:'Discover'});
 if(/^why are you recommending additional autonomy\??$/.test(q))return out('explanation',[opportunity(),impact(ctx.rule),{kind:'DecisionSummary',text:'Repeated approvals suggest a review opportunity, not evidence of safety.'}],{target:'Spaces'});
 if(/^show me orders that were previously rejected but would become autonomous[.!?]?$/.test(q))return out('evidence',[{kind:'HistoricalEvidence',rows:replay(ctx.rule).filter(x=>x.prior==='rejected'&&x.decision==='ACT')}],{target:'Spaces'});
 if(/^why was this (?:purchase|order) (?:blocked|rejected|escalated|modified)\??$/.test(q)){if(ctx.mode==='Spaces'){const row=replay(ctx.rule).find(x=>x.id===ctx.selectedOrder);return out('policy',row?[{kind:'HistoricalEvidence',rows:[row]},{kind:'DecisionSummary',text:'Original human reason: '+row.reason+'. Replay: '+row.replayReason}]:[{kind:'DecisionSummary',text:'Select a historical purchase order first.'}],{target:'Spaces'});}const rec=ctx.selectedOrder?ctx.ledger.find(x=>x.id===ctx.selectedOrder):[...ctx.ledger].reverse().find(x=>x.state==='blocked'||x.state==='escalated');return out('policy',rec?[rec.state==='blocked'||rec.state==='escalated'?{kind:'PolicyViolation',reason:rec.id+': '+rec.reason}:{kind:'DecisionSummary',text:rec.id+': '+rec.reason},{kind:'DecisionSummary',text:'Recorded state: '+stageLabel(rec.state)}]:[{kind:'DecisionSummary',text:'No blocked or escalated purchase in the current job. Select a transaction or simulate an exception first.'}],{target:'Jobs',recordId:rec?.id});}
 if(/^what are you currently authorized to purchase\??$/.test(q))return out('authority',[{kind:'AuthorityStatus',authority:ctx.authority},...ctx.ledger.filter(x=>x.state==='confirmed').slice(-1).map(record=>({kind:'ExecutionConfirmation' as const,record}))],{target:'Jobs'});
 return out('unsupported',[{kind:'DecisionSummary',text:'This prototype supports seven predefined business intents. No general-purpose LLM is connected. No action was taken.'}]);
}
// Answers about authority or the ledger are recomputed; rule previews and history stay as snapshots.
export const isLiveAnswer=(intent:Intent,mode:Mode)=>intent==='authority'||intent==='intervention'||intent==='pause'||(intent==='policy'&&mode!=='Spaces');
export const modeLabels:Record<Mode,string>={Discover:'Overview',Spaces:'Autonomy Review',Jobs:'Purchasing Activity'};
export const supportedPrompts=['Which purchasing decisions am I repeatedly approving?','Why are you recommending additional autonomy?','What happens if I increase the purchase limit to $750?','Show me orders that were previously rejected but would become autonomous.','Why was this purchase blocked?','What are you currently authorized to purchase?','I want to stop autonomous purchasing.'];
// Boundary validation for deterministic composition; external model payloads are not accepted.
export function isComponent(x:unknown):x is Component{
 if(!x||typeof x!=='object')return false;const c=x as Component;
 switch(c.kind){
 case 'OpportunitySummary':return [c.total,c.approved,c.modified,c.rejected].every(n=>Number.isSafeInteger(n)&&n>=0)&&c.approved+c.modified+c.rejected===c.total;
 case 'DecisionSummary':case 'ApprovalRequest':return typeof c.text==='string';
 case 'PolicyViolation':return typeof c.reason==='string';
 case 'DelegationRule':return !!c.rule&&Array.isArray(c.rule.suppliers)&&Array.isArray(c.rule.categories)&&valid(c.rule);
 case 'HistoricalEvidence':case 'ImpactSimulation':return Array.isArray(c.rows)&&c.rows.every(r=>r&&typeof r.id==='string'&&Number.isSafeInteger(r.cents)&&['ACT','ASK','STOP'].includes(r.decision)&&typeof r.risk==='boolean');
 case 'AuthorityStatus':return c.authority===null||!!c.authority&&!!c.authority.rule&&valid(c.authority.rule)&&['active','suspended','revoked'].includes(c.authority.status)&&Number.isFinite(c.authority.expiry)&&Number.isSafeInteger(c.authority.spent);
 case 'ExecutionConfirmation':return !!c.record&&c.record.state==='confirmed'&&typeof c.record.confirmation==='string'&&c.record.confirmation.length>0;
 default:return false;
 }
}
