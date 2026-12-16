'use strict';
// Optional, deterministic demonstrations. Only the offline button calls these.
// The first choice for each reviewer is the simulated answer.
const exercises = {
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
