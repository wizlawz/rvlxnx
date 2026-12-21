// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-20. Status: test tool (sandbox only).
// Run: java -cp <WWOSS classes>:. HidCli <dir of v000.txt ...> <pin file or -> <raw|verify> <place>
//   -> one line per payload: file TAB hex(found) TAB hex(carrier) TAB hex(cats) TAB hex(clean) TAB hex(report) TAB hex(hiddenText) TAB hex(row line)
//   every field is the hex of its UTF-8 bytes, so invisible characters are compared exactly. "verify" passes the pin through WWOSS.verifiedPin.
// Works with: WWOSS.java 3.09 (hsHidden, hsHiddenRow, verifiedPin). Questions or changes: bring them back to Hark. Always in beta. Show the work.
import java.nio.file.*;import java.util.*;import java.nio.charset.StandardCharsets;
public class HidCli{
 static String hx(String s){StringBuilder b=new StringBuilder();for(byte x:(s==null?"":s).getBytes(StandardCharsets.UTF_8))b.append(String.format("%02x",x&255));return b.toString();}
 public static void main(String[] a)throws Exception{java.io.File[] fs=new java.io.File(a[0]).listFiles();Arrays.sort(fs);
  String pin=a[1].equals("-")?"":Files.readString(Paths.get(a[1]),StandardCharsets.UTF_8);if(a[2].equals("verify"))pin=WWOSS.verifiedPin(pin);
  for(java.io.File f:fs){if(!f.getName().endsWith(".txt"))continue;String raw=Files.readString(f.toPath(),StandardCharsets.UTF_8);Map<String,String> H=WWOSS.hsHidden(raw,pin);
   String line="";if(!H.get("found").isEmpty())line=WWOSS.rowLine(WWOSS.hsHiddenRow(raw,H,"handshake","Tester","2026-12-20T06:00:00.000Z",a[3]));
   System.out.println(f.getName()+"\t"+hx(H.get("found"))+"\t"+hx(H.get("carrier"))+"\t"+hx(H.get("cats"))+"\t"+hx(H.get("clean"))+"\t"+hx(H.get("report"))+"\t"+hx(H.get("hiddenText"))+"\t"+hx(line));}}}
