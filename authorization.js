'use strict';
// A fictional plan's private records. Only the submitted documents and the
// letter travel as A2A parts. The worklist and staff decision stay local.
function authorizationDesk(){
  const packet=new Map(),devices=new Map();
  let patient,order,request,letter,conflict=false,revision=0;
  const number=prefix=>prefix+'-'+crypto.randomUUID().slice(0,8).toUpperCase();
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function receive(message){
    for(const p of message.parts){
      if(p.data?.resourceType==='Patient'){
        if(patient&&!same(patient,p.data))conflict=true;
        patient=p.data;
      }else if(p.data?.resourceType==='DeviceRequest'){
        const id=p.data.identifier?.[0]?.value;
        if(!id||(devices.has(id)&&!same(devices.get(id),p.data))||(request&&!devices.has(id)))conflict=true;
        else devices.set(id,p.data);
      }else if(p.data?.resourceType==='ServiceRequest'){
        if(devices.size)conflict=true;
        if(order&&!same(order,p.data))conflict=true;
        order=p.data;
      }else if(p.filename&&p.text&&packet.get(p.filename)!==p.text){
        packet.set(p.filename,p.text);
        revision++;
      }
    }
  }
  function equipment(){
    const lines=[...devices.values()];
    const group=lines[0].groupIdentifier,member=lines[0].subject?.identifier;
    const matches=(a,b)=>!!a?.system&&!!a?.value&&a.value===b?.value&&a.system===b?.system;
    const codes=lines.map(l=>l.codeCodeableConcept?.coding?.find(c=>c.system==='http://www.cms.gov/Medicare/Coding/HCPCSReleaseCodeSets')?.code);
    if(!patient?.identifier?.some(id=>matches(member,id))||!lines.every(l=>matches(group,l.groupIdentifier)&&
        matches(member,l.subject?.identifier)&&l.status==='active'&&l.intent==='order'&&l.codeCodeableConcept?.text))
      return {error:'Need a matching patient and active device orders with the same order group and subject.'};
    if(lines.length!==2||new Set(codes).size!==2||!codes.some(c=>/^K[0-9]{4}$/.test(c))||!codes.some(c=>/^E[0-9]{4}$/.test(c)))
      return {error:'File the wheelchair base and seating accessory together, one DeviceRequest per HCPCS code.'};
    const items=lines.map((l,i)=>({line:l.identifier[0].value,procedure:codes[i],service:l.codeCodeableConcept.text}));
    request={request:number('REQ'),status:'Pending',member:member.value,order:group.value,items};
    return structuredClone(request);
  }
  function register(){
    if(devices.size&&order)conflict=true;
    if(conflict)return {error:'The patient or order changed. Resolve the discrepancy before filing a new request.'};
    if(request)return structuredClone(request);
    if(devices.size)return equipment();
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
    return structuredClone(request);
  }
  function review(){
    if(!request||conflict||letter)return null;
    return {revision,request:structuredClone(request),records:Object.fromEntries(packet)};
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
        ...(request.items?request.items.map(line=>'Approved · 1 × '+line.procedure+' · '+line.service+' ('+line.line+')'):[
          'Approved for one '+request.service+' (CPT '+request.procedure+').',
          request.site+' · '+request.date+' only.']),
        'This decision does not guarantee payment.'].join('\n');
    }
    return structuredClone(request);
  }
  return {receive,register,review,decide,letter:()=>conflict?null:letter};
}
if(typeof module!=='undefined')module.exports=authorizationDesk;
