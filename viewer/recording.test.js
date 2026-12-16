import {test,expect} from 'bun:test';
import {parseRecording,project} from './recording';
import lookupFiles from '../lookup.js';

for(const id of ['scheduled','mri','therapy','update']){
  test('replay '+id,async()=>{
    const data=await Bun.file(new URL('../recordings/'+id+'.coin.json',import.meta.url)).json();
    const scenario=await Bun.file(new URL('../scenarios/'+id+'.json',import.meta.url)).json();
    const {events}=parseRecording(data);
    expect(data.scenario).toEqual(scenario);
    expect(project(events.slice(0,1)).messages).toHaveLength(0);
    const view=project(events);
    expect(view.messages.length).toBeGreaterThan(0);
    expect(view.calls.length).toBeGreaterThan(0);
    for(const {operation,who,text,input,detail} of view.calls){
      if(operation==='worklist')continue;
      const actor=scenario[who.toLowerCase()];
      expect(lookupFiles(actor.files,actor.tools.find(t=>t.name===text),input)).toEqual(detail);
    }
    expect(()=>parseRecording({...data,version:999})).toThrow();
  });
}
test('only matched files within a tool’s scope are returned',()=>{
  const tool={kind:'search',files:['one','two']};
  const files={one:'Fall course',two:'Spring course',other:'fall course'};
  expect(lookupFiles(files,tool,{query:'AUTUMN course'})).toEqual({one:'Fall course'});
  expect(lookupFiles(files,tool,{query:'spring fall'})).toEqual({});
  expect(lookupFiles(files,tool,{query:'course'})).toEqual({one:'Fall course',two:'Spring course'});
});
test('read earlier event arrays',async()=>{
  const events=await Bun.file(new URL('../recordings/worklist.json',import.meta.url)).json();
  const file=parseRecording(events);
  expect(project(file.events).messages).toHaveLength(6);
  expect(file.scenario).toBeUndefined();
});

import {activity,timeline} from './recording';
test('show one reply with the review history and no future answers',async()=>{
  const {events}=await Bun.file(new URL('../recordings/update.coin.json',import.meta.url)).json();
  const received=events.findIndex(e=>e.kind==='review');
  const partial=activity(events.slice(0,received),'Insurer');
  expect(partial.find(e=>e.detail.id==='I2').progress).toEqual(['queued','reviewing']);
  expect(partial.some(e=>e.detail.result)).toBe(false);
  const full=activity(events,'Insurer');
  const replies=full.filter(e=>e.detail.id==='I2'&&e.detail.status==='answered');
  expect(replies).toHaveLength(1);
  expect(replies[0].progress).toEqual(['queued','reviewing','answered']);
  expect(replies[0].reviewedBy).toBe('script');
  expect(replies[0].detail.result).toContain('2 p.m.');
  expect(full.find(e=>e.detail.owner).diff).toContain('owner');
  expect(full.filter(e=>e.tool==='update_task')).toHaveLength(1);
});
test('same status with changed next step is meaningful, repeated snapshots are not',()=>{
  const update=next=>({kind:'work',who:'Practice',text:'waiting',detail:{id:'P1',task:'Call back',status:'waiting',next}});
  const entries=activity([update('Call at 11'),update('Call at 11'),update('Call at noon')],'Practice');
  expect(entries).toHaveLength(2);
  expect(entries[1].diff).toEqual(['next']);
  expect(entries[1].before.next).toBe('Call at 11');
});

for(const id of ['mri','mri-live']){
  test(id+' shares the confirmed order with its patient and keeps the stale order private',async()=>{
    const file=parseRecording(await Bun.file(new URL('../recordings/'+id+'.coin.json',import.meta.url)).json());
    const {messages}=project(file.events);
    const {files}=file.scenario.practice;
    const shared=messages.find(m=>m.detail.parts.some(p=>p.data?.resourceType==='ServiceRequest'));
    const parts=shared.wire.body.message.parts;
    expect(parts).toEqual(shared.detail.parts);
    expect(parts.slice(1).map(p=>p.mediaType)).toEqual(['application/fhir+json','application/fhir+json']);
    expect(parts.slice(1).map(p=>p.data)).toEqual([files['patient.json'],files['corrected.json']]);
    expect(parts[2].data.subject.identifier).toEqual(parts[1].data.identifier[0]);
    expect(messages.flatMap(m=>m.detail.parts.map(p=>p.data))).not.toContainEqual(files['order.json']);
    if(id==='mri-live'){
      expect(messages[0].detail.parts).toHaveLength(1);
      expect(messages[2]).toBe(shared);
    }
  });
}

