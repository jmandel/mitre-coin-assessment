# Conversational interoperability

[Read the proposal](https://joshuamandel.com/mitre-coin-assessment/)

How much do a medical practice and an insurer need to agree on before their software agents can work together? This independent proposal draws on [MITRE COIN draft-3](https://mitre.github.io/COIN/) and explores a smaller standard.

- [Core model](https://joshuamandel.com/mitre-coin-assessment/framework.html) describes what participants need to understand about one another’s messages.
- [A2A + FHIR](https://joshuamandel.com/mitre-coin-assessment/guide.html) maps those ideas to existing standards and includes a [fictional exchange](exchange.json).
- [See the power wheelchair case](https://joshuamandel.com/mitre-coin-assessment/wheelchair.html). One practice and one insurer reconcile the dimensions of a doorway and a therapist’s observation. In [the recorded run](https://joshuamandel.com/mitre-coin-assessment/recordings.html?recording=wheelchair-live) the plan returned the letter at 47.2 seconds. Staff were simulated and the assessments already existed.
- [Follow a prior authorization from order to decision](https://joshuamandel.com/mitre-coin-assessment/authorization.html). A fictional plan applies a published imaging guideline. Read what the doctor and physical therapist each documented and [replay the DeepSeek run](https://joshuamandel.com/mitre-coin-assessment/recordings.html?recording=authorization-live).
- [Choose a scenario](https://joshuamandel.com/mitre-coin-assessment/scenarios.html) and run it in one tab. Try a scripted review without a key, or run separate agents with your own OpenRouter credits. Each organization can route questions to you or a simulated reviewer. [Step through a recording](https://joshuamandel.com/mitre-coin-assessment/worklist.html) to see both private worklists.
- [Write a scenario](https://joshuamandel.com/mitre-coin-assessment/authoring.html) with private tools and files for each participant. Examples are in [scenarios](scenarios/).
- [Download the local Python and Bun demo](coin-lab.zip) and run `python3 lab/desk.py` in the extracted folder. Pick Python or Bun independently for each side with `--practice` and `--insurer`. The same viewer now uses two processes and loopback HTTP.
- [Background](https://joshuamandel.com/mitre-coin-assessment/background.html) includes the essay and a technical comparison with MITRE’s draft.

## Inspect a scenario

Choose a scenario for the scripted exercise or a live run. The definitions contain goals, tools, records, starting tasks, local policies and any reviewer instructions. Both agents choose their own actions in a live run. Only [offline demonstrations](exercises.js) use a script.

| Scenario | Read the definition | Source | Inspect tool calls |
| --- | --- | --- | --- |
| A power wheelchair for home | [Practice and insurer](https://joshuamandel.com/mitre-coin-assessment/run.html?scenario=wheelchair#definition) | [wheelchair.json](scenarios/wheelchair.json) | [Check two order lines](https://joshuamandel.com/mitre-coin-assessment/recordings.html?recording=wheelchair-live&view=tools) |
| Authorize a lumbar MRI | [Practice and insurer](https://joshuamandel.com/mitre-coin-assessment/run.html?scenario=authorization#definition) | [authorization.json](scenarios/authorization.json) | [File and decide](https://joshuamandel.com/mitre-coin-assessment/recordings.html?recording=authorization-live&view=tools) |
| Tomorrow’s MRI | [Practice and insurer](https://joshuamandel.com/mitre-coin-assessment/run.html?scenario=scheduled#definition) | [scheduled.json](scenarios/scheduled.json) | [Check the facility](https://joshuamandel.com/mitre-coin-assessment/recordings.html?recording=scheduled-live&view=tools) |
| Conflicting MRI orders | [Practice and insurer](https://joshuamandel.com/mitre-coin-assessment/run.html?scenario=mri#definition) | [mri.json](scenarios/mri.json) | [Search plan rules](https://joshuamandel.com/mitre-coin-assessment/recordings.html?recording=mri&view=tools) |
| The missing report | [Practice and insurer](https://joshuamandel.com/mitre-coin-assessment/run.html?scenario=update#definition) | [update.json](scenarios/update.json) | [Delegate a callback](https://joshuamandel.com/mitre-coin-assessment/recordings.html?recording=update&view=tools) |
| Two courses of therapy | [Practice and insurer](https://joshuamandel.com/mitre-coin-assessment/run.html?scenario=therapy#definition) | [therapy.json](scenarios/therapy.json) | [Search the archive](https://joshuamandel.com/mitre-coin-assessment/recordings.html?recording=therapy&view=tools) |

[Lookups and text searches](lookup.js) access fictional records within each scenario. The [fictional plan](authorization.js) registers a request and issues a letter only after reviewer approval. The [live runner](runner.js) manages separate histories, [private worklists](private-work.js) and [A2A delivery](browser-a2a.js).

## Save and replay

[Open a recording](https://joshuamandel.com/mitre-coin-assessment/recordings.html) locally to review the messages, private tools and worklists. The [file format](recording-format.md) stores a snapshot of the scenario. Use fictional data only. The [React and Zustand viewer](viewer/) is prebuilt. To rebuild it run `bun install --frozen-lockfile` followed by `bun run build` from that directory. The viewer tests run with `bun test viewer/recording.test.js` from the repository root.

GitHub Pages serves the static files at the root of this repository. Open `index.html` to read the site locally. The earlier [explainers](explainers/) remain available for reference.
