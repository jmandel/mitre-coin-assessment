'use strict';
// A fictional plan's private records. Only the submitted documents and the
// letter travel as A2A parts. The worklist and staff decision stay local.
function authorizationDesk(){
  const packet=new Map();
  let patient,order,request,letter,conflict=false,revision=0;
  const number=prefix=>prefix+'-'+crypto.randomUUID().slice(0,8).toUpperCase();
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function receive(message){
    for(const p of message.parts){
      if(p.data?.resourceType==='Patient'){
        if(patient&&!same(patient,p.data))conflict=true;
        patient=p.data;
      }else if(p.data?.resourceType==='ServiceRequest'){
        if(order&&!same(order,p.data))conflict=true;
        order=p.data;
      }else if(p.filename&&p.text&&packet.get(p.filename)!==p.text){
        packet.set(p.filename,p.text);
        revision++;
      }
    }
  }
  function register(){
    if(conflict)return {error:'The patient or order changed. Resolve the discrepancy before filing a new request.'};
    if(request)return {...request};
    const subject=order?.subject?.identifier;
    if(!subject?.value||!subject.system||!patient?.identifier?.some(id=>id.system===subject.system&&id.value===subject.value)){
      return {error:'Ask for a Patient and a ServiceRequest with matching member identifiers.'};
    }
    const procedure=order.code?.coding?.find(c=>c.system==='http://www.ama-assn.org/go/cpt')?.code;
    const site=order.locationReference?.[0]?.display;
    const date=order.occurrenceDateTime;
    const id=order.identifier?.[0]?.value;
    if(!id||!procedure||!site||!date||!order.code.text||order.status!=='active'||order.intent!=='order'||
      order.locationReference.length!==1||order.quantityQuantity?.value!==1){
      return {error:'Need one active order ID, service with CPT code, single unit, facility and service date.'};
    }
    request={request:number('REQ'),status:'Pending',member:subject.value,order:id,service:order.code.text,procedure,units:1,site,date};
    return {...request};
  }
  function review(){
    if(!request||conflict||letter)return null;
    return {revision,request:{...request},records:Object.fromEntries(packet)};
  }
  function decide(snapshot,decision,reason){
    if(!snapshot||!request||conflict||snapshot.revision!==revision||snapshot.request.request!==request.request||letter)
      return {error:'No current pending request for this review. Check the latest documents.'};
    if(!['approve','hold'].includes(decision)||typeof reason!=='string'||!reason.trim())
      return {error:'No explicit reviewer decision. The request remains pending.'};
    request.reason=reason;
    if(decision==='approve'){
      request.status='Approved';
      request.authorization=number('AUTH');
      letter=['Cedar plan · Fictional prior authorization',request.authorization+' · '+request.request,
        'Member '+request.member+' · Order '+request.order,
        'Approved for one '+request.service+' (CPT '+request.procedure+').',
        request.site+' · '+request.date+' only.',
        'This decision does not guarantee payment.'].join('\n');
    }
    return {...request};
  }
  return {receive,register,review,decide,letter:()=>conflict?null:letter};
}
if(typeof module!=='undefined')module.exports=authorizationDesk;
