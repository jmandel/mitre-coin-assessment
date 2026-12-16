const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string';
const validItem=t=>object(t)&&text(t.id)&&text(t.status)&&
  ['priority','result','question','task','owner','next','taskId','reviewId','lastReview','reason'].every(k=>t[k]==null||text(t[k]));

export function parseRecording(data) {
  // Old exports contained a bare array. Preserve those events without inventing inputs.
  const legacy=Array.isArray(data);
  const file=legacy?{events:data}:data;
  if(!legacy&&(file?.format!=='coin-recording'||file.version!==1))
    throw Error('Choose a COIN recording (.coin.json) or an older event log.');
  const events=file.events;
  if(!Array.isArray(events)||events.length===0||events.length>10000)
    throw Error('A recording must contain 1 to 10,000 events.');
  if(!legacy){
    const s=file.scenario;
    if(!object(file.run)||!text(file.createdAt)||!object(s)||!text(s.title)||!text(s.id)||!text(s.brief)||!text(s.check)||
      events[0].kind!=='start'||events.at(-1).kind!=='end')throw Error('The recording is incomplete.');
    for(const a of [s.practice,s.insurer]){
      if(!object(a)||!text(a.skill)||(a.policy!=null&&!text(a.policy))||!object(a.files)||
        !Array.isArray(a.tools)||!a.tools.every(t=>object(t)&&text(t.name)&&text(t.description)&&Array.isArray(t.files)&&t.files.every(text)&&(!t.attach||Array.isArray(t.attach)&&t.attach.every(text)))||
        a.reviewer&&(!text(a.reviewer.brief)||!object(a.reviewer.files))||
        a.tasks&&(!Array.isArray(a.tasks)||!a.tasks.every(t=>object(t)&&text(t.task)&&(!t.priority||text(t.priority)))))
        throw Error('The recording contains an incomplete scenario.');
    }
  }
  let stamp=0;
  events.forEach((e,i)=>{
    const bad=()=>{throw Error('Invalid recording event '+(i+1)+'.')};
    if(!object(e)||!['mode','start','end','tool','work','review','done','discovery','message'].includes(e.kind))bad();
    if(!legacy&&(!Number.isFinite(e.ms)||e.ms<stamp))bad();
    stamp=e.ms;
    if(e.kind==='start'||e.kind==='end'){
      if(!Array.isArray(e.worklists)||e.worklists.length!==2||!e.worklists.every(list=>Array.isArray(list)&&list.every(validItem)))bad();
      if(e.summary!=null&&!text(e.summary))bad();
      return;
    }
    if(!text(e.text))bad();
    if(['work','message','review','tool'].includes(e.kind)&&!['Practice','Insurer'].includes(e.who))bad();
    if(e.kind==='work'&&!validItem(e.detail))bad();
    if(e.kind==='message'&&(!object(e.detail)||!text(e.detail.messageId)||!Array.isArray(e.detail.parts)||!e.detail.parts.every(p=>object(p)&&(!p.filename||text(p.filename))&&(!p.data?.resourceType||text(p.data.resourceType)))))bad();
    if(e.kind==='tool'&&!object(e.detail))bad();
    if(e.kind==='review'&&(!text(e.detail?.result)||!text(e.detail?.reviewedBy)))bad();
  });
  return file;
}
export function project(events){
  const lists=[new Map(),new Map()],messages=[],calls=[];
  let discovery,done='',summary='';
  for(const e of events){
    const i=e.who==='Practice'?0:1;
    if(e.kind==='start'||e.kind==='end'){
      e.worklists.forEach((items,j)=>{lists[j]=new Map(items.map(t=>[t.id,t]))});
      summary=e.summary||'';
    }
    if(e.kind==='discovery')discovery=e;
    if(e.kind==='message')messages.push(e);
    if(e.kind==='work')lists[i].set(e.detail.id,e.detail);
    if(e.kind==='tool')calls.push(e);
    if(e.kind==='done')done=e.text;
  }
  return {lists,messages,calls,discovery,done,summary}
}

