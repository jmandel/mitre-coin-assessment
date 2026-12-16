'use strict';
// Optional, deterministic demonstrations. Only the offline button calls these.
// The first choice for each reviewer is the simulated answer.
const exercises = {
  wheelchair: {
    choices: [[
      'I watched Maya use the switch without help. With power off, she could not lift or lean far enough to relieve pressure. See SE-82, sheet B. — Nia Bell, OT',
      'I need to check the original trial record before I can confirm what Maya could do without power.'
    ], [
      'Approve both lines. Maya operated the switch independently, needed both powered functions and used the bedroom entrance in the selected chair.',
      'Keep both lines pending. Please send the original pressure mapping report so I can compare tilt alone with combined tilt and recline.'
    ]],
    async run(practice,insurer){
      const [task]=practice.initial;
      practice.read('read_order');
      practice.read('read_exam');
      await practice.send('Please authorize Maya Chen’s power wheelchair and seating system together. Dr. Park ordered a K0861 base and E1007 powered tilt and recline. I’ve attached the two orders and her mobility exam.', ['member.json','base.json','seat.json','order-note.txt','exam.txt']);
      const receipt=await insurer.file();
      const work=await insurer.add('Review both lines of '+receipt.request+' for Maya Chen.');
      insurer.read('check_benefit');
      insurer.read('read_base_policy');
      insurer.read('read_seat_policy');
      await insurer.wait(work,'Practice','Check access at home and what the patient could do without powered seating.');
      await insurer.send('We registered both items under '+receipt.request+'. The exam lists a 25-inch bathroom door and independent pressure relief. Can Maya reach the toilet in the selected chair? Can she shift her weight without power? Please send the seating assessment and the supplier’s selection record.');
      const fit=await practice.add('Check the final chair and the route to the bathroom.');
      practice.read('check_supplier');
      practice.read('read_home_visit');
      await practice.close(fit,'Q-83 matches H-39. Maya tested the 32-inch bedroom entrance in the 26-inch chair.');
      practice.read('read_seating');
      const observed=await practice.review(task,'When you scored Maya independent, what did she do by herself?',
        'The insurer needs to know whether she could relieve pressure with the motors off. Please check your December 3 trial record.');
      const access='The hall door is too narrow. Maya used the other door from her bedroom, which is 32 inches wide. She tested it in the 26-inch chair on the final quote Q-83. The seating evaluation explains why tilt alone didn’t work. ';
      const finding='Nia Bell, OT, checked SE-82, sheet B. Maya could operate the switch independently. With the power off she couldn’t lift herself or lean enough to take the pressure off.';
      await practice.send(access+(observed?finding:'The therapist still needs to check what Maya could do without power.'),['selection.txt','home.txt','seating.txt']);
      const hold=async(next)=>{
        await insurer.wait(work,'Practice',next);
        await insurer.send('Both items are pending under '+receipt.request+'. The home assessment resolves the access question. '+next);
        await practice.wait(task,'Occupational therapist',next);
        return 'The insurer still needs evidence from the therapist. Both orders remain open under '+receipt.request+'.';
      };
      if(!observed)return hold('Please confirm whether Maya could relieve pressure without the motors during the trial.');
      const decision=await insurer.review(work,'Does the evidence support both the K0861 chair and E1007 seating?',
        finding+' H-39 confirms home access with Q-83. Consider the physician’s exam, independent assessment, pressure risk and supplier participation under L33789 and L33792.');
      if(decision.status!=='Approved')return hold('Please send the original pressure mapping report comparing the two seating configurations.');
      await insurer.close(work,'Authorized both items under '+decision.authorization+'.');
      const answer=await insurer.send('We approved both items under '+decision.authorization+'. The trial established why Maya needs combined tilt and recline for pressure relief under L33792. That also supports the multiple power option base under L33789. The letter lists both codes.');
      const letter=answer.parts.find(p=>p.filename==='authorization.txt')?.text;
      if(!letter||!['M392','RX-217','K0861','E1007'].every(x=>letter.includes(x))||!letter.match(/AUTH-[A-F0-9]{8}/)){
        await practice.wait(task,'Practice','Obtain a letter that covers both order lines.');
        return 'The practice could not match both items to the written decision.';
      }
      const number=letter.match(/AUTH-[A-F0-9]{8}/)[0];
      await practice.close(task,'Confirmed '+number+' for both items on RX-217. Supplier notification remains separate.');
      return 'The practice checked both lines on the letter. The next step is to tell North Mobility.';
    }
  },
  authorization: {
    choices: [null, [
      'Approve the MRI. The therapist saw Ari perform the revised exercises, and the doctor confirmed seven weeks of daily practice without relief.',
      'Keep the request pending. I’d like to see the copy of the exercise program Ari took home.'
    ]],
    async run(practice, insurer) {
      const [order]=practice.initial;
      practice.read('read_chart');
      await practice.send('Please authorize a lumbar MRI without contrast for Ari Reed at Cedar Imaging on December 18. Ari has done the prescribed exercises every day for seven weeks and avoided heavy lifting. The pain in Ari’s back and left leg hasn’t improved. I’ve attached the member record, the order and the doctor’s note.', ['member.json','order.json','visit.txt']);
      const filing=await insurer.file();
      const work=await insurer.add('Review '+filing.request+' for the requested lumbar MRI.');
      insurer.read('check_policy');
      insurer.read('read_criteria');
      await insurer.wait(work,'Practice','Check whether the therapist taught Ari the exercises and watched Ari do them.');
      await insurer.send('We’ve opened request '+filing.request+'. The doctor’s note confirms that Ari kept up the exercises. To count the home program as physical therapy under page 7 of Carelon’s spine guideline, we also need to know how Ari learned them. Did the therapist adapt the exercises for Ari and watch Ari do them?');
      await practice.wait(order,'Practice','Locate the therapist’s record of the October visit.');
      const records=practice.read('search_archive','lumbar');
      if(!records['teaching.txt']){
        await practice.send('I can’t verify teaching from the chart. What do you still need?');
        await insurer.send('Please send the therapist’s teaching record. The request remains pending.');
        return 'No teaching record was available. The request remains open.';
      }
      await practice.send('Yes. One movement made Ari’s leg pain worse, so the therapist changed the program. The therapist showed Ari the new exercises and watched Ari do them. After one correction, Ari could do the whole set without help. I’ve attached the therapist’s October 26 note.', ['teaching.txt']);
      await insurer.update(work,{status:'open',owner:'Insurer',next:'Review the therapist’s note alongside the follow-up exam.'});
      const decision=await insurer.review(work,'Do the two notes support authorizing Ari’s lumbar MRI?',
        'The therapist describes how Ari learned the exercises on October 26. On December 14, the doctor confirmed that Ari still had pain after seven weeks of daily exercises and reduced lifting. The neurologic exam was normal. Ari has had no prior lumbar MRI. Please review the request under pages 7–8 and 22 of the spine guideline.');
      if(decision.status!=='Approved'){
        await insurer.wait(work,'Practice','Obtain the home exercise plan the therapist gave Ari.');
        await insurer.send('Request '+filing.request+' is still pending. The therapist mentions sending Ari home with a copy of the revised program. Could you send that copy so our reviewer can see which exercises Ari was asked to do?');
        await practice.wait(order,'Practice','Ask the therapist for the revised exercise plan and send it under '+filing.request+'.');
        return 'The insurer has asked for a copy of Ari’s home exercises. The practice will need to get it from the therapist. The MRI still needs approval.';
      }
      await insurer.close(work,'Issued '+decision.authorization+' for order '+decision.order+'.');
      const message=await insurer.send('We approved one lumbar MRI without contrast at Cedar Imaging in Austin on December 18. The therapist’s note confirms that Ari learned the exercises under supervision. The doctor’s follow-up shows that the pain persisted despite seven weeks of treatment. I’ve attached the letter with authorization number '+decision.authorization+'.');
      const letter=message.parts.find(p=>p.filename==='authorization.txt')?.text;
      if(!letter||!['T804','L-204','72148','Cedar Imaging, Austin','2026-12-18'].every(fact=>letter.includes(fact))||!letter.match(/AUTH-[A-F0-9]{8}/)){
        await practice.wait(order,'Practice','Request a corrected authorization letter.');
        return 'The written decision does not match the order. Scheduling still needs confirmation.';
      }
      const number=letter.match(/AUTH-[A-F0-9]{8}/)[0];
      await practice.close(order,'Matched '+number+' to member T804, order L-204, exam 72148, Cedar Imaging and December 18.');
      return 'The practice received '+number+' for the requested MRI. Scheduling and payment are separate.';
    }
  },
  scheduled: {
    choices: [null, ['Confirm no authorization is required', 'Leave the agreement under review']],
    async run(practice, insurer) {
      const [inquiry] = practice.initial;
      practice.read('read_chart');
      const request = await practice.send('Does this member of plan N24 need prior authorization for tomorrow’s MRI?', ['patient.json', 'order.json']);
      const [, {data:patient}, {data:order}] = request.parts;
      const member = patient.identifier[0];
      const subject = order.subject.identifier;
      if (member.system!==subject.system || member.value!==subject.value) {
        await insurer.send('The member and order do not match. Can you check the records?');
        await practice.wait(inquiry, 'Scheduling desk', 'Resolve the member mismatch.');
        return 'The practice needs to check the order.';
      }
      insurer.read('check_policy');
      insurer.read('check_rules', order.code.text);
      await insurer.send('For a lumbar MRI, the rule depends on where it’s done. Which facility is booked?');
      const booking = practice.read('read_booking')['booking.txt'];
      if (!booking.includes('Riverview Imaging')) throw Error('The booking changed. Check the exercise.');
      await practice.send('Riverview Imaging, a freestanding center. The appointment is at 8 a.m.');
      const check = await insurer.add('Check Riverview Imaging’s network agreement.');
      const verified = await insurer.review(check, 'Does Riverview Imaging require prior authorization for this MRI?',
        'Member '+member.value+', plan N24. '+order.code.text+' at Riverview Imaging, a freestanding center, tomorrow at 8 a.m.');
      if (verified) {
        await insurer.close(check, 'Network specialist verified the agreement for tomorrow.');
        await insurer.send('No. Our network specialist confirmed that tomorrow’s lumbar MRI at Riverview Imaging needs no prior authorization under N24.');
        await practice.close(inquiry, 'No prior authorization needed for tomorrow’s lumbar MRI at Riverview Imaging.');
        return 'The practice has an answer for scheduling.';
      }
      await insurer.wait(check, 'Network specialist', 'Verify the facility agreement.');
      await insurer.send('The facility agreement is still under review. We can’t confirm the rule yet.');
      await practice.wait(inquiry, 'Practice', 'Follow up with the insurer before the 4 p.m. deadline.');
      return 'Both teams have outstanding work.';
    }
  },

  mri: {
    choices: [
      ['Confirm the corrected lumbar MRI', 'Hold for a new signed order'],
      ['No prior authorization required', 'Defer the determination']
    ],
    async run(practice, insurer) {
      const order = await practice.add('Confirm which MRI to schedule for tomorrow.', 'urgent');
      const rule = await practice.add('Get the prior authorization rule for the scheduled exam.');
      practice.read('read_schedule');
      practice.read('read_chart');
      const confirmed = await practice.review(order, 'Which MRI did you order for patient 123?',
        'The schedule says lumbar MRI tomorrow at 8 a.m. The chart still shows a knee order.');
      if (!confirmed) {
        await practice.wait(order, 'Ordering clinician', 'Obtain an updated signed order.');
        return 'Order on hold. The practice has no confirmed exam to send to the insurer.';
      }
      practice.read('read_orders');
      await practice.close(order, 'Clinician confirmed the signed correction to a lumbar MRI.');
      await practice.wait(rule, 'Practice', 'Wait for the insurer’s answer.');
      const message = await practice.send('Does this member of plan F17 need prior authorization for tomorrow’s outpatient MRI? I’ve attached the confirmed order.', ['patient.json', 'corrected.json']);
      const patient = message.parts.find(p=>p.data?.resourceType==='Patient')?.data;
      const exam = message.parts.find(p=>p.data?.resourceType==='ServiceRequest')?.data;
      const subject = exam?.subject?.identifier;
      if (!subject?.value || !patient?.identifier?.some(id=>id.system===subject.system && id.value===subject.value) || exam.code?.text!=='Lumbar MRI') {
        await insurer.send('Please confirm the member and send the matching lumbar MRI order.');
        await practice.wait(rule, 'Practice', 'Check the member and order before resubmitting.');
        return 'The records did not match the confirmed exam. The question remains open.';
      }
      insurer.read('check_policy');
      insurer.read('check_rules', exam.code.text);
      const check = await insurer.add('Verify the delegated imaging rule for member '+subject.value+'.');
      await insurer.flag(check, 'Exam scheduled for tomorrow.');
      const resolved = await insurer.review(check, 'Does this patient need prior authorization?',
        'Plan F17, member '+subject.value+'. Outpatient '+exam.code.text+' tomorrow. The radiology network sets the rule.');
      if (resolved) {
        await insurer.close(check, 'Specialist verified the network exception.');
        await insurer.send('No prior authorization is required for tomorrow’s outpatient lumbar MRI. This addresses prior authorization only.');
        await practice.close(rule, 'Insurer confirmed no prior authorization is required for tomorrow’s lumbar MRI.');
        return 'Both teams finished their work. The insurer checked the lumbar order for member 123. The knee order stayed at the practice.';
      }
      await insurer.wait(check, 'Benefits specialist', 'Confirm the network rule before replying definitively.');
      await insurer.send('Our benefits specialist is still checking the network rule. We don’t have an answer yet.');
      await practice.flag(rule, 'Follow up before tomorrow’s appointment.');
      return 'The insurer deferred the decision. Both teams still have work to do.';
    }
  },

  update: {
    choices: [null, ['Take the 2 p.m. call and update the practice by 2:30', 'Leave the callback unassigned']],
    async run(practice, insurer) {
      const [update, report] = practice.initial;
      const [outreach] = insurer.initial;
      practice.read('work_queue');
      await practice.send('We owe the patient an update before noon. Did anyone reach the specialist about the report for PA-81?');
      insurer.read('call_log');
      await insurer.send('We called at 11:40 and left a voicemail. We still don’t have the report.');
      practice.read('check_clock');
      await practice.update(update, {owner:'Practice coordinator', next:'Tell the patient before noon that the insurer left a voicemail and the report is still missing.'});
      await practice.send('Can someone try again this afternoon and let us know how it goes?');
      insurer.read('check_calendar');
      await insurer.flag(outreach, 'The practice needs an update before noon.');
      const accepted = await insurer.review(outreach, 'Can you take the next call to the specialist?',
        'PA-81. Voicemail left at 11:40 a.m. Eastern. The practice would like another call today and an update afterwards.');
      if (accepted) {
        await insurer.update(outreach, {owner:'Outreach coordinator', next:'Call at 2 p.m. Eastern. Update the practice by 2:30 even if the report is still missing.'});
        await insurer.send('Our coordinator will call again at 2 p.m. Eastern and update you by 2:30, even if there’s no answer.');
        await practice.wait(report, 'Practice', 'Check for the insurer’s update at 2:30 p.m. Eastern.');
      } else {
        await insurer.update(outreach, {next:'Find someone to take the afternoon call.'});
        await insurer.send('We haven’t found anyone to make another call yet. We can’t offer a time.');
        await practice.flag(report, 'No callback confirmed. Arrange follow-up directly with the specialist.');
      }
      return 'The practice has enough information to update the patient. It still needs to make that call and obtain the report.';
    }
  },

  therapy: {
    choices: [null, null],
    async run(practice, insurer) {
      const evidence = await practice.add('Find records covering the same course of therapy for PA-72.');
      practice.read('read_chart');
      await practice.send('For PA-72, our discharge note describes the autumn course. The visit log we found covers April and May. Can we use those together?');
      insurer.read('read_criteria');
      const check = await insurer.add('Check that the dates and symptoms describe one course of therapy.');
      await insurer.send('The six weeks of visits and the symptoms afterwards must come from the same course. Can you find the autumn dates?');
      practice.read('search_archive', 'autumn');
      await practice.send('We found the autumn log in our archive. Do these two records meet the requirement?', ['archive.txt', 'note.txt']);
      await insurer.close(check, 'The October 1 to November 12 course lasted six weeks. The November 20 note documents persistent symptoms after that course.');
      await insurer.send('Yes. The log covers six weeks ending November 12, and the November 20 note describes symptoms after that course. This answers the documentation question. Treatment approval is a separate decision.');
      await practice.close(evidence, 'The insurer accepted the autumn log and discharge note together.');
      return 'The practice sent the autumn records. The spring log stayed in its chart.';
    }
  }
};
