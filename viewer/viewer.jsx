import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal, flushSync} from 'react-dom';
import {create} from 'zustand';
import Definition from './definition';
import {Item,Activity,Call,Wire,Document,RecordValue} from './cards';
import {parseRecording,project,timeline} from './recording';

const $=id=>document.getElementById(id);
const sides=['Practice','Insurer'];
const views=['all','messages','queues','tools'];
const initial={run:null,events:[],cursor:0,playing:false,replay:false,view:'all',revision:0};
const useRun=create(set=>({
  ...initial,
  reset:()=>set(s=>({...initial,revision:s.revision+1})),
  append:e=>set(s=>{const events=e.kind==='start'?[e]:[...s.events,e];return {events,cursor:events.length}}),
  load:({events,run})=>set(s=>({events,run,playing:false,replay:true,cursor:events.length,revision:s.revision+1})),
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
function Worklists({lists,events,replay}){
  const atEnd=events.at(-1)?.kind==='end'||events.at(-1)?.kind==='done';
  return <section className="queue-view">
    <h2>{atEnd?'Final worklists':replay?'Worklists at step '+events.length:'Current worklists'}</h2>
    <p>Each team keeps its own tasks. Open items appear first. Choose All activity to see when a task changed.</p>
    <div id="worklists">{sides.map((name,i)=>{
      const replies=new Map(events.filter(e=>e.who===name&&e.kind==='review').map(e=>[e.text,e.detail.reviewedBy]));
      const items=[...lists[i].values()].sort((a,b)=>rank(a)-rank(b));
      return <div key={name} className={'desk '+role(i)}>
        <h3>{name}</h3>
        <div id={role(i)+'Q'}>{items.map(t=><div key={t.id} id={'task-'+t.id} className="ticket"><Item item={t} who={replies.get(t.id)}/></div>)}</div>
      </div>
    })}</div>
  </section>
}
function Rail({group}){
  return <div role="group" className={'rail '+group.who.toLowerCase()} aria-label={group.who+' private activity'}>
    <div className="rail-label">{group.who} · private</div>
    {group.entries.map(e=>e.kind==='start'
      ?<div className="initial" data-step={e.step} key={e.step}>
         <div className="rail-caption">On the worklist at the start</div>
         {e.items.map(t=><Item item={t} key={t.id} compact/>)}
       </div>
      :<Activity key={e.step} event={e}/>)}
  </div>
}
function Attachments({parts}){
  const compact=parts.length>4;
  const names={'home.txt':'Home assessment','exam.txt':'Mobility exam','selection.txt':'Supplier selection','seating.txt':'Seating evaluation','order-note.txt':'Order confirmation'};
  return <div className={'attachments'+(compact?' packet':'')}>{parts.map((p,i)=>{
    const fhir=p.mediaType==='application/fhir+json'&&p.data?.resourceType;
    const title=fhir?'FHIR '+fhir:p.filename||'Attached record';
    if(compact&&p.filename&&p.text&&p.filename!=='authorization.txt'){
      return <details key={i} className="supporting">
        <summary>{Object.hasOwn(names,p.filename)?names[p.filename]:p.filename}{Object.hasOwn(names,p.filename)&&<small>{p.filename}</small>}</summary>
        <div className="plain">{p.text}</div>
      </details>
    }
    return <div key={i} data-fhir={fhir||undefined}><Document name={title} value={p.data??p.text??p.url??p.mediaType} attached={!!fhir} compact={compact}/></div>
  })}</div>
}
function Post({event:{who,text,detail,wire,ms},number,step}){
  const timed=useRun(s=>s.run?.mode==='live');
  const updated=useRun(s=>s.run?.extensionUriUpdated===true);
  return <article id={'message-'+number} data-step={step} className={'post '+who.toLowerCase()}>
    <div className="speaker">{who}<small>Message {number}{timed&&Number.isFinite(ms)?' · '+(ms/1000).toFixed(1)+' s':''}{detail.parts.length===1?' · Text only':''}</small></div>
    <div className="message">
      <p>{text}</p>
      <Attachments parts={detail.parts.slice(1)}/>
      <Wire title={wire?(wire.method?'A2A request':'A2A response'):'A2A message'} data={wire||detail} updated={updated&&wire?.method}/>
    </div>
  </article>
}
function Conversation({events,messages,only,replay}){
  const feed=useRef();
  const rows=timeline(events);
  const records=messages.flatMap(m=>m.detail.parts.slice(1).filter(p=>p.mediaType==='application/fhir+json'&&p.data?.resourceType));
  const done=['done','end'].includes(events.at(-1)?.kind);
  const current=events.length;
  const previous=useRef(current);
  useLayoutEffect(()=>{
    const changed=previous.current!==current;
    previous.current=current;
    if(!changed||!replay||$('session').hidden||$('pending').childElementCount)return;
    const event=feed.current.querySelector('[data-step="'+current+'"]');
    if(!event&&current>3)return;
    const target=event||feed.current;
    const {top,bottom}=target.getBoundingClientRect();
    const limit=$('timelineControls').offsetHeight;
    if(!event||top<limit||bottom>window.innerHeight){
      const offset=event&&bottom>window.innerHeight?Math.max(limit+20,window.innerHeight-(bottom-top)-55):limit+20;
      window.scrollBy(0,top-offset);
    }
  },[current,replay]);
  return <section className="board">
    <div className="board-head">
      {!only&&<div className="practice"><small>Private activity</small><h2>Practice</h2></div>}
      <div className="shared">
        <small>Shared between agents</small><h2>Conversation</h2>
        {!!records.length&&<div className="shared-records">
          <button onClick={()=>feed.current.querySelector('[data-fhir]').scrollIntoView({block:'center'})}>
            {records.length} FHIR {records.length===1?'record':'records'} · {Array.from(new Set(records.map(p=>p.data.resourceType))).join(' + ')} ↓
          </button>
        </div>}
      </div>
      {!only&&<div className="insurer"><small>Private activity</small><h2>Insurer</h2></div>}
    </div>
    <ol id="feed" ref={feed} aria-label="Conversation in time order" aria-live="polite">
      {rows.map(({groups,message,step},i)=>only&&!message?null:
        <li className={'turn'+(message?'':' trailing')} key={i}>
          {!only&&groups.map((group,j)=><Rail key={j} group={group}/>)}
          {message?<Post event={message} step={step} number={i+1}/>:
            <div className="tail">{done?(i?'After the last message':'No messages sent'):(i?'Since message '+i:'Before the first message')}</div>}
        </li>)}
    </ol>
  </section>
}
function ToolCalls({calls}){
  const [filter,setFilter]=useState('all');
  const rows=calls.filter(e=>filter==='all'||(filter==='files'?!['worklist','authorization'].includes(e.operation)&&e.text!=='worklist':e.who===filter));
  return <section className="calls">
    <div className="action"><h2>Private tool calls</h2><select aria-label="Filter tool calls" value={filter} onChange={e=>setFilter(e.target.value)}>
      <option value="all">Both organizations</option><option>Practice</option><option>Insurer</option><option value="files">File reads and searches</option>
    </select></div>
    <p>Each side uses its own tools. Check the conversation to see which records it sent to the other side.</p>
    {!rows.length&&<p>No matching calls at this point.</p>}
    {rows.map((e,i)=><Call key={i} event={e}/>)}
  </section>
}
function Playback(){
  const {events,cursor,playing,play,seek,tick}=useRun();
  useEffect(()=>{if(playing){const id=setInterval(tick,1400);return ()=>clearInterval(id)}},[playing,tick]);
  const e=events[cursor-1];
  const label=e.kind==='tool'?toolTitle(e):e.kind==='work'?e.detail.id+' · '+action[e.text]:({start:'Starting worklists',mode:'Run settings',message:'Message sent',discovery:'Agent Card',review:'Staff response',done:'Conversation ended',end:'End of recording'})[e.kind];
  return createPortal(<>
    <button onClick={()=>seek(cursor-1)} disabled={cursor===1}>← Back</button>
    <button onClick={play} disabled={events.length<2}>{playing?'Pause':cursor===events.length?'Play from start':'Play'}</button>
    <button onClick={()=>seek(cursor+1)} disabled={cursor===events.length}>Next →</button>
    <input type="range" min={1} max={events.length} value={cursor} aria-label="Activity in time order" onInput={e=>seek(+e.target.value)}/>
    <output>{cursor} of {events.length}</output>
    <span className="eventlabel">{e.who&&e.who!=='Lab'?e.who+' · ':''}{label}</span>
  </>,$('playback'))
}
function RunInfo({run,events,discovery}){
  const mode=events.find(e=>e.kind==='mode')?.text;
  let description=mode;
  if(Array.isArray(run?.models)&&run.models.length===2&&run.models.every(name=>typeof name==='string')){
    const [a,b]=run.models;
    const agents=a===b?'Both agents · '+a:'Practice · '+a+'  /  Insurer · '+b;
    const staff=Array.isArray(run.reviewers)?run.reviewers.flatMap((name,i)=>name&&sides[i]?[sides[i]+' reviewer · '+(name==='person'?'human':'simulated')]:[]):[];
    description=[agents,...staff].join('   /   ');
  }else if(run?.mode==='scripted')description='Scripted exercise · no model calls';
  return <div className="run-info">
    <span id="mode">{typeof run?.transport==='string'&&description!==mode?'A2A over '+run.transport+' · ':''}{description}</span>
    <div id="discovery">{discovery&&<><span>{discovery.text}</span><Wire title="Agent Card" data={discovery.wire||discovery.detail} updated={run?.extensionUriUpdated===true}/></>}</div>
  </div>
}
function Viewer(){
  const {events,cursor,view,replay,revision,run}=useRun();
  const visible=events.slice(0,cursor);
  const {discovery,lists,messages,calls,done,summary}=project(visible);
  useLayoutEffect(()=>{
    for(const id of views)$(id).setAttribute('aria-pressed',String(view===id));
    document.body.classList.toggle('only',view==='messages');
    $('tools').textContent='Tool calls'+(calls.length?' ('+calls.length+')':'');
    const reviewWarning=done==='One or more reviews could not be completed. Check the worklists.';
    const delivered=messages.some(m=>m.who==='Insurer'&&m.detail.parts.some(p=>p.filename==='authorization.txt'));
    $('end').textContent=reviewWarning&&delivered?'A review attempt went unanswered. The insurer subsequently delivered the authorization letter. Check the final worklists.':done;
    if(replay)$('summary').textContent=summary;
  },[events,cursor,view,replay]);
  return <>
    {replay&&<Playback/>}
    <div key={revision}>
      {view==='tools'?<ToolCalls calls={calls}/>:view==='queues'?<Worklists events={visible} lists={lists} replay={replay}/>:<>
        <RunInfo events={events} run={run} discovery={discovery}/>
        <Conversation events={visible} messages={messages} only={view==='messages'} replay={replay}/>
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
document.querySelector('.skip').onclick=event=>{
  event.preventDefault();
  const main=$('main');
  main.tabIndex=-1;
  main.focus({preventScroll:true});
  main.scrollIntoView({block:'start'});
};
// When the transcript controls are pinned, keep the reader at the same
// message across views. A snapshot or a list of calls starts at its heading.
let bookmark;
for(const id of views)$(id).onclick=()=>{
  const {view,revision,cursor}=state();
  if(view===id)return;
  const controls=$('timelineControls');
  const pinned=controls.getBoundingClientRect().top<=1;
  if(view==='all'||view==='messages'){
    const turn=[...document.querySelectorAll('#feed .turn')].find(el=>el.getBoundingClientRect().bottom>controls.offsetHeight);
    bookmark={id:turn?.querySelector('.post')?.id,revision,cursor};
  }
  flushSync(()=>state().select(id));
  if(!pinned)return;
  const resume=bookmark?.revision===revision&&bookmark.cursor===cursor&&bookmark.id;
  const target=(resume&&$(resume)?.closest('.turn'))||$('watch');
  window.scrollBy(0,target.getBoundingClientRect().top-controls.offsetHeight-8);
};
window.renderPrivateRecord=(node,value)=>{
  const root=createRoot(node);
  root.render(<RecordValue value={value}/>);
  return ()=>root.unmount();
};
window.describeScenario=(scenario,config)=>flushSync(()=>definition.render(<Definition scenario={scenario} config={config}/>));
window.resetEvents=()=>state().reset();
window.showEvent=event=>state().append(event);
window.finishRecording=file=>state().load(file);

if($('archive')){
  const library=JSON.parse($('archive').textContent);
  const select=$('examples');
  for(const entry of library)select.add(new Option(entry.title,entry.id));
  let current;
  function open(data,title,description,bundled=false){
    const file=parseRecording(data);
    current=data;
    $('problem').textContent='';
    $('recordTitle').textContent=file.scenario?.title||title;
    $('description').textContent=description||file.scenario?.brief||'Earlier event log. Only the events captured in the original run are available.';
    const recorded=new Date(file.createdAt);
    const kind=file.run?.mode==='live'?'Live recording':file.run?.mode==='scripted'?'Guided exercise':'Recording';
    $('recordDate').textContent=Number.isNaN(recorded.getTime())?kind:kind+' · '+recorded.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
    $('recordDate').title=Number.isNaN(recorded.getTime())?'':recorded.toLocaleString();
    $('export').hidden=false;
    $('results').hidden=false;
    $('snapshotLink').hidden=!file.scenario;
    $('caseGuide').hidden=!bundled||!['authorization','wheelchair'].includes(file.scenario?.id);
    if(!$('caseGuide').hidden)$('caseGuide').href=file.scenario.id+'.html';
    $('newRun').hidden=!bundled||!file.scenario;
    if(bundled&&file.scenario)$('newRun').href='run.html?scenario='+encodeURIComponent(file.scenario.id);
    definition.render(file.scenario?<Definition scenario={file.scenario} archive/>:null);
    state().reset();state().load(file);
  }
  select.onchange=event=>{
    const entry=library.find(e=>e.id===select.value);
    if(entry)open(entry.data,entry.title,entry.description,true);
    if(event&&location.protocol!=='file:'){
      const url=new URL(location.href);
      url.searchParams.set('recording',entry.id);
      url.searchParams.delete('view');
      url.hash='';
      history.replaceState(null,'',url);
    }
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
  if(views.includes(view))flushSync(()=>state().select(view));
  if(/^#message-[0-9]+$/.test(location.hash)){
    requestAnimationFrame(()=>$(location.hash.slice(1))?.scrollIntoView({block:'start'}));
  }
}
