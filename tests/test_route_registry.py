import copy
import json
import sys
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"tools"))
from check_route_registry import FORMAT_IDS, EDITORIAL_IDS, validate, check

class Registry(unittest.TestCase):
    def test_exact_inventory(self):
        self.assertEqual(check(ROOT),{"format":39,"editorial":10})
    def test_reject(self):
        original=json.loads((ROOT/"portable/format-recipes.json").read_text())["recipes"]
        for kind in ("extra","missing","duplicate","substitution"):
            data=copy.deepcopy(original)
            if kind=="extra":data.append({"id":"new"})
            elif kind=="missing":data.pop()
            elif kind=="duplicate":data[0]["id"]=data[1]["id"]
            else:data[0]["id"]="substitute"
            with self.subTest(kind=kind),self.assertRaises(ValueError):validate(data,FORMAT_IDS,39)
if __name__=="__main__":unittest.main()
