// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: test tool (sandbox only).
// Run: java -cp <classes> OwnerVerifyCli <carrier-file> <challenge-file> <sig-b64>  |  OwnerVerifyCli encode <spki-hex>  |  OwnerVerifyCli decode <carrier-file>
// Works with: the APP's OwnerVerify.java compiled on a plain JDK (no Android). Questions or changes: bring them back to Hark. Always in beta. Show the work.
import com.wizlawz.excelsior.OwnerVerify;
import java.nio.file.*;import java.nio.charset.StandardCharsets;
public class OwnerVerifyCli{public static void main(String[] a)throws Exception{
 if(a[0].equals("encode")){byte[] b=new byte[a[1].length()/2];for(int i=0;i<b.length;i++)b[i]=(byte)Integer.parseInt(a[1].substring(2*i,2*i+2),16);System.out.print(OwnerVerify.carrier(b));return;}
 if(a[0].equals("decode")){StringBuilder s=new StringBuilder();for(byte x:OwnerVerify.decode(Files.readString(Path.of(a[1]),StandardCharsets.UTF_8)))s.append(String.format("%02x",x&255));System.out.print(s);return;}
 String c=Files.readString(Path.of(a[0]),StandardCharsets.UTF_8),t=Files.readString(Path.of(a[1]),StandardCharsets.UTF_8);String[] why={""};
 boolean ok=OwnerVerify.verify(c,t,a[2],why);System.out.print(ok?"ok":why[0]);}}