test('a review spanning messages stays in time order and final work follows the last message',async()=>{
  const {events}=await Bun.file(new URL('../recordings/mri-live.coin.json',import.meta.url)).json();
  const rows=timeline(events);
  const actions=row=>row.groups.flatMap(g=>g.entries);
  expect(actions(rows[0]).find(e=>e.requested).detail.id).toBe('P2');
  expect(actions(rows[0]).some(e=>e.detail.result)).toBe(false);
  expect(actions(rows[1]).find(e=>e.detail.id==='P2').detail.status).toBe('answered');
  expect(actions(rows[1]).find(e=>e.searches).searches.length).toBeGreaterThan(1);
  expect(rows.at(-1).message).toBeUndefined();
  expect(actions(rows.at(-1)).at(-1).detail.status).toBe('closed');
  for(let i=1;i<=events.length;i++){
    const history=timeline(events.slice(0,i));
    const steps=history.flatMap(row=>[...actions(row).map(a=>a.through??a.step),...(row.message?[row.step]:[])]);
    expect(steps).toEqual([...steps].sort((a,b)=>a-b));
    expect(steps.at(-1)??0).toBeLessThanOrEqual(i);
  }
});
test('scheduling supplies the initial assignment and the practice can start without staff',async()=>{
  for(const id of ['scheduled','scheduled-live']){
    const {events,scenario}=parseRecording(await Bun.file(new URL('../recordings/'+id+'.coin.json',import.meta.url)).json());
    expect(scenario.practice.reviewer).toBeUndefined();
    const rows=timeline(events);
    const first=rows[0];
    expect(first.groups[0].entries[0].items[0].task).toContain('scheduling desk');
    expect(first.message.detail.parts.slice(1).map(p=>p.data.resourceType)).toEqual(['Patient','ServiceRequest']);
    const review=events.findIndex(e=>e.kind==='review');
    expect(events[review].who).toBe('Insurer');
    expect(review).toBeGreaterThanOrEqual(first.step);
    expect(project(events.slice(0,first.step)).lists[0].get('P1').status).toBe('open');
    expect(project(events).lists[0].get('P1').status).toBe('closed');
    if(id==='scheduled-live')expect(project(events).lists[1].get('I1').status).toBe('waiting');
  }
});

for(const id of ['authorization','authorization-live']){
  test('follow the request number through '+id,async()=>{
    const data=await Bun.file(new URL('../recordings/'+id+'.coin.json',import.meta.url)).json();
    const scenario=await Bun.file(new URL('../scenarios/authorization.json',import.meta.url)).json();
    const {events}=parseRecording(data);
    expect(data.scenario).toEqual(scenario);
    const {calls,messages}=project(events);
    expect(messages).toHaveLength(4);
    const [filing,decision]=calls.filter(c=>c.operation==='authorization');
    expect(filing.detail.status).toBe('Pending');
    expect(decision.detail.request).toBe(filing.detail.request);
    expect(decision.detail.status).toBe('Approved');
    const parts=messages.map(m=>m.detail.parts);
    expect(parts[0].filter(p=>p.data).map(p=>p.data.resourceType).sort()).toEqual(['Patient','ServiceRequest']);
    expect(parts[1][0].text).toContain(filing.detail.request);
    expect(parts[2].some(p=>p.text===scenario.practice.files['teaching.txt'])).toBe(true);
    const letter=parts[3].find(p=>p.filename==='authorization.txt').text;
    for(const field of ['request','authorization','site','member','order','procedure','date'])expect(letter).toContain(decision.detail[field]);
    expect(JSON.stringify(parts)).not.toContain('reviewId');
    expect(JSON.stringify(parts)).not.toContain('old.txt');
  });
}

for(const name of ['wheelchair','wheelchair-live']){
  test(name+' preserves linked orders, distinct reviews and both approved codes',async()=>{
    const data=await Bun.file(new URL('../recordings/'+name+'.coin.json',import.meta.url)).json();
    const spec=await Bun.file(new URL('../scenarios/wheelchair.json',import.meta.url)).json();
    expect(data.scenario).toEqual(spec);
    const {events}=parseRecording(data);
    const {messages,calls}=project(events);
    const devices=messages[0].detail.parts.filter(p=>p.data?.resourceType==='DeviceRequest').map(p=>p.data);
    expect(devices.map(d=>d.groupIdentifier.value)).toEqual(['RX-217','RX-217']);
    expect(new Set(devices.map(d=>d.identifier[0].value)).size).toBe(2);
    const decision=calls.find(c=>c.text==='record_decision').detail;
    const letter=messages.at(-1).detail.parts.find(p=>p.filename==='authorization.txt').text;
    for(const value of [decision.authorization,decision.request,'K0861','E1007','RX-217','M392'])expect(letter).toContain(value);
    const reviews=events.filter(e=>e.kind==='review'&&e.detail.status==='answered');
    expect(reviews.map(e=>e.who)).toEqual(['Practice','Insurer']);
    expect(JSON.stringify(messages)).not.toContain('trial-log.txt');
    expect(JSON.stringify(messages)).not.toContain('Q-61');
    if(name==='wheelchair-live'){
      expect(messages).toHaveLength(6);
      expect(messages[3].ms).toBeLessThan(reviews[0].ms);
      expect(messages[4].ms).toBeGreaterThan(reviews[0].ms);
      expect(events.some(e=>e.kind==='review'&&e.detail.status==='unavailable')).toBe(true);
      expect(messages[5].ms).toBe(47171);
      expect(events.at(-1).ms).toBe(50812);
    }
  });
}
