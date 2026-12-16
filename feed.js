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
let shown=0,finished=false,round=0;
let labels;
const sides={};
function start(){
  const row=add(feed,'li'),heading=add(row,'h2');
  add(heading,'span',String(++round).padStart(2,'0'));
  heading.append('Exchange '+round);
  const pair=add(row,'div','','pair');
  for(const who of ['Practice','Insurer']){
    const pane=add(pair,'article','',who.toLowerCase());
    const speaker=add(pane,'div',who,'speaker');
    add(speaker,'small',labels[who==='Practice'?0:1]);
    sides[who]={pane,tools:add(pane,'div','','private')};
    if(who==='Practice'){
      const arrow=add(pair,'div','','direction');
      arrow.innerHTML='<svg viewBox="0 0 34 24" aria-hidden="true"><path d="M1 18Q7 20 18 12" stroke="#bd512e" stroke-dasharray="2 2" fill="none"/><path d="M10 8L33 2 23 21 20 13Z" fill="#c64c23"/><path d="M17 12L33 2 20 14 18 18Z" fill="#f9ad78"/></svg>';
    }
  }
}
function append({who,kind,text,detail}){
  if(kind==='mode'){$('mode').textContent=text;return}
  if(kind==='done'){$('end').textContent=text;finished=true;return}
  if(kind==='discovery'){inspect($('discovery'),text+'  ·  Agent Card',detail);return}
  if(!round || (who==='Practice' && sides.Insurer.message))start();
  const side=sides[who];
  if(kind==='tool'){
    const box=add(side.tools,'div','','tool');
    const title=inspect(box,text,detail);add(title,'span',' · private lookup');
    add(box,'p',Object.keys(detail).join(' · '),'result');
    return
  }
  const message=side.message=add(side.pane,'div','','message');
  side.pane.insertBefore(message,side.tools);
  add(message,'p',text);
  const tags=add(message,'div','','tags');
  for(const part of detail.parts)if(part.data?.resourceType||part.filename)add(tags,'span',part.data?.resourceType||part.filename);
  inspect(message,'A2A message · '+detail.messageId,detail)
}
window.showEvent=append;
window.resetEvents=ids=>{round=0;labels=ids;finished=false;feed.replaceChildren();$('end').textContent='';};
})();