# Local relay to the live GitHub Pages site (the sandbox browser can't authenticate to the egress proxy itself).
# Every request is fetched first-hand from https://wizlawz.github.io/rvlxnx/ and returned with the live status and bytes.
import http.server, urllib.request, sys
BASE=sys.argv[2] if len(sys.argv)>2 else "https://wizlawz.github.io/rvlxnx"
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        url=BASE+s.path
        try:
            r=urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile","Cache-Control":"no-cache"}),timeout=30)
            code,body,ct=r.status,r.read(),r.headers.get("Content-Type","")
        except urllib.error.HTTPError as e: code,body,ct=e.code,e.read(),e.headers.get("Content-Type","text/html")
        s.send_response(code);s.send_header("Content-Type",ct);s.send_header("Content-Length",str(len(body)));s.end_headers();s.wfile.write(body)
        sys.stderr.write(f"{code} {s.path}\n")
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(("127.0.0.1",int(sys.argv[1])),H).serve_forever()
