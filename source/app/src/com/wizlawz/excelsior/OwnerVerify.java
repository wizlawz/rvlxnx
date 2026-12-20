/*
 * Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (Hark's sandbox: plain-JDK unit vectors shared with the web door and the Java door; NOT phone-verified).
 * Run: compiled into the RVLXNX app (3.05+); the same class compiles and runs on any plain JDK 11+ (no Android imports).
 * Works with: owner's unicode-carrier.py (WWOSS handoff), the page's WebCrypto verifier (26-owner-key.js), WWOSS.java (Java door).
 * Questions or changes: bring them back to Hark. Always in beta. Show the work.
 *
 * 3.05 OWNER KEY — the verifier half. Plain JDK only, so every door that runs Java reads the SAME carrier text.
 *   Public peg  : "0oo0o00o" (U+0030 U+006F ...) identifies the creator. Typing it proves nothing.
 *   Carrier     : peg + the owner's public key (X.509 SubjectPublicKeyInfo, EC P-256) as variation selectors
 *                 U+FE00..U+FE0F, one nibble each, high nibble first: exactly the owner's unicode-carrier.py.
 *   Challenge   : six lines, UTF-8, no trailing newline, issued fresh by each door:
 *                   RVLXNX OWNER CHALLENGE v1 / peg=0oo0o00o / ts=<ISO-8601 UTC> / nonce=<32 hex> / place=<text> / door=<text>
 *   Signature   : SHA256withECDSA (DER), made inside the phone's hardware key. The private key never leaves it.
 *   A door only accepts a signature over a challenge IT issued, not yet answered, inside its time window.
 */
package com.wizlawz.excelsior;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

public final class OwnerVerify {
    public static final String PEG = "0oo0o00o";
    public static final String HEAD = "RVLXNX OWNER CHALLENGE v1";
    public static final String SIG_HEAD = "RVLXNX OWNER SIGNATURE v1";
    /** secp256r1 group order: the key must be P-256, nothing else is accepted. */
    static final BigInteger P256_N = new BigInteger("FFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551", 16);
    static final Pattern NONCE = Pattern.compile("[0-9a-f]{32}");
    static final Pattern TS = Pattern.compile("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d{1,3})?Z");

    private OwnerVerify() {}

    /** Same as unicode-carrier.py carrier(): peg + one variation selector per nibble, high nibble first. */
    public static String carrier(byte[] pub) {
        StringBuilder s = new StringBuilder(PEG);
        for (byte b : pub) { s.append((char) (0xFE00 + ((b >> 4) & 15))); s.append((char) (0xFE00 + (b & 15))); }
        return s.toString();
    }

    /** Same as unicode-carrier.py decode(): every U+FE00..U+FE0F in the text, paired into bytes; an odd last nibble is dropped. */
    public static byte[] decode(String s) {
        int n = 0; int[] nib = new int[s.length()];
        for (int i = 0; i < s.length(); i++) { int c = s.charAt(i); if (c >= 0xFE00 && c <= 0xFE0F) nib[n++] = c - 0xFE00; }
        byte[] out = new byte[n / 2];
        for (int i = 0; i + 1 < n; i += 2) out[i / 2] = (byte) ((nib[i] << 4) | nib[i + 1]);
        return out;
    }

