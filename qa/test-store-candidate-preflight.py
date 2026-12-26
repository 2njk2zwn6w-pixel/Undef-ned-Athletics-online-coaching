"""Fail-closed tests only: synthetic files, no signing keys or store accounts."""
import plistlib
import runpy
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parent
m=runpy.run_path(str(ROOT/"store-candidate-preflight.py"))
PRODUCTION="https://coaching.example.com"
TEST_FINGERPRINT="0"*64
class StoreGate(unittest.TestCase):
    def test_origin_rejects_staging_invalid_non_https_and_ip(self):
        for origin in ("http://example.com","https://app-staging.example.com","https://user:pw@example.com",
                       "https://example.com/path","https://localhost","https://127.0.0.1","https://example.invalid"):
            with self.subTest(origin=origin),self.assertRaises(ValueError):m["approved_origin"](origin)
        self.assertEqual(m["approved_origin"](PRODUCTION),PRODUCTION.encode())
    def test_bundle_needs_approved_origin_and_no_staging_origin(self):
        for bundle in (b"no production",m["STAGING_ORIGIN"]+PRODUCTION.encode()):
            with self.assertRaises(ValueError):m["verify_origin"](bundle,PRODUCTION)
        m["verify_origin"](PRODUCTION.encode(),PRODUCTION)
    def test_staging_aab_rejected_before_signing_tools(self):
        with tempfile.TemporaryDirectory() as work:
            aab=Path(work)/"synthetic.aab"
            with zipfile.ZipFile(aab,"w") as z:z.writestr("base/manifest/AndroidManifest.xml",b"com.undefinedathletics.coaching.staging")
            with self.assertRaisesRegex(ValueError,"staging AAB"):
                m["android_preflight"](aab,"com.example.release",TEST_FINGERPRINT,Path(work)/"unused.jar",PRODUCTION)
    def test_simulator_package_rejected(self):
        with tempfile.TemporaryDirectory() as work:
            ipa=Path(work)/"synthetic.ipa"
            with zipfile.ZipFile(ipa,"w") as z:
                z.writestr("Payload/Test.app/Info.plist",plistlib.dumps({"CFBundleIdentifier":"com.example.release","CFBundleSupportedPlatforms":["iPhoneSimulator"]}))
            with self.assertRaisesRegex(ValueError,"device platform"):
                m["ios_preflight"](ipa,"com.example.release",TEST_FINGERPRINT,PRODUCTION)
    def test_test_ids_and_unspecified_certificate_rejected(self):
        for identifier in ("","com.example.test","com.example.staging","com.example.debug"):
            with self.assertRaises(ValueError):m["reject_test_id"](identifier)
        with self.assertRaises(ValueError):m["normalized_fingerprint"]("not a certificate")
if __name__=="__main__":unittest.main(verbosity=2)
