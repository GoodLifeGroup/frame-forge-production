# From observation to a testable cut

Record the source and exact reading location for any external reference. Treat creator advice as a hypothesis until tested.

## Time action to speech

A director may want the boat to recoil just before a word lands. Use reviewed word times from your recording. The sample is a synthetic timing exercise with no recorded speaker. It recreates the 24-second source exactly.

~~~sh
node tools/align.cjs films/mail.json examples/anchor-words.json examples/anchors.json out/spoken-01
node tests/align.cjs
~~~

Open **out/spoken-01/project.json** in the editor and review **report.json** beside the timeline. Supply a fresh output directory each run. [Words](../examples/anchor-words.json) use seconds from the original recording, as triples or objects with word, start and end. Check repeated phrases and pronunciation by ear. [Anchors](../examples/anchors.json) specify one boundary per incoming shot. The first shot always starts at zero.

* Use a consecutive phrase and a one-based occurrence. Matching folds case and separates punctuation. Choose edge **start** or **end**. A negative frame offset leads the word. In the example, the second “letter” begins at 14.1 seconds. At 30 fps, six frames early is frame 417.
* Set **voiceLeadFrames** once in the source project for an initial sound delay. The tool adds it to the cue positions. It rounds each absolute cue before subtracting boundaries, so repeated edits do not accumulate rounding drift.
* Supply **duration** for the complete WAV, including trailing space. The end is the later of the recording length or the final word plus **tail** (default 1.3 seconds), plus the initial delay. The validator rejects missing words and impossible shot lengths.
* With an approved voice, use **node render.cjs out/spoken-01/project.json wide hd --voice=private/read.wav --ss=1.5**. Listen again. A timing list does not prove that the recording says the right thing. The tool performs no speech recognition.

## Compare uploads without seeing the score

~~~sh
python3 tools/cohort.py examples/cohort.csv out/review-01
python3 tests/workbench.py
~~~

Copy the [CSV layout](../examples/cohort.csv) for a local export. Give each upload a distinct ID. Record platform, channel, duration in seconds, age in whole days, views at a single snapshot, optional subscribers and title. Quote commas in titles. Keep audience data private. Use a stable sampling window and include misses. Paid traffic, distribution changes and unequal exposure can distort any result.

1. Open **blind.json** first. Write down what each title makes you picture, then record a falsifiable hypothesis in [the experiment sheet](../examples/experiment.md). The titles can reveal identity, so ask an unfamiliar reviewer when practical.
2. Open **key.json**, then **metrics.json**. The sample has eight invented rows. C gets 1,080,000 views against a 200,000 median for its five eligible peers, or 5.4×. G is too recent. H is longer and lacks peers.
3. The cohort method inspired by K27 compares a video with other uploads by the same channel on the same platform and format. This implementation requires six mature entries including the target, all at least seven days old. YouTube clips through 180 seconds are grouped together for this study. This is an analysis convention. Use actual format metadata when your export supports it.
4. Flag at least 5× the median of the other uploads plus a floor of 1M for short YouTube, 300k for longer YouTube, or 500k for Instagram or TikTok. A zero median has no usable ratio. Usual covers 0.5–2×. For a comparison, use an unused 0.7–1.4× title nearest in age. Ties and side assignment use a fixed seed. No eligible control means no pair.
5. K16 also suggests comparing reach with audience size. **views_per_subscriber** keeps that separate. A missing or zero subscriber count leaves it empty. Neither statistic establishes why a video performed well. The thresholds are editable in [cohort.py](../tools/cohort.py). Check sensitivity before drawing conclusions.

Keep raw exports, unreleased titles and scores out of source control. Only the synthetic example belongs in the repo.
