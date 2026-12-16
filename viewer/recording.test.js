import {test,expect} from 'bun:test';
import {parseRecording,project} from './recording';
import lookupFiles from '../lookup.js';

for(const id of ['mri','therapy','update']){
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

import {activity} from './recording';
test('show one reply with the review history and no future answers',async()=>{
  const {events}=await Bun.file(new URL('../recordings/update.coin.json',import.meta.url)).json();
  const received=events.findIndex(e=>e.kind==='review');
  const partial=activity(events.slice(0,received),'Insurer');
  expect(partial.find(e=>e.detail.id==='I2').progress).toEqual(['queued','reviewing']);
  expect(partial.some(e=>e.detail.result)).toBe(false);
  const full=activity(events,'Insurer');
  const replies=full.filter(e=>e.detail.id==='I2');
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
  expect(entries[0].diff).toEqual(['next']);
  expect(entries[0].before.next).toBe('Call at 11');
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
