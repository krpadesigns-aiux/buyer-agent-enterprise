import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {SideNavigation,SideNavigationItem,Button,Title,Text,Label,Input,MessageStrip,Dialog,Bar,ObjectStatus,CheckBox,ThemeProvider,Table,TableHeaderRow,TableHeaderCell,TableRow,TableCell} from '@ui5/webcomponents-react';
import {PromptInput} from '@ui5/webcomponents-ai-react';
import '@ui5/webcomponents-react/dist/Assets.js';
import '@ui5/webcomponents-icons/dist/home.js';
import '@ui5/webcomponents-icons/dist/inspection.js';
import '@ui5/webcomponents-icons/dist/activity-items.js';
import '@ui5/webcomponents-icons/dist/ai.js';
import '@ui5/webcomponents-icons/dist/paper-plane.js';
import {setTheme} from '@ui5/webcomponents-base/dist/config/Theme.js';
import {initialRule,policy,orders,replay,grant,version,execute,sample,money,valid,resolveException,reconcile,stageLabel,suspend,resume,canResume,approvalBlock,type Rule,type Grant,type Record as ExecutionRecord} from './core';
import {interpret,isLiveAnswer,opportunity,impact,supportedPrompts,modeLabels,type Response,type Mode} from './composition';
import {Semantic,ConversationEvidence} from './renderer';
import {event,type AuditEvent} from './core';
import './style.css';
setTheme('sap_horizon');
const date=(n:number)=>new Date(n).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
function App(){
 const [screen,setScreen]=useState<Mode>('Discover'),[rule,setRule]=useState<Rule>(initialRule),[consent,setConsent]=useState<string|null>(null),[authority,setAuthority]=useState<Grant|null>(null),[ledger,setLedger]=useState<ExecutionRecord[]>([]),[riskOnly,setRiskOnly]=useState(true),[stop,setStop]=useState(false);
 const [selectedOrder,setSelectedOrder]=useState<string>(),[history,setHistory]=useState<{question:string;response:Response;context:string;at:number;mode:Mode;selected?:string}[]>([]),[suspending,setSuspending]=useState(false),[resuming,setResuming]=useState(false),[exception,setException]=useState<string|null>(null),[reconciliation,setReconciliation]=useState<string|null>(null);
 const conversationRef=useRef<HTMLElement>(null),chatHistoryRef=useRef<HTMLDivElement>(null);
 const [question,setQuestion]=useState(''),[response,setResponse]=useState<Response|null>(null),[audit,setAudit]=useState<AuditEvent[]>([]);
 function askQuestion(q:string){if(!q.trim())return;setResponse(null);const result=interpret(q,{mode:screen,rule,authority,ledger,selectedOrder});setResponse(result);setHistory(h=>[...h,{question:q,response:result,context:modeLabels[screen]+(selectedOrder?' · '+selectedOrder:''),at:Date.now(),mode:screen,selected:selectedOrder}]);}
 useEffect(()=>{const el=chatHistoryRef.current;if(el)el.scrollTop=el.scrollHeight},[history.length]);
 const latest=history[history.length-1];
 const live=!!latest&&isLiveAnswer(latest.response.intent,latest.mode);
 const shown=live?interpret(latest.question,{mode:latest.mode,rule,authority,ledger,selectedOrder:latest.response.recordId??latest.selected}):response;
 const mainRef=useRef<HTMLElement>(null); const priorScreen=useRef(screen);
 useEffect(()=>{if(priorScreen.current!==screen){priorScreen.current=screen;setSelectedOrder(undefined);mainRef.current?.focus({preventScroll:true})}},[screen]);

 const rows=valid(rule)?replay(rule):[],act=rows.filter(x=>x.decision==='ACT'),risks=rows.filter(x=>x.risk),ask=rows.filter(x=>x.decision==='ASK'),blocked=rows.filter(x=>x.decision==='STOP'),now=Date.now();
 const update=(patch:Partial<Rule>)=>{setRule(r=>({...r,...patch}));setConsent(null)};
 // Item 9: replace LIVE with ORD-SIM prefix to avoid implying real transactions
 function run(kind:string){if(!authority)return;const o=sample('ORD-'+(ledger.length+1),kind==='price'?75000:32000);if(kind==='supplier')o.supplier='Unqualified Trading';const result=execute(o,authority,ledger,Date.now(),kind!=='missing');setAuthority(result.grant);setLedger(result.ledger)}
 const metrics=valid(rule)?<Semantic value={impact(rule)}/>:<MessageStrip design="Negative" hideCloseButton>Fix the rule to see impact.</MessageStrip>;
 const evidence=<Semantic onSelect={setSelectedOrder} selected={selectedOrder} value={{kind:'HistoricalEvidence',rows:[...rows].sort((a,b)=>Number(b.risk)-Number(a.risk)).filter(x=>!riskOnly||x.risk)}}/>;
 // Contextual prompts per screen – Quick Reply pattern
 const contextualPrompts=screen==="Discover"?supportedPrompts.slice(0,2):screen==="Spaces"?[...supportedPrompts.slice(2,4),"Why was this purchase rejected?"]:[...supportedPrompts.slice(4),"Why was this purchase escalated?"];
 return <><a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();mainRef.current?.focus({preventScroll:true})}}>Skip to main content</a>
 {/* Static product identity: Overview remains the navigation destination.
     The persistent assistant's header shortcut only moves focus. */}
 <header className="product-header" aria-label="Product header">
   <div className="product-identity">
     <Title level="H2" size="H5" className="product-name">Buyer's Agent</Title>
     <Text className="product-edition">Enterprise Edition</Text>
   </div>
   <button type="button" className="text-action assistant-shortcut" id="ask-agent" onClick={()=>{conversationRef.current?.scrollIntoView({block:"nearest"});conversationRef.current?.focus({preventScroll:true})}}>Ask Agent</button>
 </header>
 {/* Item 6: compact simulation indicator instead of full banner */}
 
 <div className="app-body with-conversation"><nav className="side" aria-label="Workspace navigation"><SideNavigation onSelectionChange={e=>{const key=(['Discover','Spaces','Jobs'] as Mode[]).find(k=>modeLabels[k]===e.detail.item.getAttribute('text'));if(key)setScreen(key)}}>{(['Discover','Spaces','Jobs'] as Mode[]).map((k,i)=><SideNavigationItem key={k} text={modeLabels[k]} icon={['home','inspection','activity-items'][i]} selected={screen===k}/>)}</SideNavigation></nav><main id="main-content" ref={mainRef} tabIndex={-1}>
 {screen==='Discover'&&<>
  <div className="eyebrow">PURCHASING / OVERVIEW</div>
  <Title level="H1" size="H2">Purchasing opportunities</Title>
  <p>Review recurring operational supply decisions across four retail locations.</p>
  {/* Item 7: metrics connected to context and CTA */}
  <section>
   <div className="eyebrow">RECOMMENDED FOR REVIEW</div>
   <Title level="H2" size="H4">Consider delegating routine purchase approvals</Title>
   <p>Rule-based opportunity: Northstar packaging replenishment was approved routinely at three locations. Review the exceptions before delegating.</p>
   <p>{orders.filter(x=>x.prior==='approved').length} of {orders.length} historical orders were approved without modification. Repeated approvals are a signal to investigate, not proof of safe autonomy.</p>
   <Semantic value={opportunity()}/>
   <div className="overview-cta">
    <p className="muted overview-hint">The <strong>{orders.filter(x=>x.prior==='approved').length} approved</strong> orders are candidates for delegation. The <strong>{orders.filter(x=>x.prior==='modified').length} modified</strong> order indicates a limit boundary to set carefully. The <strong>{orders.filter(x=>x.prior==='rejected').length} rejected</strong> orders include policy violations — verify scope before including them.</p>
    <Button design="Emphasized" onClick={()=>setScreen('Spaces')}>Review autonomy</Button>
   </div>
  </section>
  <section>
   <Title level="H2" size="H4">Business context</Title>
   <p>Operational packaging and cleaning supplies · Houston, Dallas, Austin and San Antonio. Approved suppliers: {policy.suppliers.join(', ')}.</p>
   <MessageStrip design="Information" hideCloseButton>Synthetic business records. No live purchasing or SAP integration.</MessageStrip>
  </section>
 </>}
 {screen==='Spaces'&&<><div className="eyebrow">PURCHASING / AUTONOMY REVIEW</div><div className="review-page-heading"><div><Title level="H1" size="H2">Review delegated purchasing authority</Title><p>Inspect the consequences before authorizing a temporary trial.</p></div><div className="review-primary"><Button design="Emphasized" disabled={!valid(rule)||!!authority} onClick={()=>setConsent(version(rule))}>Review and grant authority</Button></div></div><div className="workspace"><section className="rule-panel"><Title level="H2" size="H4">Proposed rule</Title><p className="muted">Draft only · No changes to active authority</p><p className="current-rule">{authority?"Current trial: "+money(authority.rule.perOrder)+" per order · "+authority.status:"Current authority: no autonomous purchases"}</p><Label>Eligible suppliers</Label>{policy.suppliers.map(s=><CheckBox key={s} text={s} checked={rule.suppliers.includes(s)} onChange={e=>update({suppliers:e.target.checked?[...rule.suppliers,s]:rule.suppliers.filter(x=>x!==s)})}/>)}<Label>Permitted categories</Label>{policy.categories.map(c=><CheckBox key={c} text={c} checked={rule.categories.includes(c)} onChange={e=>update({categories:e.target.checked?[...rule.categories,c]:rule.categories.filter(x=>x!==c)})}/>)}{([['Per-order limit ($)','perOrder',100],['Cumulative limit ($)','cumulative',100],['Trial duration (days)','days',1]] as const).map(([l,k,m])=><div className="field" key={k}><Label for={k}>{l}</Label><Input id={k} accessibleName={l} valueState={(!Number.isFinite(rule[k])||rule[k]<=0||(k==="perOrder"&&rule[k]>policy.maxOrder)||(k==="cumulative"&&(rule[k]>policy.maxTotal||rule[k]<rule.perOrder))||(k==="days"&&rule[k]>policy.maxDays))?"Negative":"None"} type="Number" value={Number.isFinite(rule[k])?String(rule[k]/m):""} onInput={e=>update({[k]:e.target.value.trim()===""?Number.NaN:Math.round(Number(e.target.value)*m)})}/></div>)}<hr/><Title level="H3">Mandatory policy</Title><p>Approved suppliers and categories only. Maximum $1,000 per order, $20,000 cumulative and 30 days. </p><>{!valid(rule)&&<MessageStrip design="Negative" hideCloseButton>Choose at least one supplier and category, and enter positive limits within company policy. The cumulative limit must cover at least one order.</MessageStrip>}</>{authority&&<p>Existing trial must be managed in Purchasing Activity. A new trial is not supported in this session.</p>}</section><section><Title level="H2" size="H4">Historical impact</Title>{metrics}{valid(rule)&&<><CheckBox text="Show only risky eligible orders" checked={riskOnly} onChange={e=>setRiskOnly(e.target.checked)}/>{evidence}</>}</section></div></>}
 {screen==='Jobs'&&<><div className="eyebrow">PURCHASING / ACTIVITY</div><Title level="H1" size="H2">Delegated purchasing</Title>{!authority?<section><p>No authority granted.</p><button type="button" className="text-action" onClick={()=>setScreen('Spaces')}>Review proposed authority</button></section>:<><section><Title level="H2" size="H4">Operational supplies trial</Title><Semantic value={{kind:"AuthorityStatus",authority}}/><div className="actions">{authority.status==='suspended'?<Button design="Emphasized" disabled={!canResume(authority,now)} onClick={()=>setResuming(true)}>Resume authority</Button>:<Button disabled={authority.status!=='active'} onClick={()=>setSuspending(true)}>Suspend authority</Button>}<Button design="Negative" disabled={authority.status==='revoked'} onClick={()=>setStop(true)}>Revoke authority</Button></div></section><section><Title level="H2" size="H4">Purchase transactions</Title><details className="demo-controls" open><summary>Demo controls — fictional orders</summary><p>Generate a new simulated order. No supplier is contacted.</p><div className="actions"><Button onClick={()=>run('routine')}>Routine purchase</Button><Button onClick={()=>run('price')}>New order at $750</Button><Button onClick={()=>run('supplier')}>New order, unapproved supplier</Button><Button onClick={()=>run('missing')}>Missing confirmation</Button></div></details><div className="scroll transaction-scroll" role="region" aria-label="Scrollable purchasing transactions" tabIndex={0}><Table accessibleName="Simulated purchasing transactions" headerRow={<TableHeaderRow>{["Transaction / supplier","Amount","State","Evidence / next action"].map(t=><TableHeaderCell key={t}>{t}</TableHeaderCell>)}</TableHeaderRow>}>{ledger.map(x=><TableRow key={x.id}><TableCell><div><button type="button" className="text-action" onClick={()=>setSelectedOrder(x.id)} aria-label={"Select "+x.id} aria-pressed={selectedOrder===x.id}>{x.id}</button><small>{x.order.supplier} · {x.order.category}</small></div></TableCell><TableCell>{money(x.cents)}</TableCell><TableCell><ObjectStatus state={x.state==='confirmed'?'Positive':['blocked','escalated','unknown'].includes(x.state)?'Critical':'None'}>{stageLabel(x.state)}</ObjectStatus></TableCell><TableCell>{x.confirmation?<Semantic value={{kind:'ExecutionConfirmation',record:x}}/>:x.reason}{x.state==="escalated"&&(()=>{const block=approvalBlock(x.order,x.ruleVersion,authority,now);return <><div className="actions"><Button disabled={!!block} onClick={()=>setException(x.id)}>Approve once</Button><Button onClick={()=>{const r=resolveException(x.id,authority,ledger,false,Date.now());setLedger(r.ledger)}}>Decline</Button></div>{block&&<small>{block}</small>}</>})()}{x.state==="unknown"&&<Button onClick={()=>setReconciliation(x.id)}>Check supplier status</Button>}</TableCell></TableRow>)}</Table></div>{!ledger.length&&<p>No transactions yet.</p>}</section><section><Title level="H2" size="H4">Audit history</Title>{[...audit,...ledger.flatMap(x=>x.events)].sort((a,b)=>a.at-b.at).map((e,i)=><div className="audit-row" key={i}><strong>{e.action[0].toUpperCase()+e.action.slice(1)}</strong><span>{new Date(e.at).toLocaleString()} · {e.actor} · {e.orderId||'Authority'} · {e.detail}</span></div>)}</section></>}</>}
 </main>
 {/* Persistent contextual assistant. Public UI5 primitives, custom composition; not Joule FX. */}
 <aside className="conversation" ref={conversationRef} tabIndex={-1} aria-label="Contextual conversation">
  <div className="conversation-head">
   <Title level="H2" size="H4">Ask Agent</Title>
   <span className="assistant-mode">Simulation</span>
  </div>
  <div className="conv-context"><span>Context</span><strong>{modeLabels[screen]}{selectedOrder?' · '+selectedOrder:''}</strong></div>
  <div ref={chatHistoryRef} className="chat-history" role="log" aria-live="polite" aria-label="Conversation history">
   {history.length===0&&<div className="assistant-welcome"><Title level="H3" size="H4">Explore purchasing authority</Title><p>Ask about historical decisions, preview a rule or check current authority.</p><small>Seven supported intents. No LLM connected. Only you can grant authority.</small></div>}
   {history.map((h,i)=>{
    const isLast=i===history.length-1;
    const shownResp=isLast&&live?interpret(h.question,{mode:h.mode,rule,authority,ledger,selectedOrder:latest?.response.recordId??latest?.selected}):h.response;
    return <div key={i} className="chat-turn">
     <div className="chat-bubble user-bubble">{h.question}</div>
     <div className="agent-bubble">
      <small className="stamp">{isLast&&live?'Current status · updates live':'Snapshot · '+new Date(h.at).toLocaleTimeString()} · {h.context}</small>
      <ConversationEvidence components={shownResp.components}/>
      {isLast&&shownResp.draft&&<Button design="Emphasized" onClick={()=>{setRule(structuredClone(shownResp.draft!));setConsent(null);setScreen('Spaces')}}>Use in draft</Button>}
      {isLast&&!shownResp.draft&&shownResp.target&&(shownResp.revocationReview||shownResp.suspendReview?<Button onClick={()=>{setScreen(shownResp.target!);if(shownResp.revocationReview)setStop(true);if(shownResp.suspendReview)setSuspending(true)}}>{shownResp.revocationReview?'Review revocation':'Review suspension'}</Button>:<button type="button" className="text-action" onClick={()=>setScreen(shownResp.target!)}>{'Open '+modeLabels[shownResp.target]}</button>)}
     </div>
    </div>
   })}
  </div>
  <div className="conversation-bottom">
   <div className="quick-replies" role="group" aria-label="Suggested questions">
    <small>Suggested questions</small>
    {contextualPrompts.map(q=><button type="button" className="text-action" key={q} onClick={()=>{askQuestion(q);setQuestion('')}}>{({
     'Which purchasing decisions am I repeatedly approving?':'Recurring approvals',
     'Why are you recommending additional autonomy?':'Why review autonomy?',
     'What happens if I increase the purchase limit to $750?':'Preview $750 limit',
     'Show me orders that were previously rejected but would become autonomous.':'Show previously rejected orders',
     'Why was this purchase rejected?':'Explain selected purchase',
     'Why was this purchase blocked?':'Why was this blocked?',
     'What are you currently authorized to purchase?':'Current authority',
     'I want to stop autonomous purchasing.':'Stop autonomous purchasing',
     'Why was this purchase escalated?':'Explain escalation'
    } as Record<string,string>)[q]??q}</button>)}
   </div>
   {/* PromptInput v2.29.0 deferred after keyboard and axe findings. Accessible public UI5 input and icon button. */}
   <div className="conv-input-row">
    <Label for="conversation-input" className="composer-label">Ask about purchasing</Label>
    <div className="composer">
     <Input id="conversation-input" accessibleName="Ask about purchasing" placeholder="Ask about purchasing…" value={question}
      onInput={e=>setQuestion(e.target.value)}
      onKeyDown={e=>{if(e.key==='Enter'&&question.trim()){askQuestion(question);setQuestion('')}}}/>
     <Button icon="paper-plane" accessibleName="Send" tooltip="Send" design="Emphasized" disabled={!question.trim()} onClick={()=>{if(question.trim()){askQuestion(question);setQuestion('')}}}/>
    </div>
   </div>
  </div>
 </aside>
 </div>
 <footer className="disclaimer" aria-label="Prototype notice">Prototype simulation · No real purchases · Resets on reload</footer>
 <Dialog open={consent!==null} headerText="Grant temporary purchasing authority" onClose={()=>setConsent(null)} footer={<div className="dialog-actions"><Button onClick={()=>setConsent(null)}>Cancel</Button><Button design="Emphasized" onClick={()=>{if(consent&&consent===version(rule)){setAuthority(grant(rule,consent,Date.now()));setAudit(a=>[...a,event(Date.now(),'manager','granted','Confirmed '+money(rule.perOrder)+' per order; '+money(rule.cumulative)+' cumulative; '+rule.days+' days')]);setConsent(null);setScreen('Jobs')}}}>Grant authority</Button></div> }><div className="dialog"><p>Authorize this exact rule version for a simulated trial.</p><MessageStrip design={risks.length?"Critical":"Information"} hideCloseButton>{risks.length?risks.length+' of '+act.length+' eligible orders had prior intervention or adverse outcomes.':'No eligible past order had prior intervention or an adverse outcome. This is not proof of safety.'} {ask.length} still need human review; {blocked.length} {blocked.length===1?'is':'are'} policy blocked.</MessageStrip><p>Suppliers: {rule.suppliers.join(', ')}</p><p>Categories: {rule.categories.join(', ')}</p><p>{money(rule.perOrder)} per order · {money(rule.cumulative)} cumulative</p><p>Effective {date(now)} through {date(now+rule.days*86400000)} ({rule.days} days)</p><p>Only approved suppliers and categories; company caps: $1,000 per order, $20,000 cumulative, 30 days. Suspend or revoke in Purchasing Activity. Revocation does not reverse confirmed transactions.</p></div></Dialog>
 <Dialog open={stop} headerText="Revoke purchasing authority?" onClose={()=>setStop(false)} footer={<div className="dialog-actions"><Button onClick={()=>setStop(false)}>Cancel</Button><Button design="Negative" onClick={()=>{if(authority){setAuthority({...authority,status:'revoked'});setAudit(a=>[...a,event(Date.now(),'manager','revoked','Authority revoked; confirmed orders unchanged')]);}setStop(false)}}>Revoke</Button></div> }><p className="dialog">Revocation is permanent: this trial cannot be resumed. New autonomous actions will be blocked. Previously confirmed orders are not reversed.</p></Dialog>
 <Dialog open={suspending} headerText="Suspend purchasing authority?" onClose={()=>setSuspending(false)} footer={<div className="dialog-actions"><Button onClick={()=>setSuspending(false)}>Cancel</Button><Button design="Emphasized" onClick={()=>{if(authority?.status==='active'){setAuthority(suspend(authority));setAudit(a=>[...a,event(Date.now(),'manager','suspended','Authority suspended')])}setSuspending(false)}}>Suspend</Button></div>}><p className="dialog">No new autonomous purchases until you resume. Orders waiting for your decision stay waiting. The expiry date does not move.</p></Dialog>
 <Dialog open={resuming} headerText="Resume purchasing authority?" onClose={()=>setResuming(false)} footer={<div className="dialog-actions"><Button onClick={()=>setResuming(false)}>Cancel</Button><Button design="Emphasized" onClick={()=>{if(authority&&canResume(authority,Date.now())){setAuthority(resume(authority,authority.version,Date.now()));setAudit(a=>[...a,event(Date.now(),'manager','resumed','Authority resumed; same rule and expiry')])}setResuming(false)}}>Confirm resume</Button></div>}>{authority&&<div className="dialog"><p>The same rule applies again.</p><p>{money(authority.rule.perOrder)} per order · {money(authority.rule.cumulative-authority.spent)} remaining</p><p>{authority.rule.suppliers.join(', ')} · {authority.rule.categories.join(', ')}</p><p>Expires {date(authority.expiry)} (not extended)</p></div>}</Dialog>
 <Dialog open={exception!==null} headerText="Approve this order once?" onClose={()=>setException(null)} footer={<div className="dialog-actions"><Button onClick={()=>setException(null)}>Cancel</Button><Button design="Emphasized" onClick={()=>{if(authority&&exception){const r=resolveException(exception,authority,ledger,true,Date.now());setLedger(r.ledger);setAuthority(r.grant)}setException(null)}}>Confirm one-time approval</Button></div>}>{(()=>{const x=ledger.find(r=>r.id===exception);return x?<div className="dialog"><p>{x.id} · {money(x.cents)}</p><p>Supplier: {x.order.supplier}</p><p>Category: {x.order.category}</p><p>Why it needs you: {x.reason}</p><p>This does not expand the ongoing delegation or debit its budget. Mandatory policy still applies.</p></div>:null})()}</Dialog>
 <Dialog open={reconciliation!==null} headerText="Check simulated supplier status" onClose={()=>setReconciliation(null)} footer={<div className="dialog-actions"><Button onClick={()=>setReconciliation(null)}>Cancel</Button>{[true,false].map(placed=><Button key={String(placed)} onClick={()=>{if(authority&&reconciliation){const r=reconcile(reconciliation,authority,ledger,placed,Date.now());setLedger(r.ledger);setAuthority(r.grant)}setReconciliation(null)}}>{placed?"Supplier confirms order":"Supplier confirms not placed"}</Button>)}</div>}><p className="dialog">Demo only: select the fictional supplier response. Do not retry an order while its outcome is unknown.</p></Dialog>
 </>;
}
createRoot(document.getElementById('root')!).render(<ThemeProvider><App/></ThemeProvider>);
