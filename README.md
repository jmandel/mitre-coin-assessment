# Conversational interoperability

[Read the proposal](https://joshuamandel.com/mitre-coin-assessment/)

How much do a medical practice and an insurer need to agree on before their software agents can work together? This independent proposal draws on [MITRE COIN draft-3](https://mitre.github.io/COIN/) and explores a smaller standard.

- [Core model](https://joshuamandel.com/mitre-coin-assessment/framework.html) describes what participants need to understand about one another’s messages.
- [A2A + FHIR](https://joshuamandel.com/mitre-coin-assessment/guide.html) maps those ideas to existing standards and includes a [fictional exchange](exchange.json).
- [Run a conversation](https://joshuamandel.com/mitre-coin-assessment/run.html) in your browser with two models and a fictional scenario. Live requests use your own OpenRouter credits. [Watch a recording](https://joshuamandel.com/mitre-coin-assessment/deepseek.html) without a key.
- [Write a scenario](llms.txt) with private tools and files for each participant. Examples are in [scenarios](scenarios/).
- [Download the local Python and Bun demo](coin-lab.zip) to run two processes over HTTP.
- [Background](https://joshuamandel.com/mitre-coin-assessment/background.html) includes the essay and a technical comparison with MITRE’s draft.

GitHub Pages serves the static files at the root of this repository. Open `index.html` to read the site locally. The earlier [explainers](explainers/) remain available for reference.
