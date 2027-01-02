import copy, hashlib, json, pathlib, sys, tempfile, unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"tools"))
from unittest.mock import patch
import direct_short as D
ROOT=pathlib.Path(__file__).resolve().parents[1]/"examples/short-direction"
class Direction(unittest.TestCase):
 def load(self,n="action-led"):return D.read(ROOT/(n+".json"))
 def test_action_plan(self):
  r=D.plan(self.load());self.assertEqual(r["status"],"PLAN_READY_FOR_DRAFT");self.assertEqual(r["creative_approval"],"PENDING")
 def test_negative(self):
  r=D.plan(self.load("slide-like-negative"));self.assertEqual(r["status"],"HOLD_EDITORIAL_REVIEW");self.assertTrue({"NO_VISIBLE_CHANGE","COSMETIC_OPENINGS","COMPOSITION_RUN","REUSED_SETUP"}<=set(f["code"] for f in r["flags"]))
 def test_quiet(self):self.assertEqual(D.plan(self.load("quiet-factual"))["status"],"PLAN_READY_FOR_DRAFT")
 def test_bad_payoff(self):
  d=self.load();d["shots"][0]["payoff_frame"]=1
  with self.assertRaises(ValueError):D.plan(d)
 def test_bad_coverage(self):
  d=self.load();d["shots"][1]["start_frame"]+=1
  with self.assertRaises(ValueError):D.plan(d)
 def test_bad_rights(self):
  d=self.load();d["shots"][0]["asset_rights"]="pending"
  self.assertIn("HOLD_RIGHTS",[x["code"] for x in D.plan(d)["flags"]])
 def test_hidden_evidence(self):
  d=self.load("quiet-factual");d["shots"][0]["visible_in_clean_pass"]=False
  self.assertEqual(D.plan(d)["flags"][0]["code"],"EVIDENCE_HIDDEN")
 def test_history(self):
  d=self.load();d["history"]=[dict(source_id="slot-detail",film_id="earlier",function="obstacle")]
  self.assertIn("CROSS_FILM_REUSE",[f["code"] for f in D.plan(d)["flags"]])
 def test_no_history(self):self.assertEqual(D.plan(self.load())["history_status"],"NOT_PROVIDED")
 def test_reference_transfer(self):
  d=self.load();d["reference_analysis"]=[dict(reference_id="r",observed_event="speaker points to diagram",why_here="explains cause",target_shot="B",target_semantic_trigger="explain the constraint",rights_status="reference-only",reference_seconds=2.2)]
  self.assertEqual(D.plan(d)["status"],"PLAN_READY_FOR_DRAFT")
  d["reference_analysis"][0]["target_semantic_trigger"]="wrong"
  with self.assertRaises(ValueError):D.plan(d)
 def test_caption_fingerprint(self):
  with tempfile.TemporaryDirectory() as t:
   a=pathlib.Path(t)/"a";b=pathlib.Path(t)/"b";a.mkdir();b.mkdir()
   for x in D.CAPTION_FILES:
    (a/x).write_text("synthetic "+x);(b/x).write_text("synthetic "+x)
   self.assertEqual(D.compare_captions(a,b)["status"],"BYTE_IDENTICAL")
   (b/D.CAPTION_FILES[0]).write_text("changed")
   self.assertEqual(D.compare_captions(a,b)["status"],"HOLD_CAPTION_CHANGE")
 def test_not_approved_even_when_plan_clean(self):
  d=self.load();self.assertFalse(D.plan(d)["publication_authorized"])
 def test_duplicate_json_rejected(self):
  with self.assertRaises(ValueError):json.loads('{"a":1,"a":2}',object_pairs_hook=D.unique)
 def test_init_not_ready(self):
  with self.assertRaises(ValueError):D.plan(D.skeleton())
 def test_review_not_automatic(self):
  d=self.load()
  with tempfile.TemporaryDirectory() as t:
   root=pathlib.Path(t)
   r={"plan_sha256":hashlib.sha256(json.dumps(d,sort_keys=True,separators=(",",":"),ensure_ascii=False).encode()).hexdigest(),"reviewer_role":"self","checks":{k:{"status":"PASS","observation":"Synthetic test declaration only"} for k in D.REVIEW_CHECKS},"flag_resolutions":{}}
   for k in ("captioned_master","clean_picture","weak_before","weak_after"):
    (root/k).write_text(k);r[k]=k
   for name in ("approved_captions","candidate_captions"):
    (root/name).mkdir();r[name]=name
    for x in D.CAPTION_FILES:(root/name/x).write_text(x)
   with self.assertRaises(ValueError):D.review(d,r,root)
   synthetic_probe={"width":1080,"height":1920,"fps":"30","frames":360,"audio":False}
   with patch.object(D,"probe_picture",return_value=synthetic_probe):
    out=D.review(d,r,root);self.assertEqual(out["status"],"EVIDENCE_READY_FOR_OWNER");self.assertEqual(out["creative_approval"],"PENDING_OWNER")
    r["checks"]["picture_only"]["status"]="FAIL";self.assertEqual(D.review(d,r,root)["status"],"HOLD_REVIEW")
    r["checks"]["picture_only"]["status"]="PASS";r["plan_sha256"]="0"*64
    with self.assertRaises(ValueError):D.review(d,r,root)
if __name__=="__main__":unittest.main()
