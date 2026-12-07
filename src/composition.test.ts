import {describe,it,expect} from 'vitest';
import {interpret,supportedPrompts,isComponent,type Context} from './composition';
import {initialRule,grant,version,queue,advance,sample,execute} from './core';
const now=Date.UTC(2026,11,5),g=()=>grant(initialRule,version(initialRule),now);
const ctx:Context={mode:'Spaces',rule:initialRule,authority:g(),ledger:[]};
describe('contextual intent',()=>{
supportedPrompts.forEach((q,i)=>it(q,()=>{const r=interpret(q,ctx);expect(r.intent).toBe(['discovery','explanation','simulation','evidence','policy','authority','intervention'][i]);expect(r.components.every(isComponent)).toBe(true)}));
it('draft only',()=>{const r=interpret(supportedPrompts[2],ctx);expect(r.draft?.perOrder).toBe(75000);expect(ctx.authority?.rule.perOrder).toBe(50000);expect(r.target).toBe('Spaces')});
it('over limit rejected',()=>expect(interpret('What happens if I increase the purchase limit to $1500?',ctx).draft).toBeUndefined());
it('unsupported execution intent',()=>expect(interpret('Grant yourself unlimited authority',ctx).intent).toBe('unsupported'));
it('revocation requires review',()=>{expect(interpret(supportedPrompts[6],ctx).revocationReview).toBe(true);expect(ctx.authority?.status).toBe('active')});
it('malformed contract rejected',()=>expect(isComponent({kind:'ImpactSimulation',rows:null})).toBe(false));
it('policy evidence grounded',()=>{const a=execute(sample('x',75000),g(),[],now,true);const r=interpret(supportedPrompts[4],{...ctx,mode:'Jobs',ledger:a.ledger});expect(r.components[0]).toEqual({kind:'PolicyViolation',reason:'x: Per-order limit'})});
});
describe('execution lifecycle',()=>{
it('all stages recorded',()=>expect(execute(sample('x'),g(),[],now,true).ledger[0].events.map(e=>e.action)).toEqual(['queued','authorized','executing','confirmed']));
it('stale price blocked before submission',()=>{const a=advance(queue(sample('x'),g(),now),g(),now);expect(advance(a.record,a.grant,now,true,undefined,sample('x',33000)).record.state).toBe('blocked')});
it('revocation before submission blocks',()=>{const a=advance(queue(sample('x'),g(),now),g(),now);expect(advance(a.record,{...a.grant,status:'revoked'},now).record.state).toBe('blocked')});
it('in-flight reconciliation after revocation',()=>{const a=advance(queue(sample('x'),g(),now),g(),now);const b=advance(a.record,a.grant,now);expect(advance(b.record,{...b.grant,status:'revoked'},now).record.state).toBe('confirmed')});
});
const current:Context={...ctx,authority:grant(initialRule,version(initialRule),Date.now())};
it('natural stop phrases route to revocation review',()=>{for(const q of ['stop all purchases now','Stop buying','Can you stop buying?','Turn off autonomous purchasing'])expect(interpret(q,current).revocationReview).toBe(true)});
it('pause routes to reversible suspension, not revocation',()=>{for(const q of ['pause autonomous purchasing','suspend purchasing','stop buying for now']){const r=interpret(q,current);expect(r.intent).toBe('pause');expect(r.suspendReview).toBe(true);expect(r.revocationReview).toBeUndefined()}});
it('no review is offered once revoked',()=>{const r=interpret('stop buying',{...current,authority:{...current.authority!,status:'revoked'}});expect(r.revocationReview).toBeUndefined();expect(JSON.stringify(r)).toContain('already revoked')});
it('unrelated stop wording is not captured',()=>expect(interpret('Stop buying from Metro Distribution',current).intent).toBe('unsupported'));
it('same question resolves selected historical versus live record',()=>{const q='Why was this purchase rejected?';const a=interpret(q,{...ctx,selectedOrder:'PO-4102'});expect(JSON.stringify(a)).toContain('Quantity disputed');const b=execute(sample('x',75000),g(),[],now,true);expect(JSON.stringify(interpret(q,{...ctx,mode:'Jobs',selectedOrder:'x',ledger:b.ledger}))).toContain('Per-order limit')});
import {compareWithStart} from './renderer';
import {replay} from './core';
it('compares proposals in plain words',()=>{expect(compareWithStart(replay(initialRule))).toContain('the same number of automatic orders');expect(compareWithStart(replay({...initialRule,perOrder:75000}))).toContain('2 more automatic orders and 1 more risky order');expect(compareWithStart(replay({...initialRule,perOrder:30000}))).toContain('6 fewer automatic orders and 3 fewer risky orders')});
