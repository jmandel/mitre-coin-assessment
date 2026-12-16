import React, {useId,useState} from 'react';

const symbols={
  tick:'M4 12l5 5L20 6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
  file:'M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h6',
  person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',
  list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
  reply:'M9 4l-6 6 6 6M3 10h10q7 0 7 9',
  plus:'M4 12h16M12 4v16',
  flag:'M5 21V3c5-4 8 4 15 0v10c-7 4-10-4-15 0',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  down:'M6 9l6 6 6-6',
  edit:'M3 21l5-1L21 7l-4-4L4 16z M14 6l4 4',
  wire:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16'
};
export function Icon({name}){
  return <svg aria-hidden="true" className={'glyph icon-'+name} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={symbols[name]}/></svg>
}
const words={
  id:'ID',taskId:'Linked task',reviewId:'Awaiting review',lastReview:'Review returned',next:'Next step',task:'Task',question:'Question',context:'Background',reason:'Reason',result:'Outcome',wait:'Wait for reviews',query:'Search terms',birthDate:'Date of birth',subjectId:'Subject ID',identifier:'Identifier',system:'System',value:'Value'
};
const names={
  read_order:'Read the signed orders',read_exam:'Read the mobility exam',read_seating:'Read the seating evaluation',check_supplier:'Checked the final chair selection',read_home_visit:'Checked the home assessment',check_benefit:'Checked membership and supplier',read_base_policy:'Checked wheelchair criteria',read_seat_policy:'Checked seating criteria',
  register_request:'Filed the request',record_decision:'Reviewer decision',
  read_booking:'Checked the booking',read_schedule:'Read the schedule',read_chart:'Read the chart',read_orders:'Retrieved the signed order',work_queue:'Checked outstanding work',check_clock:'Checked the time',check_calendar:'Checked availability',call_log:'Read the call log',check_policy:'Checked plan membership',check_rules:'Checked imaging rules',search_archive:'Searched the archive',read_criteria:'Read the requirements',
  add_task:'Created a task',close_task:'Closed a task',update_task:'Updated a task',request_review:'Requested a review',flag_task:'Raised priority',worklist:'Checked the worklist'
};
const safe=x=>typeof x==='string'||typeof x==='number'?x:'';
const fieldName=k=>(Object.hasOwn(words,k)?words[k]:'')||k.replace(/([a-z])([A-Z])/g,'$1 $2').replaceAll('_',' ').replace(/^./,s=>s.toUpperCase());
const entries=v=>Object.entries(v||{}).filter(([,x])=>x!=null&&x!=='');
const valueText=x=>typeof x==='boolean'?(x?'Yes':'No'):String(x);
const object=v=>v!==null&&typeof v==='object';
const count=(n,noun)=>n+' '+noun+(n===1?'':'s');
const labelWho=who=>who==='person'?'Staff reply':who==='script'?'Scripted reply':who==='simulated'?'Simulated reply':'Reviewer reply';
const statusLabel={open:'Open',waiting:'Waiting',closed:'Closed',queued:'Queued',reviewing:'In review',answered:'Answered',unavailable:'Interrupted'};
const noun=t=>t.question?'Review':'Task';
function humanTool(e){return Object.hasOwn(names,e.text)?names[e.text]:fieldName(e.text)}
export function Fields({value,depth=0}){
  if(!object(value))return <span className="plain">{value==null?'—':valueText(value)}</span>;
  if(depth>14)return <small>Further fields are included in the download.</small>;
  if(Array.isArray(value)){
    if(!value.length)return <small>None</small>;
    if(!value.some(object))return <span className="plain">{value.map(valueText).join(', ')}</span>;
    return <div className="repeated">{value.map((v,i)=><Fields key={i} value={v} depth={depth+1}/>)}</div>
  }
  if(!entries(value).length)return <small>None</small>;
  return <dl className="fields">{entries(value).map(([k,v])=><div key={k} className={object(v)?'compound':''}>
    <dt>{Object.hasOwn(words,k)?words[k]:fieldName(k)}</dt><dd><Fields value={v} depth={depth+1}/></dd>
  </div>)}</dl>
}
function Identifier({value}){
  const {system,value:id,...rest}=value;
  return <div className="identifier"><span>{id}</span>{safe(system)&&<small>{system}</small>}{entries(rest).length>0&&<Fields value={rest}/>}</div>
}
export function RecordValue({value,attached,compact}){
  if(!object(value)||!safe(value.resourceType))return <Fields value={value}/>;
  const {resourceType, ...fields}=value;
  const identifiers=Array.isArray(fields.identifier)?fields.identifier:[fields.identifier];
  const canShowIds=identifiers.length>0&&identifiers.every(id=>object(id)&&safe(id.value)&&(!id.system||safe(id.system)));
  if(canShowIds)delete fields.identifier;
  const subject=fields.subject?.identifier;
  const hasSubject=safe(subject?.value)&&Object.keys(fields.subject).length===1;
  if(hasSubject)delete fields.subject;
  const description=safe(fields.code?.text);
  // The wire inspector keeps the complete resource, including coding systems.
  if(attached&&canShowIds&&resourceType==='Patient'&&fields.name?.length===1&&Array.isArray(fields.name[0]?.given)){
    const name=fields.name[0];
    return <Fields value={{name:[...name.given,name.family].map(safe).join(' '),birthDate:safe(fields.birthDate),identifier:identifiers.map(id=>id.value).join(', ')}}/>;
  }
  if(attached&&canShowIds&&resourceType==='DeviceRequest'&&hasSubject&&safe(fields.codeCodeableConcept?.text)){
    if(compact)return <div className="device-line"><b>{safe(fields.codeCodeableConcept.coding?.[0]?.code)}</b> {fields.codeCodeableConcept.text}
      <small>{[identifiers.map(id=>id.value).join(', '),safe(fields.requester?.display),safe(fields.authoredOn)].filter(Boolean).join(' · ')}</small></div>;
    return <Fields value={{device:fields.codeCodeableConcept.text,HCPCS:safe(fields.codeCodeableConcept.coding?.[0]?.code),
      order:safe(fields.groupIdentifier?.value),line:identifiers.map(id=>id.value).join(', '),subjectId:subject.value,
      requester:safe(fields.requester?.display),ordered:safe(fields.authoredOn),status:safe(fields.status)}}/>;
  }
  if(attached&&canShowIds&&resourceType==='ServiceRequest'&&description&&hasSubject&&fields.code.coding?.length&&fields.locationReference?.length){
    const describe=c=>[safe(c?.text),safe(c?.coding?.[0]?.code)].filter(Boolean).join(' · ');
    return <Fields value={{order:identifiers.map(id=>id.value).join(', '),subjectId:subject.value,exam:describe(fields.code),
      reason:describe(fields.reasonCode?.[0]),requester:safe(fields.requester?.display),facility:safe(fields.locationReference[0]?.display),
      date:safe(fields.occurrenceDateTime),quantity:safe(fields.quantityQuantity?.value),status:safe(fields.status)}}/>;
  }
  if(description&&Object.keys(fields.code).length===1)delete fields.code;
  return <div className="resource">
    {attached?(description&&<div className="resource-name">{description}</div>):<div className="resource-name">{resourceType==='ServiceRequest'?'Service request':fieldName(String(resourceType))}{description&&<span> · {description}</span>}</div>}
    {canShowIds&&<div className="idrow"><small>Identifier</small><div>{identifiers.map((id,i)=><Identifier key={i} value={id}/>)}</div></div>}
    {hasSubject&&<div className="idrow"><small>Subject ID</small><Identifier value={subject}/></div>}
    {!!entries(fields).length&&<Fields value={fields}/>}
  </div>
}
export function Document({name,value,access,attached,compact}){
  const letter=name==='authorization.txt'&&typeof value==='string';
  return <div className={letter?'record-doc decision-letter':'record-doc'}>
    <div className="doc-name"><Icon name="file"/><span>{name}</span>{access&&<small>{access}</small>}</div>
    <RecordValue value={value} attached={attached} compact={compact}/>
  </div>
}
export function Wire({title,data,updated}){
  return <details className="wire"><summary><Icon name="wire"/>Inspect {title} JSON<Icon name="down"/></summary>
    {updated&&<small>This example uses the current extension URI. The recorded conversation is unchanged.</small>}
    <pre>{JSON.stringify(data,null,2)}</pre></details>
}
function Status({t}){
  const done=['closed','answered'].includes(t.status);
  return <div className="state-line">
    <span className={'state '+(done?'complete':t.status==='waiting'||t.status==='unavailable'?'held':'')}>
      {done?<Icon name="tick"/>:<span className="pip"/>}{Object.hasOwn(statusLabel,t.status)?statusLabel[t.status]:safe(t.status)}
    </span>
    <span className="reference">{noun(t)} {safe(t.id)}</span>
    {t.priority==='urgent'&&!done&&<span className="high"><Icon name="flag"/>Urgent</span>}
  </div>
}
function Note({title,children,accent=false}){
  return <div className={'note-field'+(accent?' response':'')}><div>{title}</div><div>{children}</div></div>
}
export function Item({item:t,compact=false,full=false,who}){
  if(!object(t)||!safe(t.status)||![t.task,t.question].some(safe))return <Fields value={t}/>;
  const notes={owner:t.owner,next:t.next,reason:t.reason};
  const done=['answered','closed'].includes(t.status);
  return <div className={'work-card'+(compact?' mini':'')}>
    <Status t={t}/>
    <div className="subject">{safe(t.question||t.task)}</div>
    {safe(t.taskId)&&<div className="relation">For task {t.taskId}</div>}
    {safe(t.reviewId)&&<div className="relation">Waiting on review {t.reviewId}</div>}
    {safe(t.lastReview)&&<div className="relation">Review returned · {t.lastReview}</div>}
    {!!entries(notes).length&&<Fields value={notes}/>}
    {!!t.context&&(full?<Note title="Sent to the reviewer"><Fields value={t.context}/></Note>:
      <details className="background"><summary>Context sent to reviewer</summary><Fields value={t.context}/></details>)}
    {!!t.result&&<Note title={!done?'Follow-up':t.question?labelWho(who):'Outcome'} accent><Fields value={t.result}/></Note>}
  </div>
}
function toolKind(e){
  if(e.operation==='worklist'||e.text==='worklist')return 'list';
  if(e.operation==='search'||typeof e.input?.query==='string')return 'search';
  return 'file'
}
function Result({e}){
  if(e.detail?.error)return <Note title="Couldn’t complete this call"><Fields value={e.detail.error}/></Note>;
  if(e.operation==='authorization')return <div className="record-doc"><Fields value={e.detail}/></div>;
  if(toolKind(e)==='list'){
    if(Array.isArray(e.detail.items)){
      return <div className="snapshot">
        <div className="snapshot-title">{count(e.detail.items.length,'item')} at the time of the call</div>
        {e.detail.items.map((item,i)=><Item item={item} key={i} compact/>)}
      </div>
    }
    return <Item item={e.detail} compact full/>;
  }
  return Object.keys(e.detail).length?
    <div>{Object.entries(e.detail).map(([name,value])=><Document key={name} name={name} value={value}/>)}</div>:
    <div className="no-match">No matches</div>
}
function summaryOf(e){
  const t=e.detail,old=e.before;
  if(e.kind==='tool'){
    if(e.operation==='authorization')return {icon:t.authorization?'tick':'clock',title:t.error?'Filing issue':humanTool(e),
      body:safe(t.error)||[safe(t.status),safe(t.authorization)||safe(t.request)].filter(Boolean).join(' · ')};
    if(e.searches){
      const hits=e.searches.filter(s=>Object.keys(s.detail).length&&!s.detail.error);
      return {icon:'search',title:humanTool(e)+' · '+e.searches.length+' searches',body:hits.length?hits.map(s=>'“'+(s.input?.query||'search')+'”').join(', ')+' matched':'No matches'};
    }
    const files=Object.keys(t);
    const items=Array.isArray(t.items)?t.items:null;
    return {icon:toolKind(e),title:humanTool(e),body:safe(t.error)||
      (items?count(items.length,'item'):typeof e.input?.query==='string'?'“'+e.input.query+'” · '+count(files.length,'file'):files.join(' · ')||'No matches')};
  }
  if(e.kind==='review')return {icon:'reply',title:'Review returned',body:t.result,id:e.text};
  const id=t.id;
  if(t.status==='answered')return {id,icon:'reply',title:'Review returned',body:t.result};
  if(t.status==='unavailable')return {id,icon:'flag',title:'Review interrupted',body:t.result};
  if(t.status==='closed')return {id,icon:'tick',title:'Task closed',body:t.result||t.task};
  if(t.priority==='urgent'&&old&&old.priority!==t.priority)return {id,icon:'flag',title:'Priority raised',body:t.reason||t.question||t.task};
  if(t.status==='queued'||e.requested)return {id,icon:'person',title:'Review requested',body:t.question};
  if(t.status==='reviewing')return {id,icon:'person',title:'Review started',body:t.question};
  if(t.reviewId&&t.reviewId!==old?.reviewId)return {id,icon:'clock',title:'Waiting for review '+t.reviewId,body:t.task};
  if(t.lastReview&&t.lastReview!==old?.lastReview)return {id,icon:'reply',title:'Ready for follow-up',body:'The agent has the reply from '+t.lastReview+'.'};
  if(!old)return {id,icon:'plus',title:t.status==='waiting'?'Waiting':'Task created',body:t.task};
  if(old.status!==t.status)return {id,icon:'clock',title:t.status==='waiting'?'Waiting':'Task resumed',body:t.next||t.task};
  if(t.owner&&old.owner!==t.owner)return {id,icon:'person',title:old.owner?'Owner changed':'Assigned',body:t.owner};
  if(old.next!==t.next)return {id,icon:'edit',title:'Next step changed',body:t.next};
  if(old.priority!==t.priority)return {id,icon:'flag',title:'Priority changed',body:t.priority};
  return {id,icon:'edit',title:'Task updated',body:t.reason||t.task};
}
export function Activity({event:e}){
  const [open,setOpen]=useState(false);
  const id=useId(),info=summaryOf(e);
  const t=e.kind==='review'?{...e.ticket,...e.detail,id:e.text}:e.detail;
  const before={};
  for(const key of ['owner','next','priority']){
    if(e.before?.[key]&&e.diff?.includes(key))before[key]=e.before[key];
  }
  return <div data-step={e.through||e.step} id={'activity-'+e.step} className={'activity-row'+(open?' expanded':'')}>
    <button type="button" className="activity-toggle" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls={id}>
      <span className="activity-icon"><Icon name={info.icon}/></span>
      <span><span className="activity-title">{info.title}{info.id&&<small>{info.id}</small>}</span>
        {!open&&info.body&&<span className="snippet">{info.body}</span>}</span><Icon name="down"/>
    </button>
    <div id={id} hidden={!open} className="event-body">
      {open&&e.progress?.length>1&&<div className="review-progress">{e.progress.map((state,i)=><React.Fragment key={i}>{i>0&&<span aria-hidden="true">→</span>}{statusLabel[state]}</React.Fragment>)}</div>}
      {open&&(e.kind==='tool'?<>
        <code>{e.text}</code>
        {(e.searches||[e]).map(call=><div className="lookup" key={call.step}>
          {!!entries(call.input).length&&<Fields value={call.input}/>}
          <Result e={call}/>
        </div>)}
      </>:<>
        <Item item={t} full compact who={e.reviewedBy||t.reviewedBy}/>
        {!!entries(before).length&&<Note title="Previously"><Fields value={before}/></Note>}
      </>)}
    </div>
  </div>
}
function Inputs({event:e}){
  if(e.input===undefined)return <small>Input wasn’t recorded.</small>;
  if(!entries(e.input).length)return null;
  if(e.operation==='worklist'&&e.text!=='worklist'&&!e.detail.error){
    return <details className="background"><summary>Input fields</summary><Fields value={e.input}/></details>
  }
  return <Fields value={e.input}/>
}
export function Call({event:e}){
  const kind=toolKind(e);
  return <article className={'call '+e.who.toLowerCase()}>
    <div className="caller"><span className="call-type"><Icon name={kind}/>{e.who}</span>
      <small>{kind==='search'?'Local search':kind==='list'?'Worklist':e.operation==='authorization'?'Plan record':e.operation==='read'?'File read':'Recorded lookup'}
      {Number.isFinite(e.ms)?' · +'+(e.ms<1000?e.ms+' ms':(e.ms/1000).toFixed(1)+' s'):''}</small></div>
    <div className="call-question"><h3>{humanTool(e)}</h3><code>{e.text}</code>
      <Inputs event={e}/>
    </div>
    <div className="call-result"><Result e={e}/></div>
  </article>
}
