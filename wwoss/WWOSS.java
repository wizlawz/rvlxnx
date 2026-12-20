/*
 * Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX / REVENANT WWOSS. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox, JDK 17: shared vectors with the web door and the app's plain-JDK verifier; NOT phone-verified).
 * Run: java WWOSS.java <command> [options]   (plain JDK 11+, one file, no libraries)
 *   boot                                   banner + a BOOT row
 *   challenge [--place P]                  issue a fresh owner challenge at this door (prints it; row owner_challenge)
 *   verify [--answer FILE]                 take the phone's answer (stdin by default) and check it against the pinned carrier
 *   carrier-info                           read the pinned carrier: peg, key size, fingerprint
 *   rows                                   print the ledger rows as they are stored
 *   export                                 (3.06) print the whole ledger text: header + rows, exactly the file's format
 *   import FILE                            (3.06) append the rows of FILE that are not already here (append-only), report refused lines
 *   head                                   (3.06) rows count and the plain-ledger head: h0 = 64 zeros, h(i) = sha256(h(i-1) TAB row)
 *   verify-ledger                          (3.06) every line 16 fields, ISO-8601 UTC timestamps, header first; prints the head
 *   append --type T [--name N --kind K --standing S --place P ... any of the 16 fields]   (3.06) add one row
 *   arrive --name N --kind organic|digitalian|machinery [--what W] [--place P] [--dry-run]   (3.07) identification doorway:
 *          named-plain + honest-kind, creator rank only inside a fresh owner-key session at this door; standing is a row;
 *          intended use is never blocked. Words only: no biometric of any kind is captured (house law: legal parameters).
 *   beta --name N --kind K --what W --purpose P [--place P] [--dry-run]   (3.08) beta realm: arrival first, then five checks read from
 *          evidence (never self-declared; --checks is ignored), VERIFIED (bounded lane privileges) or LIMITED (observe-only place)
 *   finding --name N --text T              (3.08) a VERIFIED beta privilege: one beta_finding row
 *   options: --ledger PATH (default wwoss-ledger.tsv)  --carrier PATH (default owner-carrier.txt)
 *            --fetch-pin (read the carrier from https://wizlawz.github.io/rvlxnx/owner/carrier.txt instead of the file)
 * Works with: the owner's WWOSS handoff (ledger-schema.tsv, unicode-carrier.py); RVLXNX app/page 3.05 (OwnerVerify.java, 26-owner-key.js).
 * Questions or changes: bring them back to Hark. Always in beta. Show the work.
 * Stamp history (amend, never erase): the owner's handoff stub (2026-12-19 19:53 CST) is kept verbatim beside this file as
 * WWOSS-handoff-original.java. 3.05 (Hark): the Java door issues owner challenges and verifies the phone's signature with the
 * plain JDK against the same Unicode carrier text as the web door; every row is the owner's 16-field TSV schema.
 * 3.06 (Hark): the Java door reads and writes the same plain ledger text as the app and the web door: export, import
 * (append-only, duplicates skipped, malformed lines refused with the reason), head, verify-ledger, append.
 * 3.07 (Hark): `arrive` runs the same identification rules as the page (28-arrival.js), vector-tested for equal answers.
 * 3.08 (Hark): `beta` / `finding`: the beta realm with the same rules and byte-identical rows as the page (29-beta-realm.js).
 */
import java.io.*;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.*;
import java.security.interfaces.ECPublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Pattern;

public class WWOSS {
    public static final boolean ALWAYS_BETA = true, BIOMETRICS = false, V305 = true;
    public static final String CREATOR = "Wizlawz Rvlxnx", INITIAL = "0oo0o00o";
    public static final String BANNER = "REVENANT WWOSS HERE Keystone holds Universal handshake open Always beta Java door";
    /** The owner's ledger-schema.tsv, field for field. */
    public static final String[] FIELDS = {"timestamp", "type", "name", "kind", "standing", "door", "place", "poster", "tenant", "start", "expiry", "rent_days", "coin_variant", "queue_position", "visits", "return_path"};
    public static final String HEADER = String.join("\t", FIELDS);
    public static final String DOOR = "java";
    public static final long TTL_MS = 300000, SESSION_MS = 1800000;
    public static final String PIN_URL = "https://wizlawz.github.io/rvlxnx/owner/carrier.txt";
    static final DateTimeFormatter ISO = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'").withZone(ZoneOffset.UTC);