// Keep the complete timeline for playback. The activity list describes each
// change once, using only information available at the current playback step.
const tracked=['status','priority','owner','next','reviewId','lastReview','reason','result','question','task','context','taskId'];
export function activity(events,side){
  const items=new Map(),changes=[],reviews=new Map(),progress=new Map();
  let boundary=0;
  events.forEach((e,index)=>{
    if(e.kind==='start'){
      for(const t of e.worklists[side==='Practice'?0:1])items.set(t.id,t);
    }
    if(e.kind==='message')boundary=index+1;
    if(e.who!==side)return;
    const entry={...e,step:index+1};
    if(e.kind==='tool'){
      // The work event already contains the result of a successful mutation.
      if(e.operation==='worklist'&&e.text!=='worklist'&&e.detail.id&&!e.detail.error){
        const prev=changes.at(-1);
        if(prev?.kind==='work'&&prev.step>boundary&&prev.detail.id===e.detail.id){
          prev.tool=e.text;prev.through=entry.step;
          return;
        }
      }
      changes.push(entry);
    }
    if(e.kind==='review'){
      reviews.set(e.text,entry);
      changes.push({...entry,ticket:items.get(e.text)});
    }
    if(e.kind==='work'){
      const t=e.detail;
      const before=items.get(t.id);
      items.set(t.id,t);
      const diff=tracked.filter(k=>t[k]!==before?.[k]);
      if(!diff.length)return;
      const review=reviews.get(t.id);
      if(review&&review.detail.status===t.status&&review.detail.result===t.result){
        reviews.delete(t.id);
        if(review.step>boundary){
          const duplicate=changes.findIndex(c=>c.step===review.step);
          if(duplicate>=0)changes.splice(duplicate,1);
        }
        entry.reviewedBy=review.detail.reviewedBy;
      }
      if(t.question&&['queued','reviewing','answered','unavailable'].includes(t.status)){
        const path=progress.get(t.id)||[];
        entry.progress=path.at(-1)===t.status?path:[...path,t.status];
        progress.set(t.id,entry.progress);
        // Queueing and taking the same ticket often happen together. The
        // question still belongs before the reply, even within one turn.
        const previous=changes.at(-1);
        if(t.status==='reviewing'&&previous?.detail.id===t.id&&previous.detail.status==='queued'&&previous.step>boundary){
          changes.pop();
          entry.requested=true;
        }
      }
      changes.push({...entry,before,diff});
    }
  });
  return changes;
}

// Each message ends one interval. Keep any work after the final message in
// its own interval. In particular, a ticket can outlive the message it prompted.
export function timeline(events){
  const actions=['Practice','Insurer'].flatMap(side=>activity(events,side));
  const byStep=new Map(actions.map(e=>[e.step,e]));
  const rows=[];
  let groups=[];
  function append(e){
    if(groups.at(-1)?.who!==e.who)groups.push({who:e.who,entries:[]});
    const entries=groups.at(-1).entries;
    const prior=entries.at(-1);
    if(e.kind==='tool'&&e.operation==='search'&&prior?.kind==='tool'&&prior.text===e.text&&prior.operation==='search'){
      prior.searches??=[{...prior}];
      prior.searches.push(e);
      prior.through=e.step;
    }else entries.push(e);
  }
  events.forEach((event,index)=>{
    const step=index+1;
    if(event.kind==='start'){
      event.worklists.forEach((items,i)=>{
        if(items.length)append({kind:'start',step,who:i?'Insurer':'Practice',items});
      });
    }
    if(byStep.has(step))append(byStep.get(step));
    if(event.kind==='message'){
      rows.push({groups,message:event,step});
      groups=[];
    }
  });
  if(groups.length)rows.push({groups});
  return rows;
}
