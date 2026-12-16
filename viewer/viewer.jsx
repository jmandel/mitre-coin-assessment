import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal, flushSync} from 'react-dom';
import {create} from 'zustand';
import Definition, {Data} from './definition';
import {parseRecording,project} from './recording';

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
function Inspect({title,data}){
  return <details><summary>{title}</summary><Data value={data}/></details>
}
function Ticket({item:t}){
  return <div id={'task-'+t.id} className={'ticket'+(t.priority==='urgent'&&!terminal(t)?' urgent':'')+(['closed','answered'].includes(t.status)?' finished':'')}>
    <b>{t.id} · {t.question?'Human review':'Task'} · {t.status}{t.priority==='urgent'?' · urgent':''}</b>
    <p className="subject">{t.question||t.task}</p>
    {t.owner&&<p>Owner · {t.owner}</p>}{t.next&&<p>Next · {t.next}</p>}
    {t.taskId&&<p>For task {t.taskId}</p>}{t.reviewId&&<p>Waiting on {t.reviewId}</p>}
    {t.lastReview&&<p>Review returned · {t.lastReview}</p>}
    {t.context&&<Inspect title="Context sent to reviewer" data={t.context}/>}
    {t.reason&&<p>{t.reason}</p>}{t.result&&<p className="answer">{t.result}</p>}
  </div>
}
function toolTitle(e){
  const query=e.input?.query;
  return e.text+(typeof query==='string'?' (“'+query+'”)':'')
}
function PrivateSide({i,list,events}){
  const items=[...list.values()].sort((a,b)=>rank(a)-rank(b));
  return <div className={'desk '+role(i)}>
    <small>Private to the {role(i)}</small><h2>{sides[i]} worklist</h2>
    <div id={role(i)+'Q'}>{items.map(t=><Ticket key={t.id} item={t}/>)}</div>
    <div className="history" id={role(i)+'History'}>
      {!!events.length&&<b>Activity</b>}
      {events.map((e,n)=><div className="private tool" key={events.length-n}>
        <Inspect title={e.kind==='tool'?toolTitle(e):e.kind==='review'?e.text+' · Answer from '+e.detail.reviewedBy:e.detail.id+' · '+(action[e.text]||e.text)}
          data={e.kind==='tool'?{input:e.input,result:e.detail}:e.detail}/>
      </div>)}
    </div>
  </div>
}
function Conversation({messages,partial}){
  const feed=useRef();
  useLayoutEffect(()=>{if(partial)feed.current.scrollTop=feed.current.scrollHeight},[messages.length,partial]);
  return <div className="center"><small>Shared between agents</small><h2>Conversation</h2>
    <ol id="feed" ref={feed} className={partial?'playing':''} aria-live="polite">
      {messages.map(({who,text,detail,wire},index)=><li key={index} className={who.toLowerCase()}>
        <div className="speaker">{who}</div>
        <div className="message">
          <p>{text}</p>
          <div className="tags">{detail.parts.slice(1).map((p,i)=><span key={i}>{p.data?.resourceType||p.filename||'Attachment'}</span>)}</div>
          <Inspect title={wire?(wire.method?'A2A request · POST /message:send':'A2A response · 200'):'A2A message · '+detail.messageId.slice(-8)} data={wire||detail}/>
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
    {rows.map((e,i)=><article key={i} className={'call '+e.who.toLowerCase()}>
      <div><b>{e.who}</b><small>{e.operation==='search'?'Local search':e.operation==='read'?'File read':e.operation==='worklist'?'Task tool':'Recorded call'}{Number.isFinite(e.ms)?' · +'+(e.ms/1000).toFixed(1)+'s':''}</small></div>
      <div><code>{e.text}</code><h3>Input</h3>
        {e.input===undefined?<p>This recording predates input logging.</p>:Object.keys(e.input||{}).length?<Data value={e.input}/>:<p>No arguments</p>}
      </div>
      <div><h3>Result</h3>
        {!Object.keys(e.detail).length?<p>No matches</p>:e.operation==='worklist'||e.text==='worklist'?<Data value={e.detail}/>:Object.entries(e.detail).map(([file,value])=><div key={file}><b>{file}</b><Data value={value}/></div>)}
      </div>
    </article>)}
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
  const snapshot=project(events.slice(0,cursor));
  const {discovery,lists,history,messages,calls,done,summary}=snapshot;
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
        <div id="discovery">{discovery&&<Inspect title={discovery.text+' · Agent Card'} data={discovery.wire||discovery.detail}/>}</div>
        <div className="board">
          <section id="worklists" aria-label="Private worklists">{sides.map((name,i)=><PrivateSide key={name} i={i} list={lists[i]} events={history[i]}/>)}</section>
          <Conversation messages={messages} partial={replay&&cursor<events.length}/>
        </div>
      </>}
    </div>
  </>
}
const definition=$('definition')&&createRoot($('definition'));
createRoot($('watch')).render(<Viewer/>);
for(const id of ['all','messages','tools'])$(id).onclick=()=>state().select(id);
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
    $('description').textContent=file.scenario?.brief||description||'Earlier event log. Only the events captured in the original run are available.';
    $('check').textContent=file.scenario?.check||'';
    $('recordDate').textContent=file.run?[file.run.mode,new Date(file.createdAt).toLocaleString()].filter(v=>typeof v==='string').join(' · '):'Earlier recording';
    $('export').hidden=false;
    $('results').hidden=false;
    $('definition').hidden=!file.scenario;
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
  select.onchange();
  if(new URLSearchParams(location.search).get('view')==='tools')state().select('tools');
}
