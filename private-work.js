'use strict';
// Internal tool operations shared by the browser and Bun runners.
function edit(items,prefix,name,args,changed){
 const find=id=>items.find(t=>t.id===id);
 const personal=t=>t&&!t.question&&['open','waiting'].includes(t.status)&&!t.reviewId;
 if(name==='take'){
   const queued=items.filter(t=>t.status==='queued');
   const item=queued.find(t=>t.priority==='urgent')||queued[0];
   if(!item)return null;
   item.status='reviewing';changed(item);return {...item}
 }
 if(name==='answer'){
   const item=find(args.id);
   if(item?.status!=='reviewing')throw Error('Missing active review.');
   item.result=args.result;item.status=args.status;changed(item);
   const parent=find(item.taskId);
   if(parent){
     delete parent.reviewId;parent.status='open';parent.lastReview=item.id;
     parent.next='Check review '+item.id+' and decide the next action.';changed(parent)
   }
   return {...item}
 }
 if(name==='request_review'||name==='add_task'){
   const review=name==='request_review';

   const title=review?args.question:args.task;
   if(typeof title!=='string'|| !title.trim())return {error:'Supply the question or task.'};
   const parent=review&&args.taskId?find(args.taskId):null;
   if(review&&args.taskId&&!personal(parent))return {error:'Use an open local task with no outstanding review.'};
   if(items.length>=40)return {error:'Worklist full'};
   const item={id:prefix+(items.length+1),priority:args.priority==='urgent'?'urgent':'normal',
     status:review?'queued':'open',...(review?{question:title,context:String(args.context||'')}:{task:title})};
   if(parent){
     item.taskId=parent.id;
     if(parent.priority==='urgent')item.priority='urgent';
     parent.reviewId=item.id;parent.status='waiting';changed(parent)
   }
   items.push(item); changed(item);
   return {...item}
 }
 const item=find(args.id);
 if(!item)return {error:'No such item.'};
 if(name==='update_task' && personal(item)){
   if(['open','waiting'].includes(args.status))item.status=args.status;
   if(['urgent','normal'].includes(args.priority))item.priority=args.priority;
   for(const k of ['next','owner'])if(typeof args[k]==='string')item[k]=args[k];
 }else if(name==='flag_task' && ['queued','open','waiting','reviewing'].includes(item.status)){
   const related=items.find(t=>t.id===item.reviewId);
   if(related){related.priority='urgent'; related.reason=String(args.reason);changed(related)}
   item.priority='urgent';item.reason=String(args.reason)
 }else if(name==='close_task'&&personal(item)&&typeof args.result==='string'&&args.result.trim()){
   item.status='closed';item.result=args.result;delete item.next
 }else return {error:'Only open tasks can be closed. Only outstanding work can be flagged.'};
 changed(item);return {...item}
 }

if(typeof module!=='undefined')module.exports=edit;
