'use strict';
// A narrow HTTP+JSON binding. These ports carry serialized HTTP requests and
// responses inside one tab. The two agents never receive each other's objects.
function browserA2A(signal,authorization=false) {
  const {port1: practice, port2: insurer} = new MessageChannel();
  const uri = 'https://coin.example/v1';
  const url = 'https://insurer.example';
  const media = 'application/a2a+json', fhir = 'application/fhir+json';
  const description = authorization?'Accept and review fictional prior authorization requests.':'Answer questions about the fictional plan and its requirements.';
  const card = {
    name: 'Example plan', version: '0.1', description,
    supportedInterfaces: [{url, protocolBinding:'HTTP+JSON', protocolVersion:'1.0'}],
    capabilities: {extensions:[{uri, required:false, description:'COIN message context'}]},
    skills: [{id:authorization?'submit':'inquiry', name:authorization?'Submit for prior authorization':'Plan inquiry', description, tags:['authorization']}],
    defaultInputModes: ['text/plain',fhir], defaultOutputModes: ['text/plain',fhir]
  };
  const seen = new Set();
  let endpoint, context, previous, awaitingReply = false, closed = false;
  function check(ok, message) { if (!ok) throw Error(message); }
  function validate(msg, role) {
    check(msg?.role === role && msg.messageId && !seen.has(msg.messageId), 'Invalid sender or repeated message ID.');
    check(msg.contextId === context, 'The message belongs to a different conversation.');
    check(Array.isArray(msg.parts) && msg.parts[0]?.text, 'A text question or reply is required.');
    for (const part of msg.parts) {
      check((typeof part.text === 'string') !== (part.data !== undefined), 'Each part needs one kind of content.');
      if (part.data !== undefined) check(part.mediaType === fhir && part.data?.resourceType, 'Expected a FHIR record.');
    }
    for (const kind of ['Patient','ServiceRequest']) {
      const matches = msg.parts.filter(p => p.data?.resourceType === kind);
      check(matches.length <= 1, 'Clarify which '+kind+' to use.');
      if (kind === 'Patient' && matches.length) {
        const patient = JSON.stringify(matches[0].data);
        check(!previous || previous === patient, 'Clarify patient change.');
        previous = patient;
      }
    }
    seen.add(msg.messageId);
  }
  function close() {
    closed = true;
    practice.close(); insurer.close();
    signal.removeEventListener('abort', close);
  }
  signal.addEventListener('abort', close, {once:true});

  // The observer sees the HTTP envelope. Only the decoded message reaches a model.
  function transfer(port, receiver, packet) {
    signal.throwIfAborted();
    check(!closed, 'Conversation ended.');
    return new Promise((resolve,reject) => {
      function cleanup() {
        receiver.removeEventListener('message', read);
        signal.removeEventListener('abort', cancel);
      }
      function cancel() { cleanup(); reject(signal.reason); }
      function read(event) { cleanup(); resolve(JSON.parse(event.data)); }
      signal.addEventListener('abort',cancel,{once:true});
      receiver.addEventListener('message',read);
      receiver.start();
      port.postMessage(JSON.stringify(packet));
    });
  }
  async function request(method,target,headers={},body) {
    const packet = await transfer(practice, insurer, {method,url:target,headers,body});
    const req = new Request(packet.url, {
      method:packet.method,headers:packet.headers,body:JSON.stringify(packet.body)
    });
    check(new URL(req.url).origin === url, 'Unknown agent.');
    return {packet,req};
  }
  async function respond(body,type) {
    const packet = await transfer(insurer, practice, {status:200,headers:{'Content-Type':type},body});
    const response = new Response(JSON.stringify(packet.body),packet);
    check(response.ok && response.headers.get('Content-Type') === type, 'Invalid A2A response.');
    return {packet,body:await response.json()};
  }
  async function discover() {
    const {packet,req} = await request('GET', url+'/.well-known/agent-card.json');
    check(req.method === 'GET' && new URL(req.url).pathname === '/.well-known/agent-card.json','Unknown discovery path.');
    const result = await respond(card,'application/json');
    const agent = result.body;
    endpoint = agent.supportedInterfaces.find(i => i.protocolBinding==='HTTP+JSON' && i.protocolVersion==='1.0');
    check(endpoint && agent.capabilities.extensions.some(e=>e.uri===uri),'This lab requires a compatible COIN agent.');
    return {card:agent,wire:{request:packet,response:result.packet}};
  }
  async function deliver(side,msg) {
    if (side === 0) {
      check(endpoint && !awaitingReply, 'Discover the agent and await the previous reply first.');
      const {packet,req} = await request('POST',endpoint.url+'/message:send',{
        'Content-Type':media,'A2A-Version':endpoint.protocolVersion,'A2A-Extensions':uri
      },{message:msg});
      check(req.method==='POST' && new URL(req.url).pathname==='/message:send','Unknown operation.');
      check(req.headers.get('Content-Type')===media && req.headers.get('A2A-Version')==='1.0','Incompatible A2A binding.');
      check(req.headers.get('A2A-Extensions')?.split(',').some(v=>v.trim()===uri),'Missing COIN opt-in.');
      const {message} = await req.json();
      validate(message,'ROLE_USER');
      context ??= crypto.randomUUID();
      awaitingReply = true;
      return {message,wire:packet};
    }
    check(awaitingReply,'No pending A2A request.');
    const {packet,body} = await respond({message:{...msg,contextId:context}},media);
    validate(body.message,'ROLE_AGENT');
    awaitingReply = false;
    return {message:body.message,wire:packet};
  }
  return {discover,deliver,close};
}

if (typeof module !== 'undefined') module.exports = browserA2A;
