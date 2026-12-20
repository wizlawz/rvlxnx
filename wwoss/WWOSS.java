/*
 * Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX / REVENANT WWOSS. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox, JDK 17: shared vectors with the web door and the app's plain-JDK verifier; NOT phone-verified).
 * Run: java WWOSS.java <command> [options]   (plain JDK 11+, one file, no libraries)
 *   boot                                   banner + a BOOT row
 *   challenge [--place P]                  issue a fresh owner challenge at this door (prints it; row owner_challenge)
 *   verify [--answer FILE]                 take the phone's answer (stdin by default) and check it against the pinned carrier
 *   carrier-info                           read the pinned carrier: peg, key size, fingerprint
 *   rows                                   print the ledger rows as they are stored
 *   options: --ledger PATH (default wwoss-ledger.tsv)  --carrier PATH (default owner-carrier.txt)
 *            --fetch-pin (read the carrier from https://wizlawz.github.io/rvlxnx/owner/carrier.txt instead of the file)
 * Works with: the owner's WWOSS handoff (ledger-schema.tsv, unicode-carrier.py); RVLXNX app/page 3.05 (OwnerVerify.java, 26-owner-key.js).
 * Questions or changes: bring them back to Hark. Always in beta. Show the work.
 * Stamp history (amend, never erase): the owner's handoff stub (2026-12-19 19:53 CST) is kept verbatim beside this file as
 * WWOSS-handoff-original.java. 3.05 (Hark): the Java door issues owner challenges and verifies the phone's signature with the
 * plain JDK against the same Unicode carrier text as the web door; every row is the owner's 16-field TSV schema.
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
            default:
                System.out.println("commands: boot | challenge [--place P] | verify [--answer FILE] | carrier-info | rows   (options --ledger PATH --carrier PATH --fetch-pin)");
                System.exit(1);
        }
    }
}
