import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal, flushSync} from 'react-dom';
import {create} from 'zustand';
import Definition from './definition';
import {Item,Activity,Call,Wire,Document,RecordValue} from './cards';
import {parseRecording,project,activity} from './recording';

const $=id=>document.getElementById(id);
const sides=['Practice','Insurer'];
const initial={events:[],cursor:0,playing:false,replay:false,view:'all',revision:0};
const useRun=create(set=>({
  ...initial,
  reset:()=>set(s=>({...initial,revision:s.revision+1})),
  append:e=>set(s=>{const events=e.kind==='start'?[e]:[...s.events,e];return {events,cursor:events.length}}),
  load:events=>set(s=>({events,playing:false,replay:true,cursor:events.length,revision:s.revision+1})),
  seek:position=>set(s=>({playing:false,cursor:Math.min(s.events.length,Math.max(1,position))})),
  play:()=>set(s=>({cursor:s.cursor===s.events.length?1:s.cursor,playing:!s.playing})),
  tick:()=>set(s=>s.playing?{cursor:s.cursor+1,playing:s.cursor+1<s.events.length}:{}),
  select:view=>set({view})
}));
const state=useRun.getState;
const terminal=t=>['closed','answered','unavailable'].includes(t.status);
const rank=t=>terminal(t)?4:(t.priority==='urgent'?0:2)+(t.status==='waiting'?1:0);
const action={queued:'Queued for review',reviewing:'Review started',answered:'Review returned',unavailable:'Review interrupted',open:'Task open',waiting:'Waiting',closed:'Task closed'};
const role=i=>i?'insurer':'practice';
function toolTitle(e){
  const query=e.input?.query;
  return e.text+(typeof query==='string'?' (“'+query+'”)':'')
}
function PrivateSide({i,list,events}){
  const replies=new Map(events.filter(e=>e.reviewedBy).map(e=>[e.detail.id,e.reviewedBy]));
  const items=[...list.values()].sort((a,b)=>rank(a)-rank(b));
  return <div className={'desk '+role(i)}>
    <small>Private to the {role(i)}</small><h2>{sides[i]} worklist</h2>
    <div id={role(i)+'Q'}>{items.map(t=><div key={t.id} id={'task-'+t.id} className="ticket"><Item item={t} who={replies.get(t.id)}/></div>)}</div>
    <div className="history" id={role(i)+'History'}>
      {!!events.length&&<div className="activity-header"><h3>Activity</h3><small>Latest first</small></div>}
      {events.map(e=><Activity key={e.step} event={e}/>)}
    </div>
  </div>
}
function Conversation({messages,partial}){
  const feed=useRef();
  const records=messages.flatMap(m=>m.detail.parts.slice(1).filter(p=>p.mediaType==='application/fhir+json'&&p.data?.resourceType));
  useLayoutEffect(()=>{if(partial)feed.current.scrollTop=feed.current.scrollHeight},[messages.length,partial]);
  return <div className="center"><small>Shared between agents</small><h2>Conversation</h2>
    {!!messages.length&&<div className="shared-records">
      {records.length?<button onClick={()=>feed.current.querySelector('[data-fhir]').scrollIntoView({block:'center'})}>
        {records.length} FHIR {records.length===1?'record':'records'} · {Array.from(new Set(records.map(p=>p.data.resourceType))).join(' + ')} ↓
      </button>:messages.every(m=>m.detail.parts.length===1)?'Text only · no attachments':'No FHIR records shared'}
    </div>}
    <ol id="feed" ref={feed} className={partial?'playing':''} aria-live="polite">
      {messages.map(({who,text,detail,wire},index)=><li key={index} id={'message-'+(index+1)} className={who.toLowerCase()}>
        <div className="speaker">{who}<small>Message {index+1}{detail.parts.length===1&&!!records.length?" · Text only":""}</small></div>
        <div className="message">
          <p>{text}</p>
          <div className="attachments">{detail.parts.slice(1).map((p,i)=>{
            const fhir=p.mediaType==='application/fhir+json'&&p.data?.resourceType;
            return <div key={i} data-fhir={fhir||undefined}><Document name={fhir?'FHIR '+fhir:p.filename||'Attached record'} value={p.data??p.text??p.url??p.mediaType} attached={!!fhir}/></div>
          })}</div>
          <Wire title={wire?(wire.method?'A2A request':'A2A response'):'A2A message'} data={wire||detail}/>
        </div>
      </li>)}
    </ol>
  </div>
}
function ToolCalls({calls}){
  const [filter,setFilter]=useState('all');
  const rows=calls.filter(e=>filter==='all'||(filter==='files'?e.operation!=='worklist'&&e.text!=='worklist':e.who===filter));
  return <section className="calls">
    <div className="action"><h2>Private tool calls</h2><select aria-label="Filter tool calls" value={filter} onChange={e=>setFilter(e.target.value)}>
      <option value="all">Both organizations</option><option>Practice</option><option>Insurer</option><option value="files">File reads and searches</option>
    </select></div>
    <p>These results went back to the calling agent. Open a message in the conversation to check which files the agent sent.</p>
    {!rows.length&&<p>No matching calls at this point.</p>}
    {rows.map((e,i)=><Call key={i} event={e}/>)}
  </section>
}
function Playback(){
  const {events,cursor,playing,play,seek,tick}=useRun();
  useEffect(()=>{if(playing){const id=setInterval(tick,1400);return ()=>clearInterval(id)}},[playing,tick]);
  const e=events[cursor-1];
  const label=e.kind==='tool'?toolTitle(e):e.kind==='work'?e.detail.id+' · '+action[e.text]:({start:'Starting worklists',mode:'Run settings',message:'Message sent',discovery:'Agent Card',review:'Staff response',done:'Conversation ended',end:'Final worklists'})[e.kind];
  return createPortal(<>
    <button onClick={()=>seek(cursor-1)} disabled={cursor===1}>← Back</button>
    <button onClick={play} disabled={events.length<2}>{playing?'Pause':cursor===events.length?'Play from start':'Play'}</button>
    <button onClick={()=>seek(cursor+1)} disabled={cursor===events.length}>Next →</button>
    <input type="range" min={1} max={events.length} value={cursor} aria-label="Activity in time order" onInput={e=>seek(+e.target.value)}/>
    <output>{cursor} of {events.length}</output>
    <span className="eventlabel">{e.who&&e.who!=='Lab'?e.who+' · ':''}{label}</span>
  </>,$('playback'))
}
function Viewer(){
  const {events,cursor,view,replay,revision}=useRun();
  const visible=events.slice(0,cursor);
  const {discovery,lists,messages,calls,done,summary}=project(visible);
  useLayoutEffect(()=>{
    for(const id of ['messages','all','tools'])$(id).setAttribute('aria-pressed',String(view===id));
    document.body.classList.toggle('only',view==='messages');
    $('tools').textContent='Tool calls'+(calls.length?' ('+calls.length+')':'');
    $('mode').textContent=events.find(e=>e.kind==='mode')?.text||'';
    $('end').textContent=done;
    if(replay)$('summary').textContent=summary;
  },[events,cursor,view,replay]);
  return <>
    {replay&&<Playback/>}
    <div key={revision}>
      {view==='tools'?<ToolCalls calls={calls}/>:<>
        <div id="discovery">{discovery&&<><span>{discovery.text}</span><Wire title="Agent Card" data={discovery.wire||discovery.detail}/></>}</div>
        <div className="board">
          <section id="worklists" aria-label="Private worklists">{sides.map((name,i)=><PrivateSide key={name} i={i} list={lists[i]} events={activity(visible,name)}/>)}</section>
          <Conversation messages={messages} partial={replay&&cursor<events.length}/>
        </div>
      </>}
    </div>
  </>
}
const definition=$('definition')&&createRoot($('definition'));
flushSync(()=>createRoot($('watch')).render(<Viewer/>));
// Keep the one recording and its cursor mounted while inspecting the source.
function showPanel(){
  const target=location.hash.slice(1), search=$(target)?.closest('.trySearch');
  const archive=!!$('archive'),busy=$('controls')?.disabled;
  if(busy&&!target.startsWith('review-')&&target!=='results')history.replaceState(null,'','#results');
  const ready=archive||!$('results').hidden;
  const fromRun=target==='run-details'&&ready;
  const details=!busy&&(target==='definition'||fromRun||search)&&$('definition').hasChildNodes();
  const run=archive||busy||(ready&&(target==='results'||target.startsWith('review-')));
  if(!archive)$('setup').hidden=!!(run||details);
  $('session').hidden=!!details||!run;
  $('definition').hidden=!details;
  if((details||!run)&&state().playing)state().play();
  if(details){
    if(!archive)for(const el of $('definition').querySelectorAll('.back-link')){
      el.href=fromRun?'#results':'#setup';
      el.textContent=fromRun?'← Back to conversation':'← Back to setup';
    }
    $('definition').focus({preventScroll:true});
    if(search){search.scrollIntoView({block:'center'});search.querySelector('input').focus({preventScroll:true})}
    else window.scrollTo(0,0);
  }else if(target==='setup'||target==='results'){
    const el=run?$('session'):$('setup');
    const title=el.querySelector('h1');
    title.tabIndex=-1;
    title.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
window.showPanel=showPanel;
window.addEventListener('hashchange',showPanel);
for(const id of ['all','messages','tools'])$(id).onclick=()=>state().select(id);
window.renderPrivateRecord=(node,value)=>{
  const root=createRoot(node);
  root.render(<RecordValue value={value}/>);
  return ()=>root.unmount();
};
window.describeScenario=(scenario,config)=>flushSync(()=>definition.render(<Definition scenario={scenario} config={config}/>));
window.resetEvents=()=>state().reset();
window.showEvent=event=>state().append(event);
window.finishRecording=file=>state().load(file.events);

if($('archive')){
  const library=JSON.parse($('archive').textContent);
  const select=$('examples');
  for(const entry of library)select.add(new Option(entry.title,entry.id));
  let current;
  function open(data,title,description){
    const file=parseRecording(data);
    current=data;
    $('problem').textContent='';
    $('recordTitle').textContent=file.scenario?.title||title;
    $('description').textContent=description||file.scenario?.brief||'Earlier event log. Only the events captured in the original run are available.';
    $('recordDate').textContent=file.run?[file.run.mode,new Date(file.createdAt).toLocaleString()].filter(v=>typeof v==='string').join(' · '):'Earlier recording';
    $('export').hidden=false;
    $('results').hidden=false;
    $('snapshotLink').hidden=!file.scenario;
    definition.render(file.scenario?<Definition scenario={file.scenario} archive/>:null);
    state().reset();state().load(file.events);
  }
  select.onchange=()=>{
    const entry=library.find(e=>e.id===select.value);
    if(entry)open(entry.data,entry.title,entry.description);
  };
  $('openFile').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>16*1024*1024)throw Error('Choose a recording smaller than 16 MiB.');
      open(JSON.parse(await file.text()),file.name);
      select.selectedIndex=0;
      $('results').scrollIntoView({block:'start'});
    }catch(err){$('problem').textContent=err instanceof SyntaxError?'This file is not valid JSON.':err.message}
    e.target.value='';
  };
  $('export').onclick=()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}));
    a.download=Array.isArray(current)?'coin-events.json':'replay.coin.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  };
  const requested=new URLSearchParams(location.search).get('recording')||$('archive').dataset.default;
  select.value=library.find(e=>e.id===requested)?.id||library[0].id;
  flushSync(()=>select.onchange());
  showPanel();
  if(/^#activity-[0-9]+$/.test(location.hash)){
    const row=$(location.hash.slice(1));
    if(row){
      flushSync(()=>row.querySelector('button').click());
      requestAnimationFrame(()=>row.scrollIntoView({block:'center'}));
    }
  }
  const view=new URLSearchParams(location.search).get('view');
  if(['tools','messages'].includes(view))flushSync(()=>state().select(view));
  if(/^#message-[0-9]+$/.test(location.hash)){
    requestAnimationFrame(()=>$(location.hash.slice(1))?.scrollIntoView({block:'start'}));
  }
}
