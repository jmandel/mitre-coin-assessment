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
