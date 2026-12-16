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
  const lists=[new Map(),new Map()],history=[[],[]],messages=[],calls=[];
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
    if(['review','work','tool'].includes(e.kind))history[i].unshift(e);
    if(e.kind==='done')done=e.text;
  }
  return {lists,history,messages,calls,discovery,done,summary}
}
