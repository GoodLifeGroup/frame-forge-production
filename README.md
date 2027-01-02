# Frame Forge Production

An account-independent, local-first code video production toolkit for original short films, visual journalism, narrated explainers, motion design, product stories and data storytelling.

**Start with [START_HERE.md](START_HERE.md).** AI assistants must also read [AGENTS.md](AGENTS.md). No login, private repository, previous conversation, external model, or paid provider is required to read or preview this source.

- 46 executable original style starters in [Style Lab](stylelab/index.html), including editorial maps, collage, data visualization, documentary, kinetic typography, mechanical diagrams and tactile animation.
- 10 audio-first [editorial routes](portable/VOICEOVER-EDITORIAL.md) and 39 [production format recipes](portable/FORMAT-PLAYBOOK.md).
- [Original film gallery](gallery.html), [studio](index.html), editable film JSON, matched takes, local video inspection and authored Blender scene scripts.
- Typed render plan, frame-indexed timing, audio alignment, native encoding and review tools.

## Quick start

Clone this public repository, open the folder locally, and open `stylelab/index.html` or `gallery.html` in a modern browser. Preview requires no package installation. To render, use Node 20+, Python 3.12+, FFmpeg/ffprobe and the locked Canvas dependency:

```sh
npm ci --ignore-scripts --no-audit --no-fund
python3 tools/preflight.py
node stylelab/render.cjs render examples/styles/paper-collage.json draft
python3 tools/voiceover_plan.py list
```

A starter demonstrates a technique, not a finished production. See [native rendering](docs/RENDER.md), [audio workflow](docs/WORKFLOW.md), [quality rubric](portable/QUALITY.md), and [portable commands](portable/README.md).

## Short-form direction 1.1 (review candidate)

New short productions follow [the action-led director standard](portable/ACTION-LED-DIRECTION.md) and the executable direction plan and review contract. Prioritize observable meaning and earned payoff, not a rigid slide sequence. Existing subtitle and rendering paths are unchanged. The included synthetic metadata fixtures qualify plan checks, not artistic output. Real pilot review is still required.

## One-video pilot

Provide the public repository URL, a locally accessible or directly uploaded voiceover, and the job brief. For the first film: listen to the actual audio, verify script and word timings, design original visual storytelling, produce a full encoded master, review playback and revise. Wait for owner approval before batching. [Copy the reusable production prompt](PRODUCTION_PROMPT.md).

This is a sanitized, independent public production distribution, not the private development master or its history. See [release policy](PUBLIC_RELEASE.md) and [rights](RIGHTS.md). Public readability does not grant an open-source license.

## Resource-intake review candidate

The [short-form routes and QA guide](portable/SHORT-FORM-ROUTES.md) expands planning to 39 original recipes (13 new routing recipes, not 13 new render engines). Existing 46 style starters remain unchanged. The expanded planner regression passed 305 cases on both source baselines; newly proposed routes still require individual finished production approval. This candidate does not replace the existing release checkpoint.

## Integrated production and offline handoff

Use [MASTER_PRODUCTION_PROMPT.md](MASTER_PRODUCTION_PROMPT.md) plus the project brief and supplied uploads. The [action-led production guide](portable/ACTION-LED-DIRECTION.md) includes a runnable original six-second motion example, optional shot beat validation, precise timing bridge, and low-change diagnostics alongside the audio and caption workflow. The [sound asset pack](portable/SOUND-ASSET-PACK.md) generates 36 original effects without external assets. Historical checkpoint counts remain preserved; the current manifest and exact registry checks are authoritative for this source. If an AI cannot access GitHub, provide a source-only archive of the same revision. No private source or generated client media is needed.
