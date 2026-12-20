# Unicode carrier public half only; private key phone hardware; copying proves nothing
INITIAL="0oo0o00o"
def carrier(public_bytes): return INITIAL+"".join(chr(0xFE00+(b>>4))+chr(0xFE00+(b&15)) for b in public_bytes)
def decode(s):
 n=[ord(c)-0xFE00 for c in s if 0xFE00<=ord(c)<=0xFE0F]
 return bytes((n[i]<<4)|n[i+1] for i in range(0,len(n)-1,2))
