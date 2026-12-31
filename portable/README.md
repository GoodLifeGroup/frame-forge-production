# Portable production

Read [START_HERE](../START_HERE.md). Every style profile has a runnable original starter; not every preferred production engine is integrated. Native styles, manual-native scene builders, candidate engines and hybrid formats remain distinct.

```sh
python3 tools/forge.py plan examples/jobs/whale-mail-wide.json
python3 tools/forge.py render examples/jobs/whale-mail-draft.json
python3 tools/forge.py plan examples/jobs/style-paper-collage.json
python3 tools/forge.py render examples/jobs/style-paper-collage.json
python3 tools/format_plan.py list
python3 tools/voiceover_plan.py list
python3 tools/voiceover_plan.py plan --intent compare --audio private/voiceover.wav
```

The typed wrapper validates project timing and rights declarations, binds source and job hashes, checks media and holds unknown engines. It is not a sandbox. Review the source and run in an isolated worker. A rights declaration is not proof. No provider requests, paid calls or publication are performed.

Use [Style Lab](STYLE-LAB.md), [production formats](FORMAT-PLAYBOOK.md), [voiceover editorial](VOICEOVER-EDITORIAL.md), [quality](QUALITY.md), [film workflow](../docs/WORKFLOW.md), and SHOT-LEDGER.csv. Keep inputs and generated outputs private. Verify the actual rendered work; obtain owner approval before batch production.
