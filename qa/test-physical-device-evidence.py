import copy
from datetime import date
from pathlib import Path
import runpy
import tempfile
import unittest

m=runpy.run_path(str(Path(__file__).with_name("physical-device-evidence.py")))
SHA="1"*64
COMMIT="2"*40
TODAY=date(2026,12,26)
def sample(platform="android"):
    return dict(platform=platform,physical_device=True,model="Synthetic test fixture model",
        os_version="16" if platform=="android" else "26.5",artifact_sha256=SHA,
        source_commit=COMMIT,test_date="2026-12-26",delivery_reference="fixture-only",
        results={case:{"status":"pass","evidence_reference":"fixture-"+case} for case in m["REQUIRED"]})
class Evidence(unittest.TestCase):
    def check(self,r,platform="android"):
        return m["validate"](r,platform,SHA,COMMIT,TODAY)
    def test_complete_synthetic_shape(self):
        self.assertEqual(self.check(sample()),13)
        self.assertEqual(self.check(sample("ios"),"ios"),13)
    def test_emulator_rejected(self):
        for key,val in (("physical_device",False),("model","Android Emulator"),("model","iPhone Simulator")):
            r=sample();r[key]=val
            with self.assertRaises(ValueError):self.check(r)
    def test_wrong_platform_or_candidate_rejected(self):
        for key,val in (("platform","ios"),("artifact_sha256","3"*64),("source_commit","4"*40)):
            r=sample();r[key]=val
            with self.assertRaises(ValueError):self.check(r)
    def test_missing_scenario_rejected(self):
        r=sample();del r["results"]["speech_tr_live"]
        with self.assertRaises(ValueError):self.check(r)
    def test_not_passed_rejected(self):
        for status in ("fail","blocked","skipped",True):
            r=sample();r["results"]["speech_en_live"]["status"]=status
            with self.assertRaises(ValueError):self.check(r)
    def test_missing_evidence_rejected(self):
        for value in ("","TODO","n/a",None):
            r=sample();r["results"]["speech_tr_live"]["evidence_reference"]=value
            with self.assertRaises(ValueError):self.check(r)
    def test_future_or_invalid_date_rejected(self):
        for value in ("2027-01-01","2026-13-01","20261226"):
            r=sample();r["test_date"]=value
            with self.assertRaises(ValueError):self.check(r)
    def test_extra_private_fields_rejected(self):
        r=sample();r["device_serial"]="fixture"
        with self.assertRaises(ValueError):self.check(r)
    def test_duplicate_json_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"fixture.json";p.write_text('{"status":"fail","status":"pass"}')
            with self.assertRaises(ValueError):m["strict_json"](p)
if __name__=="__main__":unittest.main(verbosity=2)
