# Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: test tool (sandbox only).
# Run: python3 carrier.py <spki-hex>  -> prints the carrier made by the OWNER'S OWN unicode-carrier.py (imported unchanged).
# Works with: WWOSS handoff unicode-carrier.py. Questions or changes: bring them back to Hark. Always in beta. Show the work.
import sys, importlib.util
spec=importlib.util.spec_from_file_location("uc","/workspace/work/android/wwoss/unicode-carrier.py");uc=importlib.util.module_from_spec(spec);spec.loader.exec_module(uc)
if sys.argv[1]=="decode":
    print(uc.decode(sys.stdin.read()).hex())
else:
    sys.stdout.write(uc.carrier(bytes.fromhex(sys.argv[1])))