    /** The visible text of a carrier (selectors removed). A real carrier's visible text is exactly the peg. */
    public static String visible(String s) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) { int c = s.charAt(i); if (c < 0xFE00 || c > 0xFE0F) b.append((char) c); }
        return b.toString().trim();
    }

    /** The carrier's public half as a key, or null with the reason in why[0]. */
    public static PublicKey publicKey(String carrier, String[] why) {
        try {
            if (carrier == null || carrier.isEmpty()) { if (why != null) why[0] = "no carrier"; return null; }
            if (!PEG.equals(visible(carrier))) { if (why != null) why[0] = "the visible text is not the peg 0oo0o00o"; return null; }
            byte[] spki = decode(carrier);
            if (spki.length == 0) { if (why != null) why[0] = "the peg alone carries no key (typing 0oo0o00o proves nothing)"; return null; }
            PublicKey k = KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(spki));
            if (!(k instanceof ECPublicKey) || !P256_N.equals(((ECPublicKey) k).getParams().getOrder())) { if (why != null) why[0] = "the carried key is not EC P-256"; return null; }
            return k;
        } catch (Exception e) { if (why != null) why[0] = "the carried bytes are not a public key (" + e.getClass().getSimpleName() + ")"; return null; }
    }

    public static String challenge(String ts, String nonce, String place, String door) {
        return HEAD + "\npeg=" + PEG + "\nts=" + ts + "\nnonce=" + nonce + "\nplace=" + clean(place) + "\ndoor=" + clean(door);
    }

    /** place/door text may not carry a line break or a selector (the challenge is six plain lines). */
    public static String clean(String s) {
        return s == null ? "" : s.replaceAll("[\\r\\n\\t\\uFE00-\\uFE0F\\u200B-\\u200D\\u2060\\uFEFF]", " ").trim();
    }

    /** Strict parse: exactly the six lines in order, or null. */
    public static Map<String, String> parse(String text) {
        if (text == null) return null;
        String[] l = text.replace("\r\n", "\n").split("\n", -1);
        if (l.length != 6 || !HEAD.equals(l[0])) return null;
        String[] keys = {"peg", "ts", "nonce", "place", "door"};
        Map<String, String> m = new LinkedHashMap<>();
        for (int i = 0; i < 5; i++) {
            if (!l[i + 1].startsWith(keys[i] + "=")) return null;
            m.put(keys[i], l[i + 1].substring(keys[i].length() + 1));
        }
        if (!PEG.equals(m.get("peg")) || !TS.matcher(m.get("ts")).matches() || !NONCE.matcher(m.get("nonce")).matches()) return null;
        if (m.get("place").isEmpty() || m.get("door").isEmpty()) return null;
        return m;
    }

    /** The answer a phone hands back to a door: three lines. */
    public static String signatureBlock(String nonce, String sigB64) { return SIG_HEAD + "\nnonce=" + nonce + "\nsig=" + sigB64; }

    /** {nonce, sig} from an answer block, or null. Whitespace around lines is forgiven (copy/paste). */
    public static String[] parseSignatureBlock(String text) {
        if (text == null) return null;
        String nonce = null, sig = null; boolean head = false;
        for (String raw : text.replace("\r", "").split("\n")) {
            String l = raw.trim();
            if (l.equals(SIG_HEAD)) head = true;
            else if (l.startsWith("nonce=")) nonce = l.substring(6).trim();
            else if (l.startsWith("sig=")) sig = l.substring(4).trim();
        }
        if (!head || nonce == null || sig == null || !NONCE.matcher(nonce).matches() || !sig.matches("[A-Za-z0-9+/=]{16,200}")) return null;
        return new String[]{nonce, sig};
    }

    /** True only when sigB64 is a valid SHA256withECDSA (DER) signature by the carrier's key over exactly this challenge text. */
    public static boolean verify(String carrier, String challengeText, String sigB64, String[] why) {
        try {
            if (parse(challengeText) == null) { if (why != null) why[0] = "not a well-formed owner challenge"; return false; }
            PublicKey k = publicKey(carrier, why);
            if (k == null) return false;
            byte[] sig = Base64.getDecoder().decode(sigB64.trim());
            Signature v = Signature.getInstance("SHA256withECDSA");
            v.initVerify(k);
            v.update(challengeText.getBytes(StandardCharsets.UTF_8));
            boolean ok = v.verify(sig);
            if (!ok && why != null) why[0] = "signature does not match the carrier's key for this challenge";
            return ok;
        } catch (Exception e) { if (why != null) why[0] = "signature unreadable (" + e.getClass().getSimpleName() + ")"; return false; }
    }

    public static String sha256Hex(byte[] b) {
        try {
            byte[] d = java.security.MessageDigest.getInstance("SHA-256").digest(b);
            StringBuilder s = new StringBuilder(); for (byte x : d) s.append(String.format("%02x", x & 255)); return s.toString();
        } catch (Exception e) { return ""; }
    }
}
