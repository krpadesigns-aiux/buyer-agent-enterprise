import {Button,Title,Text,MessageStrip,ObjectStatus,Table,TableHeaderRow,TableHeaderCell,TableRow,TableCell} from '@ui5/webcomponents-react';
import {isComponent,type Component} from './composition';
import {money,decisionLabel,initialRule,replay} from './core';
const plural=(n:number,one:string,many:string)=>n+' '+(n===1?one:many);
const capital=(s:string)=>s[0].toUpperCase()+s.slice(1);

// Item 8: business-language explanation for each risk flag
function riskRationale(prior:string,outcome:string):string{
 if(outcome==='overstock')return 'Prior overstock';
 if(outcome==='wrong substitute')return 'Prior wrong substitution';
 if(prior==='rejected')return 'Previously rejected';
 if(prior==='modified')return 'Prior manual adjustment';
 return 'Prior adverse outcome';
}

export function compareWithStart(rows:ReturnType<typeof replay>){
 const base=replay(initialRule);
 const act=(r:typeof base)=>r.filter(x=>x.decision==='ACT').length,risk=(r:typeof base)=>r.filter(x=>x.risk).length;
 const a=act(rows)-act(base),k=risk(rows)-risk(base);
 const part=(d:number,noun:string)=>d===0?'the same number of '+noun+'s':Math.abs(d)+' '+(d>0?'more':'fewer')+' '+noun+(Math.abs(d)===1?'':'s');
 return 'Compared with the starting $500 proposal: '+part(a,'automatic order')+' and '+part(k,'risky order')+'.';
}

export function Semantic({value,onSelect,selected}: {value:unknown;onSelect?:(id:string)=>void;selected?:string}){
 if(!isComponent(value))return <MessageStrip design="Information" hideCloseButton>Unsupported component. No action taken.</MessageStrip>;
 const c=value;
 switch(c.kind){
 // Item 7: metrics with explanatory subtext connecting each count to delegation decisions
 case 'OpportunitySummary':return <div className="metrics">
  {([
   ['Orders reviewed',c.total,'All orders in the analysis window'],
   ['Approved',c.approved,'Routine approvals — potential candidates for delegation'],
   ['Modified',c.modified,'Required adjustment — set limits carefully'],
   ['Rejected',c.rejected,'Did not meet criteria — verify scope before including'],
  ] as [string,number,string][]).map(([k,v,hint])=><div key={k}><Text>{k}</Text><strong>{v}</strong><small className="metric-hint">{hint}</small></div>)}
 </div>;
 case 'ImpactSimulation':return <>{c.rows.some(x=>x.risk)&&<MessageStrip design="Critical" hideCloseButton>{plural(c.rows.filter(x=>x.risk).length,'eligible order requires','eligible orders require')} closer inspection — previously flagged for intervention or adverse outcome.</MessageStrip>}<div className="metrics">{[['Eligible for autonomy',c.rows.filter(x=>x.decision==='ACT').length],['Human review',c.rows.filter(x=>x.decision==='ASK').length],['Policy blocked',c.rows.filter(x=>x.decision==='STOP').length]].map(([k,v])=><div key={k}><Text>{k}</Text><strong>{v}</strong></div>)}</div><p>Historical baseline: all {c.rows.length} orders were reviewed by a person. Proposed: {c.rows.filter(x=>x.decision==='ACT').length} automatic. {compareWithStart(c.rows)} Replay ignores trial duration and is not proof of future safety.</p></>;
 // Item 5 & 8: selection treatment and business-language risk rationale per row
 case 'HistoricalEvidence':return <div className="scroll" role="region" aria-label="Scrollable historical purchase order evidence" tabIndex={0}><Table accessibleName="Historical purchase order evidence" headerRow={<TableHeaderRow>{['Purchase order','Supplier / category','Amount','Human decision / outcome','Proposed decision / reason'].map(t=><TableHeaderCell key={t}>{t}</TableHeaderCell>)}</TableHeaderRow>}>{c.rows.map(x=><TableRow key={x.id} className={selected===x.id?'row-selected':undefined}><TableCell><div>{onSelect?<button type="button" onClick={()=>onSelect(x.id)} aria-label={"Select "+x.id} aria-pressed={selected===x.id} className={"text-action"+(selected===x.id?" po-selected":"")}>{x.id}</button>:x.id}<small>{x.date.slice(0,10)} · {x.location}</small></div></TableCell><TableCell><div>{x.supplier}<small>{x.category}</small></div></TableCell><TableCell>{money(x.cents)}</TableCell><TableCell><div className="evidence-decision"><span>{capital(x.prior)} · {capital(x.outcome)}</span><small>{x.reason}</small></div></TableCell><TableCell><div className="evidence-decision"><ObjectStatus state={x.risk?'Critical':x.decision==='ACT'?'Positive':x.decision==='STOP'?'Negative':'None'}>{decisionLabel(x.decision)}{x.risk?' · Risk':''}</ObjectStatus><small>{x.replayReason}</small>{x.risk&&<small className="risk-rationale">{riskRationale(x.prior,x.outcome)}</small>}</div></TableCell></TableRow>)}</Table>{!c.rows.length&&<p>No matching orders.</p>}</div>;
 case 'DelegationRule':return <><Title level="H3">Proposed delegation</Title><p>{money(c.rule.perOrder)} per order · {money(c.rule.cumulative)} cumulative · {c.rule.days} days</p><p>{c.rule.suppliers.join(', ')} · {c.rule.categories.join(', ')}</p></>;
 case 'AuthorityStatus':return c.authority?<><ObjectStatus state={c.authority.status==='active'&&Date.now()<c.authority.expiry?'Positive':'Critical'}>{Date.now()>=c.authority.expiry?'Expired':c.authority.status[0].toUpperCase()+c.authority.status.slice(1)}</ObjectStatus>{(c.authority.status!=='active'||Date.now()>=c.authority.expiry)&&<p>No new autonomous purchases permitted.</p>}<div className="metrics authority-metrics">{[['Remaining trial balance',money(c.authority.rule.cumulative-c.authority.spent)],['Per-order limit',money(c.authority.rule.perOrder)],['Expiry',new Date(c.authority.expiry).toLocaleDateString()]].map(([k,v])=><div key={k}><Text>{k}</Text><strong>{v}</strong></div>)}</div><p>Rule scope: {c.authority.rule.suppliers.join(', ')} · {c.authority.rule.categories.join(', ')}</p></>:<p>No authority granted.</p>;
 case 'ExecutionConfirmation':return <ObjectStatus state="Positive">{c.record.id} · {c.record.confirmation} · {money(c.record.cents)}</ObjectStatus>;
 case 'PolicyViolation':return <MessageStrip design="Critical" hideCloseButton>{c.reason}</MessageStrip>;
 case 'ApprovalRequest':return <MessageStrip design="Information" hideCloseButton>{c.text}</MessageStrip>;
 case 'DecisionSummary':return <p>{c.text}</p>;
 }
}