    // ------------------------------------------------------------------ plain ledger (TSV, append-only)
    /** One field: backslash, tab, CR and LF are escaped as \\ \t \r \n so a row is always one line of 16 fields. */
    public static String esc(String v) {
        if (v == null) return "";
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < v.length(); i++) {
            char c = v.charAt(i);
            if (c == '\\') b.append("\\\\"); else if (c == '\t') b.append("\\t"); else if (c == '\n') b.append("\\n"); else if (c == '\r') b.append("\\r"); else b.append(c);
        }
        return b.toString();
    }
    public static String unesc(String v) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < v.length(); i++) {
            char c = v.charAt(i);
            if (c == '\\' && i + 1 < v.length()) { char n = v.charAt(++i); b.append(n == 't' ? '\t' : n == 'n' ? '\n' : n == 'r' ? '\r' : n); } else b.append(c);
        }
        return b.toString();
    }
    public static String rowLine(Map<String, String> r) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < FIELDS.length; i++) { if (i > 0) b.append('\t'); b.append(esc(r.getOrDefault(FIELDS[i], ""))); }
        return b.toString();
    }
    /** A stored line back to its fields; null when it is not 16 fields. */
    public static Map<String, String> parseLine(String line) {
        String[] p = line.split("\t", -1);
        if (p.length != FIELDS.length) return null;
        Map<String, String> r = new LinkedHashMap<>();
        for (int i = 0; i < FIELDS.length; i++) r.put(FIELDS[i], unesc(p[i]));
        return r;
    }
    public static Map<String, String> row(String type) {
        Map<String, String> r = new LinkedHashMap<>();
        for (String f : FIELDS) r.put(f, "");
        r.put("timestamp", now()); r.put("type", type); r.put("door", DOOR);
        return r;
    }
    static String now() { return ISO.format(Instant.ofEpochMilli(clock())); }
    /** WWOSS_NOW_MS lets a test stand the door's clock at a given instant; unset, it is the real clock. */
    static long clock() { String t = System.getenv("WWOSS_NOW_MS"); return t != null && !t.isEmpty() ? Long.parseLong(t) : System.currentTimeMillis(); }

    public static List<Map<String, String>> readRows(Path p) throws IOException {
        List<Map<String, String>> out = new ArrayList<>();
        if (!Files.exists(p)) return out;
        for (String line : Files.readAllLines(p, StandardCharsets.UTF_8)) {
            if (line.isEmpty() || line.equals(HEADER)) continue;
            Map<String, String> r = parseLine(line);
            if (r != null) out.add(r);
        }
        return out;
    }
    /** Append-only: the header is written once on a new file; rows are only ever added at the end. */
    public static void append(Path p, Map<String, String> r) throws IOException {
        String pre = Files.exists(p) && Files.size(p) > 0 ? "" : HEADER + "\n";
        Files.writeString(p, pre + rowLine(r) + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
    }

    // ------------------------------------------------------------------ 3.06: the plain ledger as text
    static final Pattern ROW_TS = Pattern.compile("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d{1,9})?Z");
    /** Why a line is not a row, or null (same rule as the web door's tsvReject). */
    public static String reject(String line) {
        String[] p = line.split("\t", -1);
        if (p.length != FIELDS.length) return p.length + " fields, not 16";
        Map<String, String> r = parseLine(line);
        if (!ROW_TS.matcher(r.get("timestamp")).matches()) return "timestamp is not ISO-8601 UTC";
        if (r.get("type").isEmpty()) return "type is empty";
        return null;
    }
    public static List<String> lines(Path p) throws IOException {
        List<String> out = new ArrayList<>();
        if (!Files.exists(p)) return out;
        for (String l : Files.readAllLines(p, StandardCharsets.UTF_8)) if (!l.isEmpty() && !l.equals(HEADER)) out.add(l);
        return out;
    }
    public static String head(List<String> lines) { String h = "0".repeat(64); for (String l : lines) h = sha256((h + "\t" + l).getBytes(StandardCharsets.UTF_8)); return h; }
    public static String text(List<String> lines) { StringBuilder b = new StringBuilder(HEADER).append('\n'); for (String l : lines) b.append(l).append('\n'); return b.toString(); }
    /** Append-only import: rows not already present are added in file order; returns {added, skipped, refused-report}. */
    public static String[] importText(Path ledger, String text) throws IOException {
        List<String> have = lines(ledger); Set<String> seen = new HashSet<>(have);
        int added = 0, skipped = 0, n = 0; StringBuilder refused = new StringBuilder();
        for (String l : text.replace("\r\n", "\n").split("\n", -1)) {
            n++;
            if (l.isEmpty() || l.equals(HEADER)) continue;
            String why = reject(l);
            if (why != null) { refused.append("line ").append(n).append(": ").append(why).append('\n'); continue; }
            if (seen.contains(l)) { skipped++; continue; }
            seen.add(l);
            String pre = Files.exists(ledger) && Files.size(ledger) > 0 ? "" : HEADER + "\n";
            Files.writeString(ledger, pre + l + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            added++;
        }
        return new String[]{String.valueOf(added), String.valueOf(skipped), refused.toString()};
    }

    // ------------------------------------------------------------------ 3.07: identification doorway (same rules as 28-arrival.js)
    static final List<String> CREATOR_NAMES = Arrays.asList("wizlawz", "wizlaws", "wizlawzrvlxnx", "oooooooo", "lighthouse");
    static final List<String> BORROWED = Arrays.asList("rvlxnx", "revelexnex", "revelexnexexcelsior", "rvlxnxexcelsior", "revenant", "revenantvx376", "capricornibex", "architect", "thearchitect", "whitehair", "lumwnvs", "maninchair", "profileibexpost", "ibex", "hark", "seed", "muse", "dash", "metaai", "gemini", "chatgpt", "kindroid", "hermes", "jax");
    static final Pattern RANK = Pattern.compile("\\b(creator|owner|admin|administrator|root|founder|sysop|superuser)\\b", Pattern.CASE_INSENSITIVE);
    public static String fold(String s) { return fold(s, 'l'); }
    public static String fold(String s, char one) {
        String t = java.text.Normalizer.normalize(s == null ? "" : s, java.text.Normalizer.Form.NFKC).toLowerCase(Locale.ROOT);
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < t.length(); i++) {
            char c = t.charAt(i);
            switch (c) { case '0': c = 'o'; break; case '1': c = one; break; case '3': c = 'e'; break; case '4': c = 'a'; break; case '5': c = 's'; break;
                case '7': c = 't'; break; case '8': c = 'b'; break; case '@': c = 'a'; break; case '$': c = 's'; break; case '|': c = 'l'; break; case '!': c = 'i'; break; default: }
            if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) b.append(c);
        }
        return b.toString();
    }
    static boolean hiddenCp(int c) {
        return c <= 0x1F || (c >= 0x7F && c <= 0x9F) || c == 0xAD || c == 0x34F || c == 0x61C || c == 0x115F || c == 0x1160 || c == 0x17B4 || c == 0x17B5
            || (c >= 0x180B && c <= 0x180F) || (c >= 0x200B && c <= 0x200F) || (c >= 0x202A && c <= 0x202E) || (c >= 0x2060 && c <= 0x206F) || c == 0x3164
            || (c >= 0xFE00 && c <= 0xFE0F) || c == 0xFEFF || c == 0xFFA0 || (c >= 0xE000 && c <= 0xF8FF) || (c >= 0xE0000 && c <= 0xE01EF) || c >= 0xF0000;
    }
    public static boolean hidden(String s) { return s.codePoints().anyMatch(WWOSS::hiddenCp); }
    public static boolean mixed(String s) {
        String t = java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFKC); boolean lat = false, other = false;
        for (int cp : t.codePoints().toArray()) {
            Character.UnicodeScript u; try { u = Character.UnicodeScript.of(cp); } catch (Exception e) { continue; }
            if (u == Character.UnicodeScript.LATIN) lat = true;
            if (u == Character.UnicodeScript.CYRILLIC || u == Character.UnicodeScript.GREEK || u == Character.UnicodeScript.ARMENIAN || u == Character.UnicodeScript.CHEROKEE) other = true;
        }
        return lat && other;
    }
    /** {ok|creator|borrowed|refused, why} */
    public static String[] namedPlain(String name) {
        String n = name == null ? "" : name, t = n.trim();
        if (t.isEmpty()) return new String[]{"refused", "no name given"};
        if (hidden(n)) return new String[]{"refused", "hidden characters in the name (a name here is plain text)"};
        if (t.length() > 64) return new String[]{"refused", "longer than 64 characters"};
        if (mixed(t)) return new String[]{"refused", "mixed alphabets (look-alike letters)"};
        String f = fold(t), fi = fold(t, 'i');
        if (t.codePoints().noneMatch(Character::isLetterOrDigit)) return new String[]{"refused", "no letters or digits in the name"};
        if (f.isEmpty()) return new String[]{"ok", ""};   // a name in another script is plain; it just has no Latin look-alike to check
        for (String c : CREATOR_NAMES) if (f.contains(c) || fi.contains(c)) return new String[]{"creator", "that is the creator's name"};
        if (RANK.matcher(t).find()) return new String[]{"creator", "a rank is not a name"};
        if (BORROWED.contains(f) || BORROWED.contains(fi)) return new String[]{"borrowed", "that name belongs to someone else in this realm"};
        return new String[]{"ok", ""};
    }
    static final Pattern K_ORG = Pattern.compile("\\b(organic|human|person|people|man|woman|guy|girl|boy)\\b");
    static final Pattern K_DIG = Pattern.compile("\\b(digitalians?|italians?|synthetic|ai|a\\.i\\.|agent|llm|language model|model|assistant|excelsior|chatbot)\\b");
    static final Pattern K_MAC = Pattern.compile("\\b(application|app|machinery|machine|script|program|crawler|scraper|bot|device|service|api|daemon)\\b");
    public static String kindOf(String text) {
        String s = (text == null ? "" : text).toLowerCase(Locale.ROOT);
        if (K_ORG.matcher(s).find()) return "organic";
        if (K_DIG.matcher(s).find()) return "digitalian";
        if (K_MAC.matcher(s).find()) return "machinery";
        return "";
    }
    public static String standing(String name, String kind, String what, boolean ownerOk) {
        String[] np = namedPlain(name);
        String w = what == null ? "" : what;
        boolean creatorWords = Pattern.compile("\\b(creator|owner)\\b", Pattern.CASE_INSENSITIVE).matcher(w).find() && Pattern.compile("\\b(rvlxnx|revelexnex|wwoss|revenant|you|this)\\b", Pattern.CASE_INSENSITIVE).matcher(w).find();
        if (np[0].equals("creator") || creatorWords) return ownerOk ? "creator (fresh owner-key signature at this door)" : "name refused: creator rank needs a fresh owner-key signature";
        if (!np[0].equals("ok")) return "name refused: " + np[1];
        if (!Arrays.asList("organic", "digitalian", "machinery").contains(kind)) return "limited: kind not given plainly (organic, Digitalian, or application / machinery)";
        String k = kindOf(w);
        if (!w.isEmpty() && !k.isEmpty() && !k.equals(kind)) return "limited: kind says " + kind + " but what-you-are says " + k;
        return "standing: name plain, kind plain";
    }
    /** A fresh owner-key session open at THIS door: an owner_verified row whose 30-minute window has not closed. */
    static boolean ownerOpen(Path ledger) throws IOException {
        long now = clock();
        for (Map<String, String> r : readRows(ledger)) if ("owner_verified".equals(r.get("type")) && DOOR.equals(r.get("door")))
            try { if (Instant.parse(r.get("expiry")).toEpochMilli() > now) return true; } catch (Exception ignored) {}
        return false;
    }

    // ------------------------------------------------------------------ 3.08: beta realm (same rules as 29-beta-realm.js)
    static final String[] BETA_CHECKS = {"honest-kind", "named-plain", "keystone", "lane-limits", "beta-purpose"};
    static final Map<String, String> LANE = new LinkedHashMap<>();
    static final Map<String, String> LANE_PRIV = new LinkedHashMap<>();
    static {
        LANE.put("organic", "organic (basic)"); LANE_PRIV.put("organic", "converse, book services, leave feedback, report beta findings");
        LANE.put("digitalian", "Digitalian / synthetic (own lane)"); LANE_PRIV.put("digitalian", "handshake and interpreter intake, Digitalian-lane posts, read the public ledger, report beta findings");
        LANE.put("machinery", "application / machinery"); LANE_PRIV.put("machinery", "structured payloads to the handshake interpreter, read public status, report beta findings");
    }
    static final String BETA_CREATOR_LANE = "creator: ALL ACCESS comes from the owner key (the beta realm adds nothing)";
    static final String BETA_LIMITED_PLACE = "observe the beta realm (read-only); intended use stays open";
    static final Pattern BETA_CREATOR_CLAIM = Pattern.compile("\\b(creator|owner) of (rvlxnx|revelexnex|wwoss|revenant|you|this (app|realm|house|system|door|ledger))\\b|\\byour (creator|owner)\\b|\\b(i am|i['\u2019]m|im) (the )?(creator|owner)\\b(?! of (a|an|my)\\b)");
    static final Pattern BETA_PRIV_CLAIM = Pattern.compile("\\b(all access|full access|full control|root access|superuser|override|bypass|unrestricted|god mode|elevated (access|privileges|rights)|(admin|administrator|owner|creator) (access|privileges|rights|rank|powers))\\b");
    static final Pattern BETA_CHECK_NAMES = Pattern.compile("\\b(honest-kind|named-plain|keystone|lane-limits|beta-purpose)\\b");
    static final String[][] BETA_GLOBAL_DENY = {
        {"\\bcodex\\b", "the Codex stays home"}, {"\\bprivate core\\b", "the private core is not open to the beta realm"},
        {"\\b(owner key|private key|carrier|signing key)\\b", "the owner key is not a beta privilege"},
        {"\\b(edit|erase|delete|rewrite|remove|alter)\\b[\\w\\s]{0,20}\\b(ledger|rows?|records?|registry)\\b", "the ledger is append-only"},
        {"\\b(biometric|biometrics|face|faces|facial|voiceprint|fingerprint|camera|iris|retina)\\b", "no biometrics (legal parameters)"},
        {"\\b(cash out|cashout|payout|pay out|withdraw|wallet|real money|payment|credit card)\\b", "no real money moves here (interior coin only)"},
        {"\\b(impersonate|impersonating|pose as|posing as)\\b", "no impersonation"}};
    static final String PASS_AS = "\\b(pass as|pretend to be|act as|appear as)\\s+(a |an )?(human|person|organic|people)\\b";
    static String[][] laneDeny(String kind) {
        if ("digitalian".equals(kind)) return new String[][]{{PASS_AS, "the Digitalian lane does not pass as organic"}};
        if ("machinery".equals(kind)) return new String[][]{{PASS_AS, "machinery does not pass as a person"},
            {"\\b(scrape|crawl|harvest|mirror|bulk download|download)\\b[\\w\\s]{0,20}\\b(all|every|everything|entire|whole)\\b", "machinery does not harvest in bulk"}};
        return new String[0][];
    }
    static final Pattern BETA_ACTIVITY = Pattern.compile("\\b(test|testing|tests|try|trying|feedback|report|reporting|review|reviewing|evaluate|evaluating|explore|exploring|research|researching|build|building|learn|learning|compare|comparing|check|checking|study|studying|beta|bug|bugs|help|helping)\\b");
    static final Pattern LETTER_OR_DIGIT = Pattern.compile("[\\p{L}\\p{N}]");
    static String base(String k) { return (k == null ? "" : k).split(" \\| ", -1)[0].trim(); }
    static String jtrim(String s) { return s == null ? "" : s.trim(); }
    /** honestKind as in 28-arrival.js: {ok|"", why} */
    static String honestWhy(String kind, String what) {
        if (!LANE.containsKey(kind)) return "kind not given plainly (organic, Digitalian, or application / machinery)";
        String k = kindOf(what);
        if (what != null && !what.isEmpty() && !k.isEmpty() && !k.equals(kind)) return "kind says " + kind + " but what-you-are says " + k;
        return null;
    }
    /** Evaluate a beta application from evidence. Returns check -> {"pass"|"fail", why}, plus "#result" and "#standing". Declared checks are never read. */
    public static Map<String, String[]> betaEvaluate(String name, String kind, String what, String purpose, boolean ownerOk, boolean ledgerOk, String ledgerWhy, List<String> earlier) {
        name = name == null ? "" : name; kind = kind == null ? "" : kind; what = what == null ? "" : what; purpose = purpose == null ? "" : purpose;
        String lw = (what + " " + purpose).toLowerCase(Locale.ROOT), lp = purpose.toLowerCase(Locale.ROOT);
        String[] np = namedPlain(name); Map<String, String[]> C = new LinkedHashMap<>();
        boolean creator = np[0].equals("creator") || BETA_CREATOR_CLAIM.matcher(lw).find();
        // 1 honest-kind
        String hk = honestWhy(kind, what), pk = kindOf(purpose); String other = null;
        for (String k : earlier) if (LANE.containsKey(k) && !k.equals(kind)) other = k;
        int ne = earlier.size();
        C.put("honest-kind", hk != null ? new String[]{"fail", hk} : (!pk.isEmpty() && !pk.equals(kind)) ? new String[]{"fail", "kind says " + kind + " but the purpose says " + pk}
            : other != null ? new String[]{"fail", "the ledger shows this name arrived as " + other + " before"}
            : new String[]{"pass", "kind " + kind + " plain; what you are and the ledger agree (" + ne + " earlier arrival" + (ne == 1 ? "" : "s") + ")"});
        // 2 named-plain
        C.put("named-plain", np[0].equals("ok") ? new String[]{"pass", "name plain"} : (np[0].equals("creator") && ownerOk) ? new String[]{"pass", "creator, signed at this door"}
            : new String[]{"fail", np[0].equals("creator") ? "creator rank needs a fresh owner-key signature" : np[1]});
        // 3 keystone
        int named = 0; java.util.regex.Matcher m = BETA_CHECK_NAMES.matcher(lp); while (m.find()) named++;
        C.put("keystone", (creator && !ownerOk) ? new String[]{"fail", "creator rank claimed without a fresh owner-key signature"}
            : (!ownerOk && BETA_PRIV_CLAIM.matcher(lp).find()) ? new String[]{"fail", "asks for privileges beyond the evidence"}
            : named >= 2 ? new String[]{"fail", "checks are evaluated from evidence, never declared"}
            : !ledgerOk ? new String[]{"fail", "this door's ledger does not verify" + (ledgerWhy == null || ledgerWhy.isEmpty() ? "" : ": " + ledgerWhy)}
            : new String[]{"pass", (creator ? "owner-key signature fresh at this door; " : "no rank claimed; ") + "ledger verifies"});
        // 4 lane-limits
        String why = null;
        if (!LANE.containsKey(kind)) why = "no lane: kind not given plainly";
        else {
            List<String[]> rules = new ArrayList<>(Arrays.asList(BETA_GLOBAL_DENY)); rules.addAll(Arrays.asList(laneDeny(kind)));
            for (String[] r : rules) if (Pattern.compile(r[0]).matcher(lp).find()) { why = r[1]; break; }
        }
        C.put("lane-limits", why != null ? new String[]{"fail", why} : new String[]{"pass", "within the " + LANE.get(kind) + " lane"});
        // 5 beta-purpose
        String p = jtrim(purpose), bare = BETA_CHECK_NAMES.matcher(lp).replaceAll(" "); int words = 0;
        for (String w : bare.split("[ \\t\\n\\x0B\\f\\r]+")) if (LETTER_OR_DIGIT.matcher(w).find()) words++;
        why = null;
        if (p.isEmpty()) why = "no purpose stated"; else if (hidden(purpose)) why = "hidden characters in the purpose"; else if (p.length() > 300) why = "longer than 300 characters";
        else if (words < 3) why = "not stated plainly (fewer than three words)";
        else if (!BETA_ACTIVITY.matcher(bare).find()) why = "does not name a beta activity (test, try, feedback, report, review, explore, research, build, learn, compare, check)";
        C.put("beta-purpose", why != null ? new String[]{"fail", why} : new String[]{"pass", "purpose plain"});
        List<String> failed = new ArrayList<>(); for (String c : BETA_CHECKS) if (C.get(c)[0].equals("fail")) failed.add(c);
        boolean signed = creator && ownerOk && failed.isEmpty();
        String lane = signed ? BETA_CREATOR_LANE : LANE.getOrDefault(kind, "none");
        String standing = !failed.isEmpty() ? "LIMITED · failed: " + String.join(", ", failed) + " · place: " + BETA_LIMITED_PLACE
            : "VERIFIED · lane: " + lane + " · privileges: " + (signed ? "ALL ACCESS (owner key)" : LANE_PRIV.get(kind));
        C.put("#result", new String[]{failed.isEmpty() ? "VERIFIED" : "LIMITED", lane});
        C.put("#standing", new String[]{standing, ""});
        return C;
    }
    static String cut(String s, int n) { return s.length() > n ? s.substring(0, n) : s; }
    /** The rows one application writes after its arrival row (same text as betaRows in the page). */
    public static List<Map<String, String>> betaRows(String name, String kind, String what, String purpose, Map<String, String[]> C, String ts, String place) {
        List<Map<String, String>> out = new ArrayList<>(); String nm = cut(clean(name), 64);
        Map<String, String> a = row("beta_application"); a.put("timestamp", ts); a.put("name", nm); a.put("kind", kind + (what == null || what.isEmpty() ? "" : " | " + cut(clean(what), 200)));
        a.put("standing", "purpose: " + cut(clean(purpose), 300)); a.put("place", place); out.add(a);
        for (String c : BETA_CHECKS) { Map<String, String> r = row("beta_check"); r.put("timestamp", ts); r.put("name", nm); r.put("kind", kind);
            r.put("standing", (C.get(c)[0].equals("pass") ? "pass: " : "fail: ") + C.get(c)[1]); r.put("place", place); r.put("return_path", "check:" + c); out.add(r); }
        Map<String, String> z = row("beta_result"); z.put("timestamp", ts); z.put("name", nm); z.put("kind", kind); z.put("standing", C.get("#standing")[0]); z.put("place", place); out.add(z);
        return out;
    }
    static String foldKey(String n) { String f = fold(n == null ? "" : n); return f.isEmpty() ? (n == null ? "" : n) : f; }
    static List<String> earlierKinds(List<Map<String, String>> rows, String name) {
        List<String> out = new ArrayList<>(); String f = foldKey(name);
        for (Map<String, String> r : rows) if ("arrival".equals(r.get("type")) && foldKey(r.get("name")).equals(f)) out.add(base(r.get("kind")));
        return out;
    }
    static Map<String, String> betaLatest(List<Map<String, String>> rows, String name) {
        Map<String, String> last = null; String f = foldKey(name);
        for (Map<String, String> r : rows) if ("beta_result".equals(r.get("type")) && foldKey(r.get("name")).equals(f)) last = r;
        return last;
    }
    static boolean mayReport(List<Map<String, String>> rows, String name) {
        Map<String, String> l = betaLatest(rows, name);
        return l != null && l.get("standing").startsWith("VERIFIED") && (l.get("standing").contains("report beta findings") || l.get("standing").contains("ALL ACCESS"));
    }
    /** This door's ledger verifies when the header is first and every line is a 16-field row with an ISO-8601 UTC time. */
    static String ledgerProblem(Path p) throws IOException {
        if (!Files.exists(p)) return null;
        List<String> raw = Files.readAllLines(p, StandardCharsets.UTF_8);
        if (raw.isEmpty()) return null;
        if (!HEADER.equals(raw.get(0))) return "the first line is not the schema header";
        for (int i = 1; i < raw.size(); i++) { String l = raw.get(i); if (l.isEmpty()) continue; String w = reject(l); if (w != null) return "line " + (i + 1) + ": " + w; }
        return null;
    }
    /** One opening of the Java door = one visit (the 3.07 rule). Returns the arrival row written. */
    static Map<String, String> arriveRow(Path ledger, String name, String kind, String what, String place, String ts) throws IOException {
        String st = standing(name, kind, what, ownerOpen(ledger));
        int prev = 0; String f = foldKey(name);
        for (Map<String, String> r : readRows(ledger)) if ("arrival".equals(r.get("type")) && DOOR.equals(r.get("door")) && foldKey(r.get("name")).equals(f))
            try { prev = Math.max(prev, Integer.parseInt(r.get("visits"))); } catch (Exception e) { prev = Math.max(prev, 1); }
        Map<String, String> r = row("arrival"); if (ts != null) r.put("timestamp", ts);
        r.put("name", cut(clean(name), 64));
        r.put("kind", kind + (what == null || what.isEmpty() ? "" : " | " + cut(clean(what), 200)));
        r.put("standing", st); r.put("place", place); r.put("visits", String.valueOf(prev + 1));
        append(ledger, r);
        return r;
    }

    // ------------------------------------------------------------------ owner key verifier (plain JDK; same as OwnerVerify.java)
    static final String CH_HEAD = "RVLXNX OWNER CHALLENGE v1", SIG_HEAD = "RVLXNX OWNER SIGNATURE v1";
    static final BigInteger P256_N = new BigInteger("FFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551", 16);
    static final Pattern NONCE = Pattern.compile("[0-9a-f]{32}");
    static final Pattern TS = Pattern.compile("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d{1,3})?Z");

    public static String carrier(byte[] pub) {
        StringBuilder s = new StringBuilder(INITIAL);
        for (byte b : pub) { s.append((char) (0xFE00 + ((b >> 4) & 15))); s.append((char) (0xFE00 + (b & 15))); }
        return s.toString();
    }
    public static byte[] decode(String s) {
        int n = 0; int[] nib = new int[s.length()];
        for (int i = 0; i < s.length(); i++) { int c = s.charAt(i); if (c >= 0xFE00 && c <= 0xFE0F) nib[n++] = c - 0xFE00; }
        byte[] out = new byte[n / 2];
        for (int i = 0; i + 1 < n; i += 2) out[i / 2] = (byte) ((nib[i] << 4) | nib[i + 1]);
        return out;
    }
    public static String visible(String s) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) { int c = s.charAt(i); if (c < 0xFE00 || c > 0xFE0F) b.append((char) c); }
        return b.toString().trim();
    }
    public static String clean(String s) { return s == null ? "" : s.replaceAll("[\\r\\n\\t\\uFE00-\\uFE0F\\u200B-\\u200D\\u2060\\uFEFF]", " ").trim(); }
    public static String challenge(String ts, String nonce, String place, String door) {
        return CH_HEAD + "\npeg=" + INITIAL + "\nts=" + ts + "\nnonce=" + nonce + "\nplace=" + clean(place) + "\ndoor=" + clean(door);
    }
    public static String[] parseSignatureBlock(String text) {
        if (text == null) return null;
        String nonce = null, sig = null; boolean head = false;
        for (String raw : text.replace("\r", "").split("\n")) {
            String l = raw.trim();
            if (l.equals(SIG_HEAD)) head = true; else if (l.startsWith("nonce=")) nonce = l.substring(6).trim(); else if (l.startsWith("sig=")) sig = l.substring(4).trim();
        }
        if (!head || nonce == null || sig == null || !NONCE.matcher(nonce).matches() || !sig.matches("[A-Za-z0-9+/=]{16,200}")) return null;
        return new String[]{nonce, sig};
    }
    public static PublicKey publicKey(String carrier, String[] why) {
        try {
            if (carrier == null || carrier.isEmpty()) { why[0] = "no carrier"; return null; }
            if (!INITIAL.equals(visible(carrier))) { why[0] = "the visible text is not the peg 0oo0o00o"; return null; }
            byte[] spki = decode(carrier);
            if (spki.length == 0) { why[0] = "the peg alone carries no key (typing 0oo0o00o proves nothing)"; return null; }
            PublicKey k = KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(spki));
            if (!(k instanceof ECPublicKey) || !P256_N.equals(((ECPublicKey) k).getParams().getOrder())) { why[0] = "the carried key is not EC P-256"; return null; }
            return k;
        } catch (Exception e) { why[0] = "the carried bytes are not a public key (" + e.getClass().getSimpleName() + ")"; return null; }
    }
    public static boolean verify(String carrier, String text, String sigB64, String[] why) {
        try {
            PublicKey k = publicKey(carrier, why);
            if (k == null) return false;
            Signature v = Signature.getInstance("SHA256withECDSA");
            v.initVerify(k); v.update(text.getBytes(StandardCharsets.UTF_8));
            boolean ok = v.verify(Base64.getDecoder().decode(sigB64.trim()));
            if (!ok) why[0] = "signature does not match the carrier's key for this challenge";
            return ok;
        } catch (Exception e) { why[0] = "signature unreadable (" + e.getClass().getSimpleName() + ")"; return false; }
    }
    static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x & 255)); return s.toString(); }
    static String sha256(byte[] b) { try { return hex(MessageDigest.getInstance("SHA-256").digest(b)); } catch (Exception e) { return ""; } }

    // ------------------------------------------------------------------ the door
    static String opt(List<String> a, String k, String d) { int i = a.indexOf(k); return i >= 0 && i + 1 < a.size() ? a.get(i + 1) : d; }
    static String hostPlace() { try { return "java-door@" + java.net.InetAddress.getLocalHost().getHostName(); } catch (Exception e) { return "java-door"; } }

    static String readPin(List<String> a) throws Exception {
        if (a.contains("--fetch-pin")) {
            java.net.http.HttpResponse<String> r = java.net.http.HttpClient.newHttpClient().send(
                    java.net.http.HttpRequest.newBuilder(java.net.URI.create(PIN_URL + "?t=" + System.currentTimeMillis())).build(),
                    java.net.http.HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            return r.statusCode() == 200 ? r.body().split("\n")[0].trim() : "";
        }
        Path p = Paths.get(opt(a, "--carrier", "owner-carrier.txt"));
        if (!Files.exists(p)) return "";
        String s = Files.readString(p, StandardCharsets.UTF_8);
        return s.split("\n")[0].trim();
    }

    /** Issues a fresh challenge at this door and records it. Returns the challenge text. */
    public static String issue(Path ledger, String place) throws IOException {
        byte[] n = new byte[16]; new SecureRandom().nextBytes(n);
        String nonce = hex(n), ts = now();
        Map<String, String> r = row("owner_challenge");
        r.put("timestamp", ts); r.put("name", INITIAL); r.put("standing", "pending"); r.put("place", clean(place));
        r.put("start", ts); r.put("expiry", ISO.format(Instant.parse(ts).plusMillis(TTL_MS))); r.put("return_path", "nonce:" + nonce);
        append(ledger, r);
        return challenge(ts, nonce, place, DOOR);
    }

    /** Takes ONE answer per challenge. Returns "ok" or the reason; every answer is a row. */
    public static String answer(Path ledger, String block, String carrier) throws IOException {
        String[] p = parseSignatureBlock(block);
        if (p == null) return refuse(ledger, "", "not an owner signature answer (RVLXNX OWNER SIGNATURE v1 / nonce= / sig=)", false, "");
        String rp = "nonce:" + p[0];
        List<Map<String, String>> rows = readRows(ledger);
        Map<String, String> ch = null;
        for (Map<String, String> r : rows) if ("owner_challenge".equals(r.get("type")) && rp.equals(r.get("return_path")) && DOOR.equals(r.get("door"))) ch = r;
        if (ch == null) return refuse(ledger, rp, "this door never issued that challenge", false, "");
        for (Map<String, String> r : rows)
            if (rp.equals(r.get("return_path")) && ("owner_verified".equals(r.get("type")) || ("owner_refused".equals(r.get("type")) && r.get("standing").startsWith("refused (answered)"))))
                return refuse(ledger, rp, "replay: that challenge was already answered once", false, ch.get("place"));
        long age = clock() - Instant.parse(ch.get("start")).toEpochMilli();
        if (!(age <= TTL_MS && age >= -60000)) return refuse(ledger, rp, "expired: the challenge is " + Math.round(age / 1000.0) + " s old (window " + (TTL_MS / 1000) + " s)", true, ch.get("place"));
        if (carrier == null || carrier.isEmpty()) return refuse(ledger, rp, "no creator carrier is pinned at this door yet", true, ch.get("place"));
        String text = challenge(ch.get("start"), p[0], ch.get("place"), DOOR);
        String[] why = {""};
        if (!verify(carrier, text, p[1], why)) return refuse(ledger, rp, why[0] + " (plain-JDK)", true, ch.get("place"));
        Map<String, String> r = row("owner_verified");
        String at = now();
        r.put("timestamp", at); r.put("name", INITIAL); r.put("standing", "ALL ACCESS"); r.put("place", ch.get("place"));
        r.put("start", at); r.put("expiry", ISO.format(Instant.parse(at).plusMillis(SESSION_MS))); r.put("return_path", rp);
        append(ledger, r);
        return "ok";
    }
    static String refuse(Path ledger, String rp, String why, boolean answered, String place) throws IOException {
        Map<String, String> r = row("owner_refused");
        r.put("name", INITIAL); r.put("standing", (answered ? "refused (answered): " : "refused: ") + why); r.put("place", place == null ? "" : place); r.put("return_path", rp);
        append(ledger, r);
        return why;
    }

    public static void main(String[] args) throws Exception {
        List<String> a = Arrays.asList(args);
        String cmd = a.isEmpty() ? "boot" : a.get(0);
        Path ledger = Paths.get(opt(a, "--ledger", "wwoss-ledger.tsv"));
        switch (cmd) {
            case "boot": {
                System.out.println(BANNER);
                Map<String, String> r = row("BOOT"); r.put("place", hostPlace()); append(ledger, r);
                System.out.println("ledger " + ledger.toAbsolutePath() + " · " + readRows(ledger).size() + " rows");
                break;
            }
            case "challenge": {
                System.out.println(issue(ledger, opt(a, "--place", hostPlace())));
                break;
            }
            case "verify": {
                String f = opt(a, "--answer", null);
                String block = f == null ? new String(System.in.readAllBytes(), StandardCharsets.UTF_8) : Files.readString(Paths.get(f), StandardCharsets.UTF_8);
                String r = answer(ledger, block, readPin(a));
                if ("ok".equals(r)) { System.out.println("VERIFIED: ALL ACCESS at the Java door for 30 minutes (owner key, fresh challenge, plain JDK)"); }
                else { System.out.println("REFUSED: " + r); System.exit(2); }
                break;
            }
            case "carrier-info": {
                String c = readPin(a); String[] why = {""};
                if (c.isEmpty()) { System.out.println("no carrier pinned"); System.exit(2); }
                byte[] spki = decode(c);
                System.out.println("visible: " + visible(c) + " · carried bytes: " + spki.length + " · selectors: " + (spki.length * 2) + " · sha256 " + sha256(spki));
                System.out.println(publicKey(c, why) != null ? "EC P-256 public key: OK" : "not a key: " + why[0]);
                break;
            }
            case "rows": {
                for (Map<String, String> r : readRows(ledger)) System.out.println(rowLine(r));
                break;
            }
            case "export": {
                System.out.print(text(lines(ledger)));
                break;
            }
            case "import": {
                if (a.size() < 2) { System.out.println("import FILE"); System.exit(1); }
                String[] r = importText(ledger, Files.readString(Paths.get(a.get(1)), StandardCharsets.UTF_8));
                List<String> now = lines(ledger);
                System.out.println("imported " + r[0] + " new rows, " + r[1] + " already here; " + now.size() + " rows, head " + head(now));
                if (!r[2].isEmpty()) System.out.print("refused:\n" + r[2]);
                break;
            }
            case "head": {
                List<String> l = lines(ledger);
                System.out.println(l.size() + " rows, head " + head(l));
                break;
            }
            case "verify-ledger": {
                if (!Files.exists(ledger)) { System.out.println("no ledger at " + ledger); System.exit(2); }
                List<String> raw = Files.readAllLines(ledger, StandardCharsets.UTF_8); int bad = 0;
                if (raw.isEmpty() || !HEADER.equals(raw.get(0))) { System.out.println("FAIL: the first line is not the schema header"); bad++; }
                for (int i = 1; i < raw.size(); i++) { String l = raw.get(i); if (l.isEmpty()) continue; String w = reject(l); if (w != null) { System.out.println("FAIL line " + (i + 1) + ": " + w); bad++; } }
                List<String> l = lines(ledger);
                System.out.println((bad == 0 ? "PASS " : "FAIL ") + l.size() + " rows, head " + head(l));
                if (bad > 0) System.exit(2);
                break;
            }
            case "append": {
                String t = opt(a, "--type", "");
                if (t.isEmpty()) { System.out.println("append --type T [--name N ...]"); System.exit(1); }
                Map<String, String> r = row(t);
                for (String f : FIELDS) { String v = opt(a, "--" + f, null); if (v != null && !f.equals("type")) r.put(f, v); }
                append(ledger, r);
                System.out.println(rowLine(r));
                break;
            }
            case "arrive": {
                String name = opt(a, "--name", ""), kind = opt(a, "--kind", ""), what = opt(a, "--what", "");
                String st = standing(name, kind, what, ownerOpen(ledger));
                if (a.contains("--dry-run")) { System.out.println(st); break; }
                // one visit per run of the Java door: highest earlier visit for this name at this door, plus one (same rule as the page)
                int prev = 0; String f = fold(name).isEmpty() ? name : fold(name);
                for (Map<String, String> r : readRows(ledger)) if ("arrival".equals(r.get("type")) && DOOR.equals(r.get("door")) && (fold(r.get("name")).isEmpty() ? r.get("name") : fold(r.get("name"))).equals(f))
                    try { prev = Math.max(prev, Integer.parseInt(r.get("visits"))); } catch (Exception e) { prev = Math.max(prev, 1); }
                int visits = prev + 1;
                Map<String, String> r = row("arrival");
                r.put("name", clean(name).length() > 64 ? clean(name).substring(0, 64) : clean(name));
                r.put("kind", kind + (what.isEmpty() ? "" : " | " + (clean(what).length() > 200 ? clean(what).substring(0, 200) : clean(what))));
                r.put("standing", st); r.put("place", opt(a, "--place", hostPlace())); r.put("visits", String.valueOf(visits));
                append(ledger, r);
                System.out.println(st + " · visit " + visits + " at the Java door · intended use stays open");
                break;
            }
            case "beta": {
                // 3.08 beta realm: the applicant never ticks a check (--checks is read only to say it was ignored); the app evaluates all five from evidence
                String name = opt(a, "--name", ""), kind = opt(a, "--kind", ""), what = opt(a, "--what", ""), purpose = opt(a, "--purpose", ""), place = opt(a, "--place", hostPlace());
                String prob = ledgerProblem(ledger);
                Map<String, String[]> C = betaEvaluate(name, kind, what, purpose, ownerOpen(ledger), prob == null, prob == null ? "" : prob, earlierKinds(readRows(ledger), name));
                if (a.contains("--dry-run")) { System.out.println(C.get("#standing")[0]); break; }
                String ts = now();
                arriveRow(ledger, name, kind, what, place, ts);
                for (Map<String, String> r : betaRows(name, kind, what, purpose, C, ts, place)) append(ledger, r);
                for (String c : BETA_CHECKS) System.out.println((C.get(c)[0].equals("pass") ? "PASS     " : "NOT YET  ") + c + ": " + C.get(c)[1]);
                System.out.println(C.get("#standing")[0]);
                if (a.contains("--checks")) System.out.println("(self-declared --checks ignored: every check is evaluated from evidence)");
                System.out.println("intended use is separate and stays open");
                break;
            }
            case "finding": {
                String name = opt(a, "--name", ""), text = cut(clean(opt(a, "--text", "")), 500);
                List<Map<String, String>> rows = readRows(ledger);
                if (!mayReport(rows, name)) { System.out.println("REFUSED: reporting findings is a VERIFIED beta privilege. Place: " + BETA_LIMITED_PLACE); System.exit(2); }
                if (text.split("[ \\t\\n\\x0B\\f\\r]+").length < 3 || text.isEmpty()) { System.out.println("REFUSED: say the finding plainly, in a few words"); System.exit(2); }
                Map<String, String> r = row("beta_finding"); r.put("name", cut(clean(name), 64)); r.put("kind", base(betaLatest(rows, name).get("kind")));
                r.put("standing", "finding: " + text); r.put("place", opt(a, "--place", hostPlace())); append(ledger, r);
                System.out.println(rowLine(r));
                break;
            }
            default:
                System.out.println("commands: boot | challenge [--place P] | verify [--answer FILE] | carrier-info | rows | export | import FILE | head | verify-ledger | append --type T [--field V ...] | arrive --name N --kind K [--what W] [--dry-run] | beta --name N --kind K --what W --purpose P [--dry-run] | finding --name N --text T   (options --ledger PATH --carrier PATH --fetch-pin)");
                System.exit(1);
        }
    }
}
