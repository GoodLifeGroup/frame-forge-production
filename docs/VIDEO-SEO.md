# Find the promise the footage actually keeps

The ZIP is built for production. It does not post, track visitors or connect accounts. Use the card and description to answer a real viewer question. Treat the first few frames as a check on the headline.

## A release packet in one command

~~~sh
node tools/desk.cjs films/channel.json tools/publication.json
~~~

The folder under out/desk-* contains a frame ledger, empty rights decisions, a script sidecar and distribution.md. A frozen example lives in examples/channel. The sample is intentionally unreleased. Use the output to settle the edit before you write final metadata.

| Test | A — people | B — cargo |
|---|---|---|
| Viewer question | Who travelled on that scheduled service? | What else was on the plane? |
| Title draft | The single passenger on the 1919 London–Paris service | Why a reporter flew to Paris with Devonshire cream in 1919 |
| Share headline | One seat over the Channel | Cream, grouse and newsprint |
| Proof frame | 326, the reporter | 483, the cargo list |
| Editorial risk | Could imply it always had one passenger | “Why” suggests an explanation of the cargo that the script lacks |

**Repair B before testing.** Use “What flew with a reporter from London to Paris in 1919?” Narrow A to “One passenger on opening day, London to Paris, 1919”. Both refer to the same first flight. Never test an unsupported promise.

For a single-variable experiment use the same frame and lead copy under both titles. For a cover-only experiment keep the title fixed. Select the frame, enter a short Cover headline and choose Share card. Inspect the 1200 × 630 PNG for awkward crop, legibility, verbs and accurate labels. For a 16:9 thumbnail export PNG from the wide project. Check the actual destination crop.

**Suggested description**

On 25 August 1919 a reporter left Hounslow Heath on a daily service to Paris. The cargo included Devonshire cream and newspapers. Follow the illustrated route to Le Bourget and see what changed that August.

Add the British Airways and aviation archive records in SOURCES-V2.md, credit the geographic data and disclose the schematic aircraft and geography. Link a relevant next episode only when it exists.

## Optional web publication

1. Verify the exported media duration. Fill a copy of tools/publication.json with a precise public title and description, actualSeconds, the original ISO timestamp with time zone, a public thumbnail and a direct file URL or playable embed URL. Keep fields blank until known.
2. After reviewing the actual file, page and permissions, set reviewed true and rerun the desk with the final project. A missing value, placeholder domain or inconsistent duration can withhold video.jsonld. The syntax check makes no network calls. It cannot verify hosting, crawlability, rights or eligibility.
3. Put the same video and accurate visible details prominently on its dedicated page. Use the platform's safe JSON-LD serialization. Test with Google's [Rich Results Test](https://search.google.com/test/rich-results) on public content only. Inspect rendered metadata and media access. Keep unpublished drafts private.
4. A manual YouTube chapter list needs 00:00 first, at least three sections in increasing order and ten seconds per section. The 27.5-second example gets none. A short form usually benefits more from an honest opening.

## Measure with restraint

Write the primary metric, guardrail and observation window before launch. For example, compare thumbnail click rate within the same source and format, with early retention as the guardrail. Use actual impressions and eligible plays, annotate campaign or audience changes, and avoid declaring a winner on a tiny or unmatched sample. If clicks rise while viewers leave before the promise is paid off, view the first cut and check for a mismatch.

| Version | Format / source | Date window | Eligible impressions | Clicks | Plays | Reached proof | Decision |
|---|---|---|---|---|---|---|---|
| A | | | | | | | |
| B | | | | | | | |

Use only authorized analytics exports. No data collection or API keys are required here. See [source notes](SOURCES-V2.md).
