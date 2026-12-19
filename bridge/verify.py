# Built by Hark, for Lighthouse (Wizlawz). Unified Bridge ledger verifier (beta). Always in beta. Show the work.
import json,hashlib,sys
d=json.load(open(sys.argv[1] if len(sys.argv)>1 else "ledger.json")); prev="0"*64
for r in d["rows"]:
    c=json.dumps([d["schema"]]+[r[k] for k in ["id","type","ref_id","house","role","project","status","state","payload","payload_sha256","note","ts"]],separators=(",",":"),ensure_ascii=False)
    h=hashlib.sha256((c+prev).encode()).hexdigest()
    if r["prev_hash"]!=prev or h!=r["hash"]: print("BREAK at",r["id"]); sys.exit(1)
    prev=h
print("CHAIN PASS",len(d["rows"]),"rows, head",prev)
