# Portable original sound effects and fresh-account handoff

The production pack is entirely code-generated, with no external media dependency. It includes the original 12 effects unchanged and 24 additional original nonmusical effects (36 total). No external samples, private Drive metadata, third-party recording or protected music are bundled here. This is the baseline for any fresh AI account that cannot access a cleared source library.

## One command

From repository root, using Python 3 standard library:

```sh
python tools/sfx_pack.py --out work/sfx
python -m unittest discover -s tests -p 'test_sfx_pack.py'
```

The command writes 36 actual mono 48 kHz / 16-bit WAVs plus `work/sfx/assets.json`. The repository's `portable/sfx-pack-catalog.json` is an index of the original generated set, including SHA-256, sample-derived peak offset, duration, semantic role, and starting gain. Use the freshly generated assets.json as the cue authority so the actual files and offsets agree on the current machine. The previous 12-file command remains supported. Test pack and full finishing engine separately:

```sh
python -m unittest discover -s tests -p 'test_finish_av.py'
```

## Role selection

| Editorial action | Candidate original effects |
|---|---|
| Interface change, tabs, tactile controls | soft-click, interface-toggle, interface-select, keyboard-single, cursor-scrub |
| Source evidence & mark-up | paper-flick, paper-slide, paper-turn, paper-tear, paper-stamp, pencil-sketch, marker-stroke, chalk-texture |
| Visual transitions & acceleration | short-whoosh, long-whoosh, airy-swipe, cloth-swipe, quick-wind |
| Comparison, objection, decision | objection-thud, wood-tap, muted-knock, interface-disabled |
| Reveals & evidence | dry-pop, soft-impact, soft-low-hit, data-drop, glass-tick |
| Anticipation | subtle-riser, reverse-sweep, tension-breath |
| Confirmation, outro | confirmation-tap, interface-notification, data-lock, final-soft-pulse |

These are candidate sound textures, not automatic effects on every animation or word. Audition effects, adjust gain and transient offset to the actual intended action, and use the least distracting cue. Never add a sound just because an asset exists.

## Job integration

Read AUDIO-CAPTION-FINISH.md. For each selected cue, copy the actual generated asset object's rights, rights_reference, duration_ms, and peak_offset_ms into its job entry, set asset.path relative to the job JSON, set a meaningful anchor_ms, gain_db, role/reason, and preview. Use full-length original instrumental music separately (Sound when available, or the explicitly chosen original local composition workflow when appropriate). The generated SFX are not a music bed; no commercial tracks may be fetched or reconstructed. An intentional no-music exception must be justified. Do not require the user to upload extra sound packs if the code path is sufficient.

Optional cleared local libraries may augment this collection. Do not infer licensing from a filename or a shared folder. Require documented commercial use for the specific publication; separate redistribution permission is required before bundling a third-party recording in a public repo. Do not publish private file IDs, links, or user assets. An agent with no access to the private library can still run this production pipeline entirely locally.

## Verification and limits
The offline tests check all 36 assets, uniqueness, deterministic regeneration on the tested environment, exact sample-derived peak, digest, correct WAV format, zero endpoints and unchanged initial 12 effects. Their existence and signal QA do not prove perceptual fit; manually audition each chosen effect and review the finished video with actual narration.