// Compact business evidence inside conversation. Core response contracts and decisions are unchanged.
export function ConversationEvidence({components}:{components:Component[]}){
 const simulation=components.find(c=>c.kind==='ImpactSimulation');
 const delegation=components.find(c=>c.kind==='DelegationRule');
 const preview=simulation?.kind==='ImpactSimulation'&&delegation?.kind==='DelegationRule';
 return <div className="conversation-evidence">
 {preview&&(()=>{
 const rows=simulation.rows,eligible=rows.filter(x=>x.decision==='ACT').length,risky=rows.filter(x=>x.risk).length;
 return <><p>At {money(delegation.rule.perOrder)} per order, {eligible} of {rows.length} historical requests would qualify. {risky} eligible orders had prior intervention or an adverse outcome.</p>
 <div className="business-evidence-card"><Title level="H3" size="H5">Proposed limit · {money(delegation.rule.perOrder)}</Title><div className="chat-evidence-metrics"><div><strong>{eligible}</strong><small>Eligible</small></div><div><strong>{risky}</strong><small>Risky eligible</small></div><div><strong>{rows.filter(x=>x.decision==='ASK').length}</strong><small>Review</small></div><div><strong>{rows.filter(x=>x.decision==='STOP').length}</strong><small>Blocked</small></div></div><p>{money(delegation.rule.cumulative)} cumulative · {delegation.rule.days} days</p><small>{delegation.rule.suppliers.join(', ')} · {delegation.rule.categories.join(', ')}</small><small>{compareWithStart(rows)} Replay ignores trial duration; not proof of safety.</small></div></>;
 })()}
 {components.map((c,i)=>{
 if(preview&&(c.kind==='DelegationRule'||c.kind==='ImpactSimulation'))return null;
 if(c.kind==='ApprovalRequest'||c.kind==='DecisionSummary')return <p key={i}>{c.text}</p>;
 if(c.kind==='HistoricalEvidence')return <div className="business-evidence-card" key={i}><Title level="H3" size="H5">Historical evidence</Title>{c.rows.length===0?<p>No matching orders.</p>:c.rows.map(row=><div className="chat-order-evidence" key={row.id}><strong>{row.id} · {money(row.cents)}</strong><small>{row.supplier} · {row.category}</small><p>{capital(row.prior)} · {capital(row.outcome)}</p><small>{row.reason}</small><ObjectStatus state={row.risk?'Critical':row.decision==='ACT'?'Positive':row.decision==='STOP'?'Negative':'None'}>{decisionLabel(row.decision)}{row.risk?' · Risk':''}</ObjectStatus><small>{row.replayReason}</small></div>)}</div>;
 return <div className={c.kind==='PolicyViolation'?'response-component':'business-evidence-card'} key={i}><Semantic value={c}/></div>;
 })}
 </div>;
}
