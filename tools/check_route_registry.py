"""Pin exact reviewed route IDs; fails substitutions, omissions, and duplicates."""
from pathlib import Path
import json

FORMAT_IDS = set("""
animated-comic-story block-world-microstory call-in-show chalkboard-whiteboard
comparative-ranking documentary-file drama-story editorial-collage expert-seminar
fiber-miniature folded-paper-explainer historical-viewpoint map-narrative
mechanism-explainer motif-match-montage natural-founder notebook-diagram
objection-debate painted-storybook parallel-progress-comparison
parameterized-brand-close podcast-dialogue pose-driven-character-story
presenter-breakdown product-mascot quiet-atmosphere-story reaction-to-product-proof
retro-fictional-broadcast retro-low-poly-sitcom rubber-hose-rhythm screen-demo
single-message-presenter skeleton-narrative song-storyboard spatial-exploration
split-personality street-qa tactile-character vsl
""".split())
EDITORIAL_IDS = set("""
conceptual-essay data-journalism decision-comparison evidence-investigation
human-editorial-story process-explanation product-intelligence screen-life
spatial-reportage tactile-metaphor
""".split())


def validate(recipes, reviewed, count):
    ids=[r["id"] for r in recipes]
    actual=set(ids)
    if len(ids)!=len(actual) or len(actual)!=len(reviewed) or len(reviewed)!=count:
        raise ValueError("registry count or duplicate ID")
    if actual!=reviewed:
        raise ValueError(f"registry changed: missing {reviewed-actual}; unexpected {actual-reviewed}")
    return len(ids)

def check(root):
    return {name:validate(json.loads((root/"portable"/f"{name}-recipes.json").read_text())["recipes"],ids,count)
            for name,ids,count in (("format",FORMAT_IDS,39),("editorial",EDITORIAL_IDS,10))}

if __name__=="__main__":
    print("Verified exact registry IDs:",check(Path(__file__).resolve().parents[1]))
