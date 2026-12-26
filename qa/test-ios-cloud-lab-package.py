"""Synthetic archive tests only; not a real iOS build."""
import io
from pathlib import Path
import plistlib
import runpy
import struct
import tarfile
import tempfile
import unittest
import zipfile
M=runpy.run_path(str(Path(__file__).with_name("ios-cloud-lab-package.py")))
def binary(platform=2,cpu=0x100000c):
    return struct.pack("<8I",0xfeedfacf,cpu,0,2,1,24,0,0)+struct.pack("<6I",0x32,24,platform,0,0,0)+b"UndefinedVoiceModule"
def fixture(path,identifier=None,platform=2,plist_platform="iPhoneOS",origin=None,extra=None,symlink=None):
    root="Test.app"
    info=dict(CFBundleIdentifier=identifier or M["STAGING_ID"],CFBundleSupportedPlatforms=[plist_platform],CFBundleExecutable="Test")
    for k in ("NSMicrophoneUsageDescription","NSSpeechRecognitionUsageDescription","NSCameraUsageDescription","NSPhotoLibraryUsageDescription"):info[k]="fixture"
    rows={"Info.plist":plistlib.dumps(info),"Test":binary(platform),"main.jsbundle":origin or M["STAGING_ORIGIN"],"PrivacyInfo.xcprivacy":plistlib.dumps({"NSPrivacyTracking":False})}
    rows.update(extra or {})
    with tarfile.open(path,"w:gz") as t:
        for name,data in rows.items():
            h=tarfile.TarInfo(root+"/"+name);h.size=len(data);h.mode=0o755 if name=="Test" else 0o644;t.addfile(h,io.BytesIO(data))
        if symlink is not None:
            h=tarfile.TarInfo(root+"/link");h.type=tarfile.SYMTYPE;h.linkname=symlink;h.mode=0o777;t.addfile(h)
class Gate(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.a=Path(self.tmp.name)/"fixture.tar.gz";self.out=Path(self.tmp.name)/("fixture"+M["SUFFIX"])
    def pack(self,**kwargs):
        fixture(self.a,**kwargs)
        return M["package"](self.a,M["sha256"](self.a),self.out)
    def test_shape_and_executable_mode(self):
        self.assertEqual(self.pack(),M["sha256"](self.out))
        with zipfile.ZipFile(self.out) as z:
            self.assertIsNone(z.testzip())
            self.assertEqual(z.getinfo("Payload/Test.app/Test").external_attr>>16&0o777,0o755)
    def test_simulator_macho(self):
        with self.assertRaises(ValueError):self.pack(platform=7)
    def test_simulator_plist(self):
        with self.assertRaises(ValueError):self.pack(plist_platform="iPhoneSimulator")
    def test_nonstaging_id(self):
        with self.assertRaises(ValueError):self.pack(identifier="com.example.production")
    def test_nonstaging_origin(self):
        with self.assertRaises(ValueError):self.pack(origin=b"https://example.com")
    def test_provisioning(self):
        with self.assertRaises(ValueError):self.pack(extra={"embedded.mobileprovision":b"fixture"})
    def test_bad_digest(self):
        fixture(self.a)
        with self.assertRaises(ValueError):M["package"](self.a,"0"*64,self.out)
    def test_path_traversal(self):
        with self.assertRaises(ValueError):self.pack(extra={"../escape":b"fixture"})
    def test_symlink_escape(self):
        with self.assertRaises(ValueError):self.pack(symlink="../escape")
    def test_internal_symlink_preserved(self):
        self.pack(symlink="Test")
        with zipfile.ZipFile(self.out) as z:self.assertEqual(z.read("Payload/Test.app/link"),b"Test")
    def test_output_no_overwrite(self):
        self.pack()
        with self.assertRaises(ValueError):M["package"](self.a,M["sha256"](self.a),self.out)
if __name__=="__main__":unittest.main(verbosity=2)
