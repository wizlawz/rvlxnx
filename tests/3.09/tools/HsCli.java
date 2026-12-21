// Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: test tool (sandbox only).
// Run: java -cp <WWOSS classes>:. HsCli read <dir>             -> one TSV line per payload file: name kind lang name pkind what summary
//      java -cp <WWOSS classes>:. HsCli rows <dir> <ledgers> <place>  -> each payload taken by the Java door into its own fresh ledger
// Works with: WWOSS.java 3.09 (hsInterpret, hsTake). Questions or changes: bring them back to Hark. Always in beta. Show the work.
import java.nio.file.*;import java.util.*;import java.nio.charset.StandardCharsets;
public class HsCli{public static void main(String[] a)throws Exception{java.io.File[] fs=new java.io.File(a[1]).listFiles();Arrays.sort(fs);
 for(java.io.File f:fs){if(!f.getName().endsWith(".txt"))continue;String raw=Files.readString(f.toPath(),StandardCharsets.UTF_8);
  if(a[0].equals("rows")){WWOSS.hsTake(Paths.get(a[2],f.getName().replace(".txt",".tsv")),raw,a[3],true);continue;}
  Map<String,String> R=WWOSS.hsInterpret(raw);StringBuilder b=new StringBuilder(f.getName());
  for(String k:new String[]{"kind","lang","name","pkind","what","summary"})b.append('\t').append(WWOSS.esc(R.get(k)));System.out.println(b);}}}
