import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,importRecords} from '../public/core.js';
import {nextSession,today,regionIndex,regionsPage} from '../public/verandah.js';

test('Sydney local date, cancellations, expired and ongoing sessions',()=>{
  const now=new Date('2026-12-18T23:05:00Z');
  const slot={date:'2026-12-19',start:'10:00',end:'10:15',intention:'Going'};
  const visits=[{...slot,availability:'Cancelled'},{...slot,intention:'Maybe'},
    {...slot,end:'10:05'},{...slot,start:'11:00',end:'11:30'},slot];
  const properties=visits.map((i,n)=>({address:String(n),inspections:[i]}));
  assert.equal(nextSession(properties,now).address,'4');
  assert.equal(nextSession(properties.slice(0,3),now),undefined);
});
test('Region cards use the saved search configuration, including unknown suburbs',()=>{
  const s=initial();
  assert.equal(regionIndex(' gymea ',s.settings.regions),0);
  assert.equal(regionIndex('',s.settings.regions),-1);
  const {workspace}=importRecords(s,[{address:'A Street',suburb:'Gymea'},{address:'B Street'}]);
  const html=regionsPage(workspace,p=>p.address,String);
  assert.match(html,/Sutherland Shire · 1/);
  assert.match(html,/Other or unknown · 1/);
});
test('Dashboard preserves discovery records and excludes archived homes from matches',()=>{
  const {workspace}=importRecords(initial(),[{address:'A Street',listingStatus:'Leased'},{address:'B Street',rent:740}]);
  workspace.sources.push({name:'Example'});
  workspace.ingestions.push({id:'review'});
  const before=structuredClone(workspace);
  const view=today(workspace,p=>p.address,String);
  assert.match(view,/B Street/);
  assert.doesNotMatch(view,/A Street/);
  assert.deepEqual(workspace,before);
  assert.match(today(initial(),()=>'',String),/Import list/);
});
