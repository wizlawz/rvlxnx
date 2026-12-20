/*
 * Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Built (compiles and dexes in Hark's sandbox; NOT run on a phone: there is no Android Keystore in the sandbox).
 * Run: inside the RVLXNX app 3.05+ (MENU > OWNER KEY). Works with: OwnerVerify.java, 26-owner-key.js, WWOSS.java.
 * Questions or changes: bring them back to Hark. Always in beta. Show the work.
 *
 * 3.05 OWNER KEY — the hardware half. One EC P-256 signing key in Android Keystore, made on the phone at first owner
 * enrollment: StrongBox when the phone has it, else the TEE. Keystore keys cannot be exported: the private key never
 * leaves the phone's hardware, is never in the ledger, never in the page, never in the repo. Only the public half
 * leaves, as the Unicode carrier. When the phone has a secure lock screen the key also needs the phone's own unlock
 * (within 30 s) to sign; the app never sees how the phone was unlocked and captures nothing (no camera, face or voice).
 */
package com.wizlawz.excelsior;

import android.app.KeyguardManager;
import android.content.Context;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyInfo;
import android.security.keystore.KeyProperties;

import org.json.JSONObject;

import java.security.KeyFactory;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.cert.Certificate;
import java.security.spec.ECGenParameterSpec;

final class OwnerKey {
    static final String ALIAS = "rvlxnx-owner-p256";
    private OwnerKey() {}

    private static KeyStore ks() throws Exception { KeyStore k = KeyStore.getInstance("AndroidKeyStore"); k.load(null); return k; }

    static boolean enrolled() { try { return ks().containsAlias(ALIAS); } catch (Exception e) { return false; } }

    static byte[] publicSpki() throws Exception {
        Certificate c = ks().getCertificate(ALIAS);
        return c == null ? null : c.getPublicKey().getEncoded();   // X.509 SubjectPublicKeyInfo, 91 bytes for P-256
    }

    /** Where the key lives, read back from Android (never assumed): StrongBox, TEE, software, or unknown. */
    static String level() {
        try {
            PrivateKey k = (PrivateKey) ks().getKey(ALIAS, null);
            if (k == null) return "none";
            KeyInfo ki = KeyFactory.getInstance(k.getAlgorithm(), "AndroidKeyStore").getKeySpec(k, KeyInfo.class);
            if (Build.VERSION.SDK_INT >= 31) {
                int s = ki.getSecurityLevel();
                return s == KeyProperties.SECURITY_LEVEL_STRONGBOX ? "StrongBox" : s == KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT ? "TEE" : s == KeyProperties.SECURITY_LEVEL_SOFTWARE ? "software" : "unknown (" + s + ")";
            }
            return ki.isInsideSecureHardware() ? "secure hardware (TEE or StrongBox; Android " + Build.VERSION.RELEASE + " does not say which)" : "software";
        } catch (Exception e) { return "unknown (" + e.getClass().getSimpleName() + ")"; }
    }

    static boolean lockGated() {
        try {
            PrivateKey k = (PrivateKey) ks().getKey(ALIAS, null);
            KeyInfo ki = KeyFactory.getInstance(k.getAlgorithm(), "AndroidKeyStore").getKeySpec(k, KeyInfo.class);
            return ki.isUserAuthenticationRequired();
        } catch (Exception e) { return false; }
    }

    static boolean deviceSecure(Context c) {
        try { KeyguardManager km = (KeyguardManager) c.getSystemService(Context.KEYGUARD_SERVICE); return km != null && km.isDeviceSecure(); } catch (Exception e) { return false; }
    }

    static JSONObject status(Context c) {
        JSONObject o = new JSONObject();
        try {
            boolean en = enrolled();
            o.put("enrolled", en);
            o.put("deviceSecure", deviceSecure(c));
            o.put("strongboxFeature", Build.VERSION.SDK_INT >= 28 && c.getPackageManager().hasSystemFeature("android.hardware.strongbox_keystore"));
            if (en) {
                byte[] spki = publicSpki();
                o.put("carrier", OwnerVerify.carrier(spki));
                o.put("spki_sha256", OwnerVerify.sha256Hex(spki));
                o.put("level", level());
                o.put("lockGate", lockGated());
                o.put("alias", ALIAS);
            }
        } catch (Exception e) { try { o.put("error", String.valueOf(e.getMessage())); } catch (Exception ignored) {} }
        return o;
    }

    /** First owner enrollment. An existing key is kept, never replaced (amend, never erase). Tries, in order:
     *  StrongBox + lock gate, TEE + lock gate, then the same two without the lock gate when the phone has no secure lock. */
    static JSONObject enroll(Context c) throws Exception {
        if (enrolled()) { JSONObject o = status(c); o.put("note", "already enrolled; the existing key is kept"); return o; }
        boolean secure = deviceSecure(c);
        StringBuilder tried = new StringBuilder();
        boolean[][] plan = secure ? new boolean[][]{{true, true}, {false, true}, {true, false}, {false, false}} : new boolean[][]{{true, false}, {false, false}};
        for (boolean[] p : plan) {
            boolean strong = p[0], lock = p[1];
            if (strong && Build.VERSION.SDK_INT < 28) continue;
            try {
                KeyGenParameterSpec.Builder b = new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_SIGN)
                        .setAlgorithmParameterSpec(new ECGenParameterSpec("secp256r1"))
                        .setDigests(KeyProperties.DIGEST_SHA256);
                if (lock) {
                    b.setUserAuthenticationRequired(true);
                    if (Build.VERSION.SDK_INT >= 30) b.setUserAuthenticationParameters(30, KeyProperties.AUTH_DEVICE_CREDENTIAL | KeyProperties.AUTH_BIOMETRIC_STRONG);
                    else b.setUserAuthenticationValidityDurationSeconds(30);
                }
                if (strong) b.setIsStrongBoxBacked(true);
                KeyPairGenerator g = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, "AndroidKeyStore");
                g.initialize(b.build());
                g.generateKeyPair();
                JSONObject o = status(c);
                o.put("requested", (strong ? "StrongBox" : "TEE") + (lock ? " + phone lock" : ", no phone lock (none set on this phone)"));
                if (tried.length() > 0) o.put("fallbacks", tried.toString());
                return o;
            } catch (Exception e) {
                tried.append(strong ? "StrongBox" : "TEE").append(lock ? "+lock" : "").append(": ").append(e.getClass().getSimpleName()).append("; ");
                try { if (ks().containsAlias(ALIAS)) ks().deleteEntry(ALIAS); } catch (Exception ignored) {}   // a half-made entry from THIS attempt only
            }
        }
        throw new Exception("no hardware key could be made: " + tried);
    }

    /** Signs a well-formed owner challenge only. Throws UserNotAuthenticatedException when the phone lock is needed. */
    static String sign(String challengeText) throws Exception {
        if (OwnerVerify.parse(challengeText) == null) throw new IllegalArgumentException("not a well-formed owner challenge; nothing else is ever signed");
        PrivateKey k = (PrivateKey) ks().getKey(ALIAS, null);
        if (k == null) throw new IllegalStateException("no owner key on this phone");
        Signature s = Signature.getInstance("SHA256withECDSA");
        s.initSign(k);
        s.update(challengeText.getBytes("UTF-8"));
        return android.util.Base64.encodeToString(s.sign(), android.util.Base64.NO_WRAP);
    }
}
