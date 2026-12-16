(()=>{
const $=id=>document.getElementById(id),feed=$('feed');
function select(only){
  document.body.classList.toggle('only',only);
  $('messages').setAttribute('aria-pressed',String(only)); $('all').setAttribute('aria-pressed',String(!only));
}
$('messages').onclick=()=>select(true); $('all').onclick=()=>select(false);
function add(parent,tag,text='',css=''){
  const el=document.createElement(tag);el.textContent=text;el.className=css;parent.append(el);return el
}
function inspect(parent,title,detail){
  const box=add(parent,'details'),summary=add(box,'summary',title);
  add(box,'pre',typeof detail==='string'?detail:JSON.stringify(detail,null,2));
  return summary
}
const action={queued:'Queued for review',reviewing:'Review started',answered:'Review returned',unavailable:'Review interrupted',open:'Task open',waiting:'Waiting',closed:'Task closed'};
function append({who,kind,text,detail,wire}){
  if(kind==='mode'){$('mode').textContent=text;return}
  if(kind==='done'){$('end').textContent=text;return}
  if(kind==='discovery'){inspect($('discovery'),text+' · Agent Card',wire||detail);return}
  if(!['tool','work','message'].includes(kind))return;
  if(kind==='work'||kind==='tool'){
    if(kind==='work')workEvent(who,detail);
    const title=kind==='tool'?text.replaceAll('_',' '):detail.id+' · '+action[text];
    const history=$(who.toLowerCase()+'History');
    if(!history.children.length)add(history,'b','Activity');
    const entry=add(history,'div','','private tool');
    history.children[0].after(entry);
    inspect(entry,title,detail);
    return
  }
  const row=add(feed,'li','',who.toLowerCase());
  add(row,'div',who,'speaker');
  const message=add(row,'div','','message');
  add(message,'p',text);
  const tags=add(message,'div','','tags');
  for(const part of detail.parts)if(part.data?.resourceType||part.filename)add(tags,'span',part.data?.resourceType||part.filename);
  inspect(message,wire?(wire.method?'A2A request · POST /message:send':'A2A response · 200'):'A2A message · '+detail.messageId.slice(-8),wire||detail)
}
function workEvent(who,item){
  const queue=$(who==='Practice'?'practiceQ':'insurerQ');
  const existing=$('task-'+item.id);
  const row=existing||add(queue,'div','','ticket');
  row.id='task-'+item.id;row.replaceChildren();
  const done=['closed','answered','unavailable'].includes(item.status);
  add(row,'b',item.id+' · '+(item.question?'Human review':'Task')+' · '+item.status+(item.priority==='urgent'?' · urgent':''));
  add(row,'p',item.question||item.task,'subject');
  if(item.owner)add(row,'p','Owner · '+item.owner);
  if(item.next)add(row,'p','Next · '+item.next);
  if(item.taskId)add(row,'p','For task '+item.taskId);
  if(item.reviewId)add(row,'p','Waiting on '+item.reviewId);
  if(item.lastReview)add(row,'p','Review returned · '+item.lastReview);
  row.classList.toggle('urgent',item.priority==='urgent'&&!done);
  row.classList.toggle('finished',['closed','answered'].includes(item.status));
  row.dataset.rank=done?4:(item.priority==='urgent'?0:2)+(item.status==='waiting'?1:0);
  [...queue.children].sort((a,b)=>a.dataset.rank-b.dataset.rank).forEach(el=>queue.append(el));
  if(item.context)inspect(row,'Context sent to reviewer',item.context);
  if(item.reason)add(row,'p',item.reason);
  if(item.result)add(row,'p',item.result,'answer');
}
function reset(){
  for(const id of ['feed','discovery','practiceQ','insurerQ','practiceHistory','insurerHistory','end','mode'])$(id).replaceChildren()
}
window.showEvent=append;window.workEvent=workEvent;window.resetEvents=reset;
window.playTrace=(_,events)=>{
  const bar=$('playback'),prev=add(bar,'button','← Back'),play=add(bar,'button','Play from start');
  const next=add(bar,'button','Next →'),range=add(bar,'input'),count=add(bar,'output');
  range.type='range';range.setAttribute('aria-label','Activity in time order');
  range.min=1;range.max=events.length;
  let timer;
  function stop(){clearInterval(timer);timer=null;play.textContent=+range.value===events.length?'Play from start':'Play'}
  function draw(n){
    reset();range.value=n;prev.disabled=n<=1;next.disabled=n>=events.length;
    for(const event of events.slice(0,n))append(event);
    count.textContent=n+' of '+events.length;
    if(!timer||next.disabled)stop();
    const el=feed.lastElementChild;
    if(el&&n<events.length){feed.classList.add('playing');feed.scrollTop=feed.scrollHeight}
    else feed.classList.remove('playing');
  }
  range.oninput=()=>{stop();draw(+range.value)};
  prev.onclick=()=>{stop();draw(+range.value-1)};
  next.onclick=()=>{stop();draw(+range.value+1)};
  play.onclick=()=>{
    if(timer)return stop();
    if(+range.value===events.length)draw(1);
    play.textContent='Pause';
    timer=setInterval(()=>draw(+range.value+1),1450);
  };
  draw(events.length)
}
})();
