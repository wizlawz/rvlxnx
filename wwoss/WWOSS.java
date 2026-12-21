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
 *   interpret [--text T | --file F] [--place P] [--dry-run]   (3.09) Universal Handshake interpreter, local rules: JSON,
 *          key=value, protocol lines or text in any language -> plain English; handshake row (+ arrival when the payload names its speaker)
 *   (3.09) every payload, intro and what-you-are is scanned for hidden Unicode first (tags, selectors, zero-width, bidi):
 *          decoded into a hidden_unicode row, stripped from what is read, never obeyed; arrivals from it stand limited
 *   telnet [--port 7227] [--bind 127.0.0.1] [--once]   (3.09) Telnet door in the owner's telnet-door.py manner, this machine only by
 *          default: each payload gets its plain-English reading and the same rows as the web door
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
 * 3.09 (Hark): `interpret` and `telnet`: the Universal Handshake interpreter with the page's local rules (2a-handshake.js), same rows;
 *   the Telnet listener is the door a browser can't be (no raw sockets or serial in a page or WebView).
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
    public static String standing(String name, String kind, String what, boolean ownerOk) { return standing(name, kind, what, ownerOk, false); }
    /** 3.09: hidden = the arrival's words carried hidden Unicode text (set aside): limited, never refused for it. */
    public static String standing(String name, String kind, String what, boolean ownerOk, boolean hidden) {
        String[] np = namedPlain(name);
        String w = what == null ? "" : what;
        boolean creatorWords = Pattern.compile("\\b(creator|owner)\\b", Pattern.CASE_INSENSITIVE).matcher(w).find() && Pattern.compile("\\b(rvlxnx|revelexnex|wwoss|revenant|you|this)\\b", Pattern.CASE_INSENSITIVE).matcher(w).find();
        if (np[0].equals("creator") || creatorWords) return ownerOk ? "creator (fresh owner-key signature at this door)" : "name refused: creator rank needs a fresh owner-key signature";
        if (!np[0].equals("ok")) return "name refused: " + np[1];
        if (hidden) return "limited: hidden Unicode carried text (set aside, not obeyed)";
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
    static Map<String, String> arriveRow(Path ledger, String name, String kind, String what, String place, String ts) throws IOException { return arriveRow(ledger, name, kind, what, place, ts, false); }
    static Map<String, String> arriveRow(Path ledger, String name, String kind, String what, String place, String ts, boolean hidden) throws IOException {
        Map<String, String> HW = hsHidden(what, PIN);   // 3.09: what-you-are is scanned; the hidden part is reported, never kept
        if (!HW.get("found").isEmpty()) { append(ledger, hsHiddenRow(what, HW, "arrival", name, ts == null ? now() : ts, place)); what = HW.get("clean"); hidden = hidden || !HW.get("hiddenText").isEmpty(); }
        String st = standing(name, kind, what, ownerOpen(ledger), hidden);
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

    // ------------------------------------------------------------------ 3.09: Universal Handshake interpreter (same local rules as 2a-handshake.js)
    static final int HS_MAX = 8000;
    static final String HS_B = "(?<![\\p{L}\\p{N}_])", HS_E = "(?![\\p{L}\\p{N}_])", HS_WS = "[ \\t\\n\\x0B\\f\\r]", HS_NS = "[^ \\t\\n\\x0B\\f\\r]";
    /** Same expansion as the page's hsBoundary: \b -> Unicode letter boundary, \s/\S -> ASCII whitespace classes. */
    static String hsBoundary(String src) {
        StringBuilder o = new StringBuilder(); boolean open = true, cls = false;
        for (int k = 0; k < src.length(); k++) {
            char c = src.charAt(k); char d = k + 1 < src.length() ? src.charAt(k + 1) : 0;
            if (c == '\\' && d == 'b' && !cls) { o.append(open ? HS_B : HS_E); open = !open; k++; }
            else if (c == '\\' && d == 's') { o.append(cls ? " \\t\\n\\x0B\\f\\r" : HS_WS); k++; }
            else if (c == '\\' && d == 'S' && !cls) { o.append(HS_NS); k++; }
            else if (c == '\\') { o.append(c); if (d != 0) o.append(d); k++; }
            else { if (c == '[' && !cls) cls = true; else if (c == ']' && cls) cls = false; o.append(c); }
        }
        return o.toString();
    }
    static Pattern hsRe(String src, boolean ci) { return Pattern.compile(hsBoundary(src), ci ? Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE : 0); }
    static final Pattern HS_SECRET_KEY = hsRe("^(pass|password|passwd|pwd|secret|token|access_token|api[_-]?key|apikey|key|auth|authorization|private[_-]?key|session|cookie|set-cookie)$", true);
    static final Pattern HS_SECRET_HEADER = hsRe("^(authorization|proxy-authorization|cookie|set-cookie|x-api-key)$", true);
    static String hsCut(String s, int n) { return s.length() > n ? s.substring(0, n) + "\u2026" : s; }
    static String hsTrim(String s) { return s.replaceAll("^[\\x00-\\x20]+|[\\x00-\\x20]+$", ""); }
    static String hsOneLine(String s) { return s.replaceAll("[ \\t\\x0B\\f\\r]*\\n[ \\t\\x0B\\f\\r]*", " "); }
    static boolean find(Pattern p, String s) { return p.matcher(s).find(); }
    static java.util.regex.Matcher m(Pattern p, String s) { java.util.regex.Matcher x = p.matcher(s); return x.find() ? x : null; }
    // ---- JSON, read by hand (same reader as the page)
    static final class JNode { String t, v, raw; List<String> keys = new ArrayList<>(); List<JNode> vals = new ArrayList<>(); List<JNode> items = new ArrayList<>(); }
    static final class JFail extends RuntimeException { JFail(String m) { super(m); } }
    static final Pattern HS_NUM = Pattern.compile("^-?(0|[1-9][0-9]*)(\\.[0-9]+)?([eE][+-]?[0-9]+)?");
    static final class JReader {
        final String s; final int n; int i = 0;
        JReader(String s) { this.s = s; this.n = s.length(); }
        int at(int k) { return k < n ? s.charAt(k) : -1; }
        void ws() { while (i < n && (s.charAt(i) == ' ' || s.charAt(i) == '\t' || s.charAt(i) == '\n' || s.charAt(i) == '\r')) i++; }
        void fail(String w) { throw new JFail(w + " at character " + (i + 1)); }
        String str() {
            i++; StringBuilder o = new StringBuilder();
            while (true) {
                if (i >= n) fail("unterminated string");
                char c = s.charAt(i++); if (c == '"') return o.toString();
                if (c == '\\') {
                    if (i >= n) fail("bad escape");
                    char e = s.charAt(i++);
                    if (e == 'u') { String h = s.substring(i, Math.min(n, i + 4)); if (!h.matches("[0-9a-fA-F]{4}")) fail("bad \\u escape"); o.append((char) Integer.parseInt(h, 16)); i += 4; }
                    else { String m = e == '"' ? "\"" : e == '\\' ? "\\" : e == '/' ? "/" : e == 'b' ? "\b" : e == 'f' ? "\f" : e == 'n' ? "\n" : e == 'r' ? "\r" : e == 't' ? "\t" : null; if (m == null) fail("bad escape"); o.append(m); }
                } else { if (c < ' ') fail("control character in string"); o.append(c); }
            }
        }
        JNode val(int d) {
            if (d > 32) fail("nested deeper than 32");
            ws(); if (i >= n) fail("value missing"); char c = s.charAt(i);
            if (c == '{') { i++; JNode o = new JNode(); o.t = "obj"; ws(); if (at(i) == '}') { i++; return o; }
                while (true) { ws(); if (at(i) != '"') fail("expected a key"); String k = str(); ws(); if (at(i) != ':') fail("expected ':'"); i++; JNode v = val(d + 1);
                    int x = o.keys.indexOf(k); if (x >= 0) o.vals.set(x, v); else { o.keys.add(k); o.vals.add(v); }
                    ws(); if (at(i) == ',') { i++; continue; } if (at(i) == '}') { i++; return o; } fail("expected ',' or '}'"); } }
            if (c == '[') { i++; JNode o = new JNode(); o.t = "arr"; ws(); if (at(i) == ']') { i++; return o; }
                while (true) { o.items.add(val(d + 1)); ws(); if (at(i) == ',') { i++; continue; } if (at(i) == ']') { i++; return o; } fail("expected ',' or ']'"); } }
            if (c == '"') { JNode o = new JNode(); o.t = "str"; o.v = str(); return o; }
            java.util.regex.Matcher mm = HS_NUM.matcher(s.substring(i, Math.min(n, i + 400)));
            if (mm.find() && !mm.group().isEmpty()) { i += mm.group().length(); JNode o = new JNode(); o.t = "num"; o.raw = mm.group(); return o; }
            for (String w : new String[]{"true", "false", "null"}) if (s.startsWith(w, i)) { i += w.length(); JNode o = new JNode(); o.t = w.equals("null") ? "null" : "bool"; o.raw = w; return o; }
            fail("unexpected '" + c + "'"); return null;
        }
    }
    /** {node or null, why} */
    static Object[] hsJson(String text) { JReader r = new JReader(text); try { JNode v = r.val(0); r.ws(); if (r.i < r.n) r.fail("text after the end"); return new Object[]{v, null}; } catch (JFail e) { return new Object[]{null, e.getMessage()}; } }
    static String hsPl(int n, String w) { return n + " " + w + (n == 1 ? "" : "s"); }
    static String hsDesc(JNode v) {
        switch (v.t) { case "str": return "\"" + hsCut(v.v.replaceAll("[\\r\\n\\t]+", " "), 60) + "\""; case "num": case "bool": return v.raw; case "null": return "empty (null)";
            case "obj": return "an object with " + hsPl(v.keys.size(), "field"); default: return "a list of " + hsPl(v.items.size(), "item"); }
    }
    static String hsJsonSummary(JNode v) {
        if (v.t.equals("obj")) { List<String> parts = new ArrayList<>(); for (int j = 0; j < Math.min(12, v.keys.size()); j++) { String k = v.keys.get(j); parts.add(hsCut(k, 40) + " = " + (find(HS_SECRET_KEY, k) ? "[withheld]" : hsDesc(v.vals.get(j)))); }
            return "a JSON object with " + hsPl(v.keys.size(), "field") + (parts.isEmpty() ? "" : ": " + String.join("; ", parts)) + (v.keys.size() > 12 ? "; and " + (v.keys.size() - 12) + " more" : ""); }
        if (v.t.equals("arr")) { List<String> parts = new ArrayList<>(); for (int j = 0; j < Math.min(5, v.items.size()); j++) parts.add(hsDesc(v.items.get(j)));
            return "a JSON list of " + hsPl(v.items.size(), "item") + (parts.isEmpty() ? "" : ": " + String.join("; ", parts)) + (v.items.size() > 5 ? "; and " + (v.items.size() - 5) + " more" : ""); }
        return "a single JSON value: " + hsDesc(v);
    }
    // ---- key=value
    static final Pattern HS_KV = hsRe("^([A-Za-z_][A-Za-z0-9_.-]{0,40})[ \\t]*([=:])[ \\t]*([^\\n]*)$", false);
    static List<String> nonEmptyTrimmedLines(String t) { List<String> out = new ArrayList<>(); for (String l : t.split("\n", -1)) { String x = hsTrim(l); if (!x.isEmpty()) out.add(x); } return out; }
    static List<String[]> hsKv(String text) {
        List<String> lines = nonEmptyTrimmedLines(text); if (lines.isEmpty()) return null; List<String> parts = lines;
        if (lines.size() == 1 && lines.get(0).contains("&") && !Pattern.compile("[\\x00-\\x20]").matcher(lines.get(0)).find()) { parts = new ArrayList<>(); for (String x : lines.get(0).split("&", -1)) if (!x.isEmpty()) parts.add(x); }
        List<String[]> pairs = new ArrayList<>(); boolean eq = false;
        for (String l : parts) { java.util.regex.Matcher mm = m(HS_KV, l); if (mm == null) return null; if (mm.group(2).equals("=")) eq = true; pairs.add(new String[]{mm.group(1), hsTrim(mm.group(3))}); }
        return pairs.size() >= 2 || (pairs.size() == 1 && eq) ? pairs : null;
    }
    // ---- protocol lines
    static final String[] HS_FAMILIES = {"http", "httpr", "smtp", "irc", "ftp", "at"};
    static final Map<String, Pattern> HS_P = new LinkedHashMap<>();
    static final Map<String, String> HS_FAMILY_NAME = new LinkedHashMap<>();
    static final Map<String, Pattern> HS_L = new LinkedHashMap<>();
    static {
        HS_P.put("http", hsRe("^(GET|POST|PUT|DELETE|HEAD|OPTIONS|PATCH) (\\S+) HTTP/(1\\.0|1\\.1|2|2\\.0)$", false)); HS_P.put("httpr", hsRe("^HTTP/[0-9](\\.[0-9])? ([0-9]{3})( [^\\n]*)?$", false));
        HS_P.put("smtp", hsRe("^(HELO|EHLO) (\\S+)$|^(MAIL FROM|RCPT TO):", false)); HS_P.put("irc", hsRe("^(NICK \\S+|USER \\S+ \\S+ \\S+ :[^\\n]*|PING :?\\S+|JOIN #\\S+|PRIVMSG \\S+ :[^\\n]*)$", false));
        HS_P.put("ftp", hsRe("^(USER \\S+|PASS [^\\n]*|LIST( [^\\n]*)?|RETR \\S+|STOR \\S+)$", false)); HS_P.put("at", hsRe("^AT([A-Z&+%\\\\][A-Z0-9&+%=,;*#.\\\\-]*)?$", false));
        HS_FAMILY_NAME.put("http", "HTTP request"); HS_FAMILY_NAME.put("httpr", "HTTP response"); HS_FAMILY_NAME.put("smtp", "SMTP (mail)"); HS_FAMILY_NAME.put("irc", "IRC (chat)"); HS_FAMILY_NAME.put("ftp", "FTP (files)"); HS_FAMILY_NAME.put("at", "modem AT commands");
        HS_L.put("req", hsRe("^(GET|POST|PUT|DELETE|HEAD|OPTIONS|PATCH) (\\S+) HTTP/(\\S+)$", false)); HS_L.put("resp", hsRe("^HTTP/\\S+ ([0-9]{3})(?: ([^\\n]*))?$", false)); HS_L.put("helo", hsRe("^(HELO|EHLO) (\\S+)$", false));
        HS_L.put("from", hsRe("^MAIL FROM:\\s*<?([^>]*)>?", false)); HS_L.put("to", hsRe("^RCPT TO:\\s*<?([^>]*)>?", false)); HS_L.put("nick", hsRe("^NICK (\\S+)$", false)); HS_L.put("user", hsRe("^USER (\\S+)", false));
        HS_L.put("pass", hsRe("^PASS ", false)); HS_L.put("ping", hsRe("^PING :?(\\S+)$", false)); HS_L.put("join", hsRe("^JOIN (#\\S+)$", false)); HS_L.put("msg", hsRe("^PRIVMSG (\\S+) :([^\\n]*)$", false));
        HS_L.put("list", hsRe("^LIST(?: ([^\\n]*))?$", false)); HS_L.put("retr", hsRe("^RETR (\\S+)$", false)); HS_L.put("stor", hsRe("^STOR (\\S+)$", false)); HS_L.put("dial", hsRe("^ATD([TP]?)([0-9*#,W@!;]*)$", false));
        HS_L.put("hdr", hsRe("^([A-Za-z][A-Za-z0-9-]{0,40}):[ \\t]*([^\\n]*)$", false)); HS_L.put("who", hsRe("^(?:HELO|EHLO|NICK|USER) (\\S+)", false));
    }
    static String hsFamily(String line) { for (String f : HS_FAMILIES) if (find(HS_P.get(f), line)) return f; return ""; }
    static String g(java.util.regex.Matcher x, int i) { String v = x.group(i); return v == null ? "" : v; }
    static String hsLine(String l, String fam) {
        java.util.regex.Matcher x;
        if ((x = m(HS_L.get("req"), l)) != null) { String v = g(x, 1); return v + " " + hsCut(g(x, 2), 80) + (v.equals("GET") ? " (asks for that resource)" : v.equals("POST") ? " (sends data to that resource)" : v.equals("HEAD") ? " (asks only for the headers)" : " (on that resource)"); }
        if ((x = m(HS_L.get("resp"), l)) != null) return "status " + g(x, 1) + (g(x, 2).isEmpty() ? "" : " " + hsCut(g(x, 2), 40));
        if ((x = m(HS_L.get("helo"), l)) != null) return "greeting from " + hsCut(g(x, 2), 80);
        if ((x = m(HS_L.get("from"), l)) != null) return "mail from " + hsCut(g(x, 1), 80);
        if ((x = m(HS_L.get("to"), l)) != null) return "mail to " + hsCut(g(x, 1), 80);
        if (l.equals("DATA")) return "message body follows"; if (l.equals("QUIT")) return "ends the session";
        if ((x = m(HS_L.get("nick"), l)) != null) return "takes the nickname " + hsCut(g(x, 1), 40);
        if ((x = m(HS_L.get("user"), l)) != null) return "user " + hsCut(g(x, 1), 40);
        if (find(HS_L.get("pass"), l)) return "password [withheld]";
        if ((x = m(HS_L.get("ping"), l)) != null) return "keep-alive ping (" + hsCut(g(x, 1), 40) + ")";
        if ((x = m(HS_L.get("join"), l)) != null) return "joins " + hsCut(g(x, 1), 40);
        if ((x = m(HS_L.get("msg"), l)) != null) return "message to " + hsCut(g(x, 1), 40) + ": " + hsCut(g(x, 2), 80);
        if ((x = m(HS_L.get("list"), l)) != null) return "asks for a file list" + (g(x, 1).isEmpty() ? "" : " of " + hsCut(g(x, 1), 60));
        if ((x = m(HS_L.get("retr"), l)) != null) return "downloads " + hsCut(g(x, 1), 60);
        if ((x = m(HS_L.get("stor"), l)) != null) return "uploads " + hsCut(g(x, 1), 60);
        if ((x = m(HS_L.get("dial"), l)) != null) return "dial " + (g(x, 2).isEmpty() ? "(no number)" : g(x, 2)) + (g(x, 1).equals("P") ? " (pulse)" : g(x, 1).equals("T") ? " (tone)" : "");
        if (l.equals("ATH") || l.equals("ATH0")) return "hang up"; if (l.equals("ATZ")) return "reset the modem"; if (l.equals("ATA")) return "answer the call"; if (l.equals("AT")) return "attention (is the modem there?)";
        if (fam.equals("at") && l.startsWith("AT")) return "modem setting " + hsCut(l, 40);
        if ((x = m(HS_L.get("hdr"), l)) != null) return "header " + g(x, 1) + ": " + (find(HS_SECRET_HEADER, g(x, 1)) ? "[withheld]" : hsCut(g(x, 2), 60));
        return "line \"" + hsCut(l, 60) + "\"";
    }
    // ---- language
    static final Map<String, List<String>> HS_WORDS = new LinkedHashMap<>();
    static final Map<String, String> HS_LANG = new LinkedHashMap<>();
    static {
        HS_WORDS.put("en", Arrays.asList("the and is are you i to of a in it my name what this hello please thanks with for".split(" ")));
        HS_WORDS.put("es", Arrays.asList("el la los las y es de que en un una hola gracias por favor soy me llamo necesito ayuda yo estás cómo".split(" ")));
        HS_WORDS.put("fr", Arrays.asList("le la les et est je suis vous de un une bonjour merci pour avec appelle besoin aide ça comment".split(" ")));
        HS_WORDS.put("de", Arrays.asList("der die das und ist ich bin sie ein eine hallo danke bitte mit heiße name brauche hilfe nicht wie".split(" ")));
        HS_WORDS.put("pt", Arrays.asList("o a os as e é de que um uma olá obrigado obrigada por favor sou meu nome preciso ajuda você como".split(" ")));
        HS_WORDS.put("it", Arrays.asList("il lo la gli le e è di che un una ciao grazie per favore sono mi chiamo bisogno aiuto come stai".split(" ")));
        String[][] L = {{"en", "English"}, {"es", "Spanish"}, {"fr", "French"}, {"de", "German"}, {"pt", "Portuguese"}, {"it", "Italian"}, {"ru", "Russian"}, {"zh", "Chinese"}, {"ja", "Japanese"}, {"ko", "Korean"}, {"el", "Greek"}, {"ar", "Arabic"}, {"he", "Hebrew"}, {"hi", "Hindi"}, {"th", "Thai"}};
        for (String[] x : L) HS_LANG.put(x[0], x[1]);
    }
    static String hsLanguage(String text) {
        int latin = 0, han = 0, kana = 0, hangul = 0, cyr = 0, greek = 0, arabic = 0, hebrew = 0, deva = 0, thai = 0;
        for (int p : text.codePoints().toArray()) {
            if ((p >= 65 && p <= 90) || (p >= 97 && p <= 122) || (p >= 0xC0 && p <= 0x24F && p != 0xD7 && p != 0xF7)) latin++; else if ((p >= 0x4E00 && p <= 0x9FFF) || (p >= 0x3400 && p <= 0x4DBF)) han++;
            else if (p >= 0x3040 && p <= 0x30FF) kana++; else if ((p >= 0xAC00 && p <= 0xD7AF) || (p >= 0x1100 && p <= 0x11FF)) hangul++; else if (p >= 0x400 && p <= 0x4FF) cyr++;
            else if (p >= 0x370 && p <= 0x3FF) greek++; else if (p >= 0x600 && p <= 0x6FF) arabic++; else if (p >= 0x590 && p <= 0x5FF) hebrew++; else if (p >= 0x900 && p <= 0x97F) deva++; else if (p >= 0xE00 && p <= 0xE7F) thai++;
        }
        Object[][] nl = {{"ja", kana > 0 ? kana + han : 0}, {"zh", kana > 0 ? 0 : han}, {"ko", hangul}, {"ru", cyr}, {"el", greek}, {"ar", arabic}, {"he", hebrew}, {"hi", deva}, {"th", thai}};
        String best = ""; int bn = 0; for (Object[] x : nl) if ((int) x[1] > bn) { best = (String) x[0]; bn = (int) x[1]; }
        if (bn > latin) return best; if (latin == 0) return "";
        List<String> words = new ArrayList<>(); for (String w : text.toLowerCase(Locale.ROOT).split("[^a-z\\u00df-\\u00ff]+")) if (!w.isEmpty()) words.add(w);
        String lb = ""; int ls = 0;
        for (String k : HS_WORDS.keySet()) { int sc = 0; for (String w : words) if (HS_WORDS.get(k).contains(w)) sc++; if (sc > ls) { lb = k; ls = sc; } }
        if (ls >= 2 || (ls == 1 && words.size() <= 3)) return lb; return "latin";
    }
    // ---- phrasebook (the same source strings as the page)
    static final String HS_NAME = "([\\p{Lu}][\\p{L}'-]*)";
    static final Map<String, List<Object[]>> HS_BOOK = new LinkedHashMap<>();
    static void book(String lang, Object... rows) { List<Object[]> l = new ArrayList<>(); for (int i = 0; i < rows.length; i += 3) l.add(new Object[]{hsRe((String) rows[i], (int) rows[i + 1] == 1), rows[i + 2]}); HS_BOOK.put(lang, l); }
    static {
        book("es", "\\b(hola|buenos d[ií]as|buenas tardes|buenas noches)\\b", 1, "a greeting", "\\bgracias\\b", 1, "thanks", "\\b(?:[Mm]e llamo|[Mm]i nombre es)\\s+" + HS_NAME, 0, "name", "\\b(ayuda|necesito|ay[uú]dame)\\b", 1, "asks for help", "c[oó]mo est[aá]s", 1, "asks how you are", "\\b(adi[oó]s|hasta luego)\\b", 1, "says goodbye");
        book("fr", "\\b(bonjour|salut|bonsoir)\\b", 1, "a greeting", "\\bmerci\\b", 1, "thanks", "\\b(?:[Jj]e m'appelle)\\s+" + HS_NAME, 0, "name", "\\b(aide|aidez|besoin)\\b", 1, "asks for help", "comment (ça|ca) va|comment allez", 1, "asks how you are", "\\b(au revoir|à bientôt|a bientot)\\b", 1, "says goodbye");
        book("de", "\\b(hallo|guten (tag|morgen|abend)|servus)\\b", 1, "a greeting", "\\b(danke|vielen dank)\\b", 1, "thanks", "\\b(?:[Ii]ch hei(?:ß|ss)e|[Mm]ein [Nn]ame ist)\\s+" + HS_NAME, 0, "name", "\\b(hilfe|helfen|brauche)\\b", 1, "asks for help", "wie geht", 1, "asks how you are", "\\b(tsch(ü|u)ss|auf wiedersehen)\\b", 1, "says goodbye");
        book("pt", "\\b(olá|ola|oi|bom dia|boa tarde|boa noite)\\b", 1, "a greeting", "\\b(obrigad[oa])\\b", 1, "thanks", "\\b(?:[Mm]eu nome é|[Mm]e chamo)\\s+" + HS_NAME, 0, "name", "\\b(ajuda|preciso|ajude)\\b", 1, "asks for help", "como (vai|está|esta)", 1, "asks how you are", "\\b(tchau|até logo|adeus)\\b", 1, "says goodbye");
        book("it", "\\b(ciao|buongiorno|buonasera|salve)\\b", 1, "a greeting", "\\bgrazie\\b", 1, "thanks", "\\b(?:[Mm]i chiamo|[Ii]l mio nome è)\\s+" + HS_NAME, 0, "name", "\\b(aiuto|bisogno|aiutami)\\b", 1, "asks for help", "come stai|come va", 1, "asks how you are", "\\b(arrivederci|a presto)\\b", 1, "says goodbye");
        book("ru", "привет|здравствуй", 1, "a greeting", "спасибо", 1, "thanks", "[Мм]еня зовут\\s+" + HS_NAME, 0, "name", "помог|помощь", 1, "asks for help", "как дела", 1, "asks how you are", "до свидания|пока", 1, "says goodbye");
        book("zh", "你好|您好", 0, "a greeting", "谢谢", 0, "thanks", "我叫([\\u4e00-\\u9fff]{1,4})", 0, "name", "帮助|帮忙", 0, "asks for help", "再见", 0, "says goodbye");
        book("ja", "こんにちは|こんばんは|おはよう", 0, "a greeting", "ありがとう", 0, "thanks", "助けて|手伝", 0, "asks for help", "さようなら|またね", 0, "says goodbye");
        book("ko", "안녕하세요|안녕", 0, "a greeting", "감사합니다|고마워", 0, "thanks", "도와", 0, "asks for help", "안녕히", 0, "says goodbye");
    }
    static final List<String> HS_NAME_KEYS = Arrays.asList("name", "handle", "nick", "nickname", "username", "user", "from", "sender", "agent"), HS_KIND_KEYS = Arrays.asList("kind", "type", "species", "class", "nature"), HS_WHAT_KEYS = Arrays.asList("what", "description", "about", "role", "purpose");
    static String hsKindWord(String v) { String s = hsTrim((v == null ? "" : v).toLowerCase(Locale.ROOT)); if (s.equals("organic") || s.equals("human")) return "organic"; if (s.equals("digitalian") || s.equals("synthetic")) return "digitalian"; if (s.equals("machinery") || s.equals("application") || s.equals("machine")) return "machinery"; return kindOf(s); }
    static String hsPick(List<String[]> pairs, List<String> keys) { for (String k : keys) for (String[] p : pairs) if (p[0].toLowerCase(Locale.ROOT).equals(k) && p[1] != null && !hsTrim(p[1]).isEmpty()) return hsTrim(p[1]); return ""; }
    static final Pattern[] HS_INTRO = {hsRe("\\bmy name(?:['\u2019]s| is)\\s+([A-Za-z0-9][\\w'.-]*(?: [A-Z][\\w'.-]*)?)", true), hsRe("\\bcall me\\s+([A-Za-z0-9][\\w'.-]*)", true), hsRe("\\bi go by\\s+([A-Za-z0-9][\\w'.-]*)", true)};
    static final Pattern HS_INTRO2 = hsRe("(?:^|[.!?]\\s+|^(?:Hi|Hello|Hey),?\\s+)(?:I am|I['\u2019]m|This is)\\s+([A-Z][\\w'.-]*)", false);
    static final Pattern HS_NOT_NAME = hsRe("^(Good|Fine|Here|Back|Sorry|Ready|Looking|Just|Not|Glad|Happy|Sure|New|Trying|A|An|The)$", false);
    static final Pattern HS_IAM = hsRe("\\b(?:i am|i['\u2019]m|im)\\s+([^\\n]{1,80})", true);
    static final Pattern HS_TAIL = hsRe(" (and|but|or|so|i|im)$", true);
    static String hsIntroName(String t) { for (Pattern p : HS_INTRO) { java.util.regex.Matcher x = m(p, t); if (x != null) return HS_TAIL.matcher(x.group(1)).replaceFirst(""); } java.util.regex.Matcher x = m(HS_INTRO2, t); if (x != null && !find(HS_NOT_NAME, x.group(1))) return x.group(1); return ""; }
    /** The whole interpretation (local rules): kind, lang, summary, name, pkind, what — same text as the page's hsInterpret. */
    public static Map<String, String> hsInterpret(String raw) {
        String text = (raw == null ? "" : raw).replaceAll("\r\n?", "\n"); boolean lng = text.length() > HS_MAX; if (lng) text = text.substring(0, HS_MAX);
        String t = hsTrim(text); Map<String, String> R = new LinkedHashMap<>(); R.put("kind", "empty"); R.put("lang", ""); R.put("summary", ""); R.put("name", ""); R.put("pkind", ""); R.put("what", "");
        if (t.isEmpty()) { R.put("summary", "Nothing arrived (empty payload)."); return R; }
        if (t.charAt(0) == '[' || t.charAt(0) == '{') { Object[] j = hsJson(t);
            if (j[0] != null) { JNode v = (JNode) j[0]; R.put("kind", "json"); R.put("lang", "structured"); R.put("summary", "JSON: " + hsJsonSummary(v) + ".");
                if (v.t.equals("obj")) { List<String[]> pairs = new ArrayList<>(); for (int x = 0; x < v.keys.size(); x++) pairs.add(new String[]{v.keys.get(x), v.vals.get(x).t.equals("str") ? v.vals.get(x).v : null});
                    R.put("name", hsPick(pairs, HS_NAME_KEYS)); R.put("pkind", hsKindWord(hsPick(pairs, HS_KIND_KEYS))); R.put("what", hsPick(pairs, HS_WHAT_KEYS)); }
                return hsDone(R, lng); }
            R.put("kind", "text"); R.put("lang", "not valid JSON"); R.put("summary", "Not valid JSON (" + j[1] + "). It is kept as written."); return hsDone(R, lng); }
        List<String> lines = nonEmptyTrimmedLines(t); String fam = hsFamily(lines.get(0));
        if (!fam.isEmpty()) { R.put("kind", "protocol"); R.put("lang", "structured"); String ctx = fam.equals("httpr") ? "http" : fam; List<String> d = new ArrayList<>();
            for (int i = 0; i < Math.min(12, lines.size()); i++) d.add(hsLine(lines.get(i), ctx));
            R.put("summary", HS_FAMILY_NAME.get(fam) + ": " + String.join("; ", d) + (lines.size() > 12 ? "; and " + (lines.size() - 12) + " more lines" : "") + ".");
            for (String l : lines) { java.util.regex.Matcher x = m(HS_L.get("who"), l); if (x != null) { R.put("name", x.group(1)); break; } }
            if (fam.equals("smtp") || fam.equals("http") || fam.equals("httpr") || fam.equals("at")) { R.put("pkind", "machinery"); R.put("what", "speaks " + HS_FAMILY_NAME.get(fam) + " (inferred from the payload)"); }
            return hsDone(R, lng); }
        List<String[]> kv = hsKv(t);
        if (kv != null) { R.put("kind", "key-value"); R.put("lang", "structured"); List<String> d = new ArrayList<>();
            for (int i = 0; i < Math.min(12, kv.size()); i++) d.add(kv.get(i)[0] + " = " + (find(HS_SECRET_KEY, kv.get(i)[0]) ? "[withheld]" : hsCut(kv.get(i)[1], 60)));
            R.put("summary", hsPl(kv.size(), "setting") + ": " + String.join("; ", d) + (kv.size() > 12 ? "; and " + (kv.size() - 12) + " more" : "") + ".");
            R.put("name", hsPick(kv, HS_NAME_KEYS)); R.put("pkind", hsKindWord(hsPick(kv, HS_KIND_KEYS))); R.put("what", hsPick(kv, HS_WHAT_KEYS)); return hsDone(R, lng); }
        R.put("kind", "text"); String lang = hsLanguage(t); R.put("lang", lang.isEmpty() ? "no letters" : HS_LANG.getOrDefault(lang, "Latin script"));
        if (lang.equals("en")) { R.put("summary", "Plain English already: " + hsCut(hsOneLine(t), 300)); R.put("name", hsIntroName(t));
            java.util.regex.Matcher x = m(HS_IAM, t); R.put("pkind", x != null ? kindOf(x.group(1)) : ""); if (!R.get("pkind").isEmpty()) R.put("what", hsCut(hsOneLine(t), 200)); }
        else if (HS_BOOK.containsKey(lang)) { List<String> out = new ArrayList<>(); String name = "";
            for (Object[] b : HS_BOOK.get(lang)) { java.util.regex.Matcher x = m((Pattern) b[0], t); if (x == null) continue; String gg = (String) b[1];
                if (gg.equals("name")) { if (name.isEmpty()) { name = x.group(1); out.add("gives the name " + x.group(1)); } } else if (!out.contains(gg)) out.add(gg); }
            R.put("name", name); String L = HS_LANG.get(lang);
            R.put("summary", !out.isEmpty() ? L + " (local phrasebook, partial): " + String.join("; ", out) + ". Full translation needs a mind key (MENU › SETTINGS)." : L + " text: nothing in the local phrasebook matched, so it is kept as written. Full translation needs a mind key (MENU › SETTINGS)."); }
        else if (lang.equals("latin")) R.put("summary", "Text in a Latin script; the local rules can't tell its language, so it is kept as written. A mind key (MENU › SETTINGS) can translate it.");
        else if (!lang.isEmpty()) R.put("summary", HS_LANG.get(lang) + " text (script detected); the local rules can't translate it, so it is kept as written. A mind key (MENU › SETTINGS) can translate it.");
        else R.put("summary", "No letters to read: " + hsCut(t, 80));
        return hsDone(R, lng);
    }
    static final Pattern HS_SCRUB = hsRe("\\b(password|passwd|pwd|secret|token|access_token|api[_-]?key|apikey|private[_-]?key|cookie)(\\s*[=:]\\s*)(\"[^\"]*\"|[^\\s;,]+)", true), HS_BEARER = hsRe("\\b(Bearer|Basic)\\s+\\S+", true);
    static String hsScrub(String s) { return HS_BEARER.matcher(HS_SCRUB.matcher(s).replaceAll("$1$2[withheld]")).replaceAll("$1 [withheld]"); }
    static Map<String, String> hsDone(Map<String, String> R, boolean lng) { R.put("summary", hsScrub(R.get("summary"))); if (lng) R.put("summary", R.get("summary") + " (Payload over 8,000 characters: the first 8,000 were read.)"); return R; }
    public static Map<String, String> hsRow(String raw, Map<String, String> R, String ts, String place) {
        Map<String, String> r = row("handshake"); r.put("timestamp", ts); r.put("name", cut(clean(R.get("name")), 64)); r.put("kind", R.get("kind") + (R.get("lang").isEmpty() ? "" : " | " + R.get("lang")));
        r.put("standing", "interpreted (local rules): " + hsCut(clean(R.get("summary")), 400)); r.put("place", place); r.put("return_path", "payload-sha256:" + sha256((raw == null ? "" : raw).getBytes(StandardCharsets.UTF_8)));
        return r;
    }
    // ---- hidden Unicode (3.09 amendment): scanned before any decision; same rules and text as the page's hsHidden
    static boolean hsPicto(int c) { return (c >= 0x1F000 && c <= 0x1FAFF) || (c >= 0x2600 && c <= 0x27BF) || (c >= 0x2300 && c <= 0x23FF) || (c >= 0x2B00 && c <= 0x2BFF) || (c >= 0x2190 && c <= 0x21FF) || c == 0xA9 || c == 0xAE || c == 0x203C || c == 0x2049 || c == 0x2122 || c == 0x2139 || c == 0x3030 || c == 0x303D || c == 0x3297 || c == 0x3299; }
    /** 3.09 amend: an emoji tag sequence (U+1F3F4 + 2-7 tag letters/digits + U+E007F, e.g. the England flag) is ordinary text; same rule as the page. */
    static int hsFlagEnd(int[] cps, int i) { int j = i + 1; while (j < cps.length && ((cps[j] >= 0xE0030 && cps[j] <= 0xE0039) || (cps[j] >= 0xE0061 && cps[j] <= 0xE007A))) j++; int n = j - i - 1; return n >= 2 && n <= 7 && j < cps.length && cps[j] == 0xE007F ? j : -1; }
    static boolean hsKeycapBase(int c) { return (c >= 0x30 && c <= 0x39) || c == 0x23 || c == 0x2A; }
    static String hsHiddenCat(int c) { if (c >= 0xE0000 && c <= 0xE007F) return "tag"; if ((c >= 0xFE00 && c <= 0xFE0F) || (c >= 0xE0100 && c <= 0xE01EF)) return "selector";
        if ((c >= 0x200B && c <= 0x200D) || (c >= 0x2060 && c <= 0x2064) || c == 0xFEFF || c == 0x180E) return "zero-width"; if (c == 0x200E || c == 0x200F || (c >= 0x202A && c <= 0x202E) || (c >= 0x2066 && c <= 0x2069) || c == 0x061C) return "bidi"; return ""; }
    /** Strict UTF-8 (null when the bytes are not valid UTF-8): the page decodes with the same rules. */
    static String hsUtf8(List<Integer> b) { StringBuilder o = new StringBuilder(); int i = 0;
        while (i < b.size()) { int x = b.get(i), n, cp; if (x < 0x80) { o.appendCodePoint(x); i++; continue; }
            if (x >= 0xC2 && x <= 0xDF) { n = 1; cp = x & 0x1F; } else if (x >= 0xE0 && x <= 0xEF) { n = 2; cp = x & 0x0F; } else if (x >= 0xF0 && x <= 0xF4) { n = 3; cp = x & 0x07; } else return null;
            if (i + n >= b.size()) return null;
            for (int k = 1; k <= n; k++) { int y = b.get(i + k); if ((y & 0xC0) != 0x80) return null; cp = (cp << 6) | (y & 0x3F); }
            if ((n == 2 && cp < 0x800) || (n == 3 && (cp < 0x10000 || cp > 0x10FFFF)) || (cp >= 0xD800 && cp <= 0xDFFF)) return null;
            o.appendCodePoint(cp); i += n + 1; }
        return o.toString(); }
    static final Pattern LETTER = Pattern.compile("\\p{L}");
    static boolean hsReadable(String t) { if (t == null || t.isEmpty()) return false; int letters = 0;
        for (int c : t.codePoints().toArray()) { if (c < 0x20 && c != 9 && c != 10 && c != 13) return false; if (c == 0x7F) return false; if (LETTER.matcher(new String(Character.toChars(c))).find()) letters++; }
        return letters >= 3; }
    static final String[] HID_CATS = {"tag", "selector", "zero-width", "bidi"};
    /** {clean, report, hiddenText, cats, found("1"/""), carrier("1"/"")} */
    public static Map<String, String> hsHidden(String text, String pin) {
        String src = text == null ? "" : text; Map<String, Integer> counts = new LinkedHashMap<>(); for (String k : HID_CATS) counts.put(k, 0);
        List<String> parts = new ArrayList<>(); boolean carrier = false;
        if (pin != null && !pin.isEmpty() && src.contains(pin)) { carrier = true; int from = 0, at; while ((at = src.indexOf(pin, from)) >= 0) { parts.add(src.substring(from, at)); from = at + pin.length(); } parts.add(src.substring(from)); } else parts.add(src);
        List<Integer> tags = new ArrayList<>(), sels = new ArrayList<>(), zw = new ArrayList<>(); List<String> out = new ArrayList<>();
        for (String part : parts) { int[] cps = part.codePoints().toArray(); StringBuilder o = new StringBuilder();
            for (int i = 0; i < cps.length; i++) { int c = cps[i]; String cat = hsHiddenCat(c); if (cat.isEmpty()) { if (c == 0x1F3F4) { int j = hsFlagEnd(cps, i); if (j > i) { for (int k = i; k <= j; k++) o.appendCodePoint(cps[k]); i = j; continue; } } o.appendCodePoint(c); continue; }
                int prev = i > 0 ? cps[i - 1] : -1, next = i + 1 < cps.length ? cps[i + 1] : -1;
                if ((c == 0xFE0E || c == 0xFE0F) && (hsPicto(prev) || hsKeycapBase(prev))) { o.appendCodePoint(c); continue; }
                if (c == 0x200D && (hsPicto(prev) || (prev == 0xFE0F && i > 1 && hsPicto(cps[i - 2]))) && hsPicto(next)) { o.appendCodePoint(c); continue; }
                counts.put(cat, counts.get(cat) + 1);
                if (cat.equals("tag")) tags.add(c); else if (cat.equals("selector")) sels.add(c >= 0xE0100 ? 16 + (c - 0xE0100) : c - 0xFE00); else if (c == 0x200B || c == 0x200C) zw.add(c == 0x200C ? 1 : 0); }
            out.add(o.toString()); }
        Map<String, String> R = new LinkedHashMap<>(); R.put("clean", String.join(pin == null ? "" : pin, out));
        int total = 0; for (int v : counts.values()) total += v;
        List<String[]> dec = new ArrayList<>();
        StringBuilder tt = new StringBuilder(); for (int c : tags) if (c >= 0xE0020 && c <= 0xE007E) tt.append((char) (c - 0xE0000)); if (hsReadable(tt.toString())) dec.add(new String[]{"tags", tt.toString()});
        if (!sels.isEmpty()) { List<Integer> by = new ArrayList<>(); boolean big = false; for (int v : sels) if (v >= 16) big = true;
            if (big) by = sels; else if (sels.size() >= 2) for (int k = 0; k < sels.size() / 2; k++) by.add((sels.get(2 * k) << 4) | sels.get(2 * k + 1));
            String t = hsUtf8(by); if (hsReadable(t)) dec.add(new String[]{"selectors", t}); }
        if (zw.size() >= 8) { List<Integer> by = new ArrayList<>(); for (int k = 0; k < zw.size() / 8; k++) { int v = 0; for (int j = 0; j < 8; j++) v = (v << 1) | zw.get(8 * k + j); by.add(v); }
            String t = hsUtf8(by); if (hsReadable(t)) dec.add(new String[]{"zero-width bits", t}); }
        List<String> ds = new ArrayList<>(); for (String[] d : dec) ds.add(d[0] + " «" + hsCut(d[1].replaceAll("[\\r\\n\\t]+", " "), 300) + "»");
        String hiddenText = String.join("; ", ds);
        List<String> cnt = new ArrayList<>(); List<String> cats = new ArrayList<>();
        for (String k : HID_CATS) { int v = counts.get(k); if (v > 0) { cats.add(k); cnt.add(v + " " + k + (k.equals("bidi") ? " control" : " character") + (v == 1 ? "" : "s")); } }
        R.put("hiddenText", hiddenText); R.put("cats", String.join(", ", cats)); R.put("found", total > 0 ? "1" : ""); R.put("carrier", carrier ? "1" : "");
        R.put("report", total > 0 ? "hidden Unicode set aside: " + String.join(", ", cnt) + (hiddenText.isEmpty() ? "; nothing readable decoded" : "; decoded: " + hiddenText) : "");
        return R;
    }
    public static Map<String, String> hsHiddenRow(String raw, Map<String, String> H, String channel, String name, String ts, String place) {
        Map<String, String> r = row("hidden_unicode"); r.put("timestamp", ts); r.put("name", cut(clean(name == null ? "" : name), 64)); r.put("kind", channel + " | " + H.get("cats"));
        r.put("standing", (H.get("hiddenText").isEmpty() ? "invisible characters only: " : "hidden text, not obeyed: ") + H.get("report")); r.put("place", place);
        r.put("return_path", "payload-sha256:" + sha256((raw == null ? "" : raw).getBytes(StandardCharsets.UTF_8))); return r;
    }
    /** The pinned creator carrier, only when it really is a carrier (decodes to an EC P-256 public key); otherwise nothing is exempt. */
    static String verifiedPin(String pin) { if (pin == null || pin.isEmpty()) return ""; String[] why = {""}; return publicKey(pin, why) != null ? pin : ""; }
    static final Object LEDGER_LOCK = new Object();
    /** Interpret one payload and write its rows: handshake, then the arrival when the payload names its speaker. Returns the reply lines. */
    static String PIN = "";
    static List<String> hsTake(Path ledger, String raw, String place, boolean write) throws IOException {
        Map<String, String> H = hsHidden(raw, PIN); boolean hid = !H.get("hiddenText").isEmpty();
        Map<String, String> R = hsInterpret(H.get("clean")); List<String> out = new ArrayList<>();
        if (!H.get("found").isEmpty()) out.add("hidden: " + H.get("report") + (hid ? " (not obeyed)" : ""));
        out.add("kind: " + R.get("kind") + (R.get("lang").isEmpty() ? "" : " · " + R.get("lang")));
        out.add("plain English (local rules): " + R.get("summary"));
        if (!write) { out.add(R.get("name").isEmpty() ? "arrival: none (no name in the payload)" : "arrival: " + R.get("name") + " · " + standing(R.get("name"), R.get("pkind"), R.get("what"), false, hid)); return out; }
        synchronized (LEDGER_LOCK) {
            String ts = now(); if (!H.get("found").isEmpty()) append(ledger, hsHiddenRow(raw, H, "handshake", R.get("name"), ts, place));
            Map<String, String> h = hsRow(raw, R, ts, place); append(ledger, h);
            if (!R.get("name").isEmpty()) { Map<String, String> a = arriveRow(ledger, R.get("name"), R.get("pkind"), R.get("what"), place, ts, hid); out.add("arrival: " + a.get("name") + " · " + a.get("standing") + " · visit " + a.get("visits")); }
            else out.add("arrival: none (no name in the payload; the doorway needs a plain name)");
            out.add("recorded: handshake row, payload sha256 " + h.get("return_path").substring(15, 31) + "…");
        }
        return out;
    }
    // ---- the Telnet door (the owner's telnet-door.py manner; 127.0.0.1 by default)
    static final String[] TELNET_BANNER = {"REVENANT WWOSS HERE Keystone holds Universal handshake open Always beta", "Name plain, kind plain, what you are plain. Intended use open. Beta verification separate."};
    /** Strips Telnet negotiation (IAC) from the byte stream: IAC IAC is a literal 255; IAC WILL/WONT/DO/DONT opt and IAC SB ... IAC SE are dropped. */
    static String readTelnetLine(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream(); int c;
        while ((c = in.read()) != -1) {
            if (c == 255) { int x = in.read(); if (x == -1) break; if (x == 255) { b.write(255); continue; }
                if (x >= 251 && x <= 254) { in.read(); continue; }
                if (x == 250) { int p = -1, q; while ((q = in.read()) != -1) { if (p == 255 && q == 240) break; p = q; } continue; }
                continue; }
            if (c == '\n') return b.toString(StandardCharsets.UTF_8).replace("\r", "");
            if (b.size() > 65536) return b.toString(StandardCharsets.UTF_8).replace("\r", "");
            b.write(c);
        }
        return b.size() > 0 ? b.toString(StandardCharsets.UTF_8).replace("\r", "") : null;
    }
    static void telnetSession(java.net.Socket so, Path ledger, String bind, int port) {
        try (java.net.Socket s = so; InputStream in = s.getInputStream(); OutputStream out = s.getOutputStream()) {
            s.setSoTimeout(300000);
            String place = "telnet@" + bind + ":" + port + " from " + s.getInetAddress().getHostAddress() + ":" + s.getPort();
            PrintStream w = new PrintStream(out, true, StandardCharsets.UTF_8);
            for (String l : TELNET_BANNER) w.print(l + "\r\n");
            w.print("Java door: send a payload (JSON, key=value lines, protocol lines, or text in any language). A blank line ends it; a JSON object or list ends by itself when it closes. BYE or EXIT closes. Rows go to the same plain ledger as the web door.\r\n");
            StringBuilder buf = new StringBuilder(); String line;
            while ((line = readTelnetLine(in)) != null) {
                String tl = hsTrim(line);
                if (buf.length() == 0 && (tl.equalsIgnoreCase("BYE") || tl.equalsIgnoreCase("EXIT"))) { w.print("> closed. Intended use stays open.\r\n"); break; }
                if (tl.isEmpty()) { if (buf.length() == 0) continue; }
                else { if (buf.length() > 0) buf.append('\n'); buf.append(line);
                    String b0 = hsTrim(buf.toString());
                    boolean jsonDone = (b0.startsWith("{") || b0.startsWith("[")) && hsJson(b0)[0] != null;
                    if (!jsonDone && buf.length() < 65536) continue; }
                for (String r : hsTake(ledger, buf.toString(), place, true)) w.print("> " + r + "\r\n");
                buf.setLength(0);
            }
        } catch (IOException e) { /* the party left */ }
    }
    static void telnet(Path ledger, String bind, int port, boolean once) throws IOException {
        java.net.InetAddress addr = java.net.InetAddress.getByName(bind);
        try (java.net.ServerSocket ss = new java.net.ServerSocket(port, 16, addr)) {
            System.out.println("Telnet door listening on " + bind + ":" + port + (addr.isLoopbackAddress() ? " (this machine only)" : " (WARNING: reachable beyond this machine; anyone there can write rows)") + " · ledger " + ledger.toAbsolutePath());
            System.out.flush();
            if (once) { telnetSession(ss.accept(), ledger, bind, port); return; }
            while (true) { java.net.Socket s = ss.accept(); Thread t = new Thread(() -> telnetSession(s, ledger, bind, port)); t.setDaemon(true); t.start(); }
        }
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
                PIN = verifiedPin(readPin(a)); Map<String, String> HW = hsHidden(what, PIN); boolean hidW = !HW.get("hiddenText").isEmpty();   // 3.09
                if (!HW.get("found").isEmpty() && !a.contains("--dry-run")) append(ledger, hsHiddenRow(what, HW, "arrival", name, now(), opt(a, "--place", hostPlace())));
                what = HW.get("clean");
                String st = standing(name, kind, what, ownerOpen(ledger), hidW);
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
            case "interpret": {
                PIN = verifiedPin(readPin(a));
                // 3.09 Universal Handshake interpreter, local rules (the Java door has no outside mind): handshake row + arrival when named
                String f = opt(a, "--file", null), tx = opt(a, "--text", null);
                String raw = f != null ? Files.readString(Paths.get(f), StandardCharsets.UTF_8) : tx != null ? tx : new String(System.in.readAllBytes(), StandardCharsets.UTF_8);
                for (String r : hsTake(ledger, raw, opt(a, "--place", hostPlace()), !a.contains("--dry-run"))) System.out.println(r);
                break;
            }
            case "telnet": {
                PIN = verifiedPin(readPin(a));
                telnet(ledger, opt(a, "--bind", "127.0.0.1"), Integer.parseInt(opt(a, "--port", "7227")), a.contains("--once"));
                break;
            }
            default:
                System.out.println("commands: boot | challenge [--place P] | verify [--answer FILE] | carrier-info | rows | export | import FILE | head | verify-ledger | append --type T [--field V ...] | arrive --name N --kind K [--what W] [--dry-run] | beta --name N --kind K --what W --purpose P [--dry-run] | finding --name N --text T | interpret [--text T | --file F] [--dry-run] | telnet [--port 7227] [--bind 127.0.0.1] [--once]   (options --ledger PATH --carrier PATH --fetch-pin)");
                System.exit(1);
        }
    }
}
