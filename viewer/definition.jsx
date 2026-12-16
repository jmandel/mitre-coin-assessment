import React, {useState} from 'react';
import {Document} from './cards';
import lookupFiles from '../lookup.js';

const repo='https://github.com/jmandel/mitre-coin-assessment/blob/main/';
export function Source({path,children}){
  return <a target="_blank" rel="noreferrer" href={repo+path}>{children} ↗</a>
}
function Files({files,tools}){
  return Object.entries(files||{}).map(([name,value])=>{
    const attachments=tools?.filter(t=>t.attach?.includes(name)).map(t=>t.name);
    const access=tools?(attachments.length?'May attach after '+attachments.join(' or '):'Private file'):'Reviewer only';
    return <Document key={name} name={name} access={access} value={value}/>
  })
}
function TrySearch({actor,tool,side}){
  const [query,setQuery]=useState('');
  const hits=query.trim()?lookupFiles(actor.files,tool,{query}):null;
  const id=side.toLowerCase()+'-'+tool.name;
  return <div className="trySearch" id={id}>
    <label htmlFor={id+'-query'}>Try this search</label>
    <input id={id+'-query'} type="search" value={query} maxLength={160} onChange={e=>setQuery(e.target.value)} placeholder="Type one or more words" autoComplete="off"/>
    <small>Runs locally. This won’t change the conversation.</small>
    <div aria-live="polite">
      {hits&&(Object.keys(hits).length?Object.entries(hits).map(([name,value])=><Document key={name} name={name} value={value}/>):<p>No files match these terms.</p>)}
    </div>
  </div>
}
function Actor({actor,side,archive}){
  const review=actor.reviewer;
  return <section className={side.toLowerCase()}>
    <h3>{side}</h3>
    <h4>Goal and role</h4><p>{actor.skill}</p>
    <h4>Local policy</h4><p>{actor.policy||'No additional policy.'}</p>
    <h4>Starting worklist</h4>
    {actor.tasks?.length?actor.tasks.map((t,i)=><p key={i}><b>{t.priority||'normal'}</b> · {t.task}</p>):<p>Empty at the start of a fresh run.</p>}
    <h4>Scenario tools</h4>
    {!actor.tools.length&&<p>No additional tools.</p>}
    {actor.tools.map(t=><div className="def-tool" key={t.name}>
      <code>{t.name}({t.kind==='search'?'query':''})</code><p>{t.description}</p>
      <p>{t.kind==='search'?'Searches':'Reads'} {t.files.join(', ')}.</p>
      {!archive&&t.kind==='search'&&<TrySearch actor={actor} tool={t} side={side}/>}
    </div>)}
    <h4>Files available through tools</h4>
    {Object.keys(actor.files).length?<Files files={actor.files} tools={actor.tools}/>:<p>No files.</p>}
    <h4>Staff reviewer</h4>
    <p>{review?review.brief:'No staff reviewer for this side.'}</p>
    {review&&<Files files={review.files}/>}
  </section>
}
export default function Definition({scenario:s,config,archive=false}){
  const {uploaded,common,reviewerGuide,tools,exercise}=config||{};
  return <>
    <div className="definitionHead"><span className="eyebrow">{archive?'Recorded scenario':'Scenario definition'} · {s.id}</span>
      <h2>{s.title}</h2>
      <p>{s.brief}</p>
      <div className="action">{!archive&&<a href="#scenario">↑ Back to setup</a>}
      {!archive&&!uploaded&&<Source path={'scenarios/'+s.id+'.json'}>Scenario JSON</Source>}
      {!archive&&exercise&&<Source path="exercises.js">Offline script</Source>}
      <Source path="runner.js">Live runner</Source><Source path="lookup.js">File and search tools</Source></div>
    </div>
    <p>Each agent starts with its role, policy and worklist. A read tool returns its listed files. A search tool returns files containing all the query words, ignoring case and treating “fall” and “autumn” as equivalent. All records are fictional and local.</p>
    <p>Agents can attach only files their tools returned and marked for sharing. Staff reviewers get their own records and the question the agent sent them.</p>
    <div className="actors" key={s.id}><Actor side="Practice" archive={archive} actor={s.practice}/><Actor side="Insurer" archive={archive} actor={s.insurer}/></div>
    <h3>What to check afterwards</h3><p>{s.check}</p>
    {tools&&<>
      <h3>What the live runner adds</h3>
      <p>The scenario supplies the facts. The agents decide when to look things up and what to send. The offline exercise follows a separate script.</p>
      <div className="common-tools">
        {tools.filter(t=>t.name!=='request_review'||s.practice.reviewer||s.insurer.reviewer).map(t=><div key={t.name}><code>{t.name}</code><span>{t.description}</span></div>)}
        <div><code>send_message</code><span>Send words and selected attachments to the other organization.</span></div>
        <div><code>finish</code><span>End the conversation and summarize the result for the practice.</span></div>
      </div>
      <h4>Shared instructions for the agents</h4><p>{common}</p>
      {(s.practice.reviewer||s.insurer.reviewer)&&<><h4>Instructions for simulated reviewers</h4><p>{reviewerGuide}</p></>}
    </>}
    <div className="action definition-footer">
      {!archive&&<a href="#scenario">↑ Back to setup</a>}
      <button onClick={()=>{
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));
        link.download='scenario.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      }}>Download scenario JSON</button>
    </div>
  </>
}
