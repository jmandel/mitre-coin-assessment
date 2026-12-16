# COIN recording v1

Save a recording as a UTF-8 JSON file with the suffix .coin.json. Open the file in recordings.html. Playback reads the events locally. It never executes the scenario or calls a model.

The file is an observer's record. It includes private data from both organizations, including the scenario's files, reviewer instructions, answers, tool results and task histories. Use fictional data only. The runner does not store the OpenRouter key in a recording. Keep secrets out of scenario files, model IDs and review replies.

## Document

- format is the string "coin-recording". version is the number 1.
- createdAt is the start time in ISO 8601 UTC.
- scenario is a snapshot of the JSON package described in llms.txt, including both private record sets.
- run contains id, conversation number, mode (scripted or live), transport and runtimes. The models and reviewers arrays use practice first, then insurer. For scripted runs models is null. Reviewers may be a model ID, person, script or null.
- The included examples use the proposal’s current extension ID, https://coin.example/v1. When an earlier recording has been relabeled, run.extensionUriUpdated is true. Only the URI in the Agent Card and A2A-Extensions header changed. Opening a local recording preserves its original identifiers.
- events is an ordered array. ms is the elapsed time since the start, rounded to milliseconds. Preserve array order for equal timestamps. The viewer advances one event per step. It does not reproduce the duration of network or staff delays.

## Reading the timeline

Events stay in recorded order. Each message ends a row. Private activity since the previous message appears beside it. The first row also shows any initial tasks. Work after the last message stays at the end. A review request and its answer can appear in different rows. Consecutive searches can share one display entry. The downloadable file retains every event.

Worklists shows the two organizations’ snapshots at the selected step. Only the recorded changes affect that view. Sending a reply does not automatically close a task.

## Events

- start and end carry worklists as two arrays, practice first. The initial snapshot includes any retained work. The final snapshot also captures interrupted work. End includes the number of model calls requested and any practice summary.
- mode describes how the run was configured. done describes why it stopped.
- discovery contains the Agent Card. message contains one delivered A2A Message in detail, with its first text part repeated in text. Browser events can also contain wire with serialized request or response fields. The local HTTP runner captures delivered messages.
- tool records who made the call, the tool name in text, operation (read, search, worklist or authorization), input arguments and the result in detail. Sending a message and finishing appear as message and done events. The scripted reviewer exercises can wait internally without a model tool call.
- For a prior authorization, register_request records the pending request. The reviewer’s record_decision event carries the disposition and any authorization number. Check the outgoing message for the letter the practice actually received.
- work gives the complete new state of a work item or review ticket in detail. Replace only the item with that ID in the named organization's list. Only a work event or a worklist snapshot changes the displayed queue.
- review records how the reply was obtained and its contents. An agent can choose what to share with the other side afterwards.

The reader also accepts legacy event arrays. Those lack a scenario snapshot and may omit times, tool arguments or private task events. The reader never infers missing values. It accepts local files up to 16 MiB with at most 10,000 events.

The viewer source is in viewer/. With Bun installed, run bun install --frozen-lockfile and bun run build there to regenerate viewer.js. No build is required for normal use.
