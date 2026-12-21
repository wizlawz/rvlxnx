package com.wizlawz.excelsior;

/*
 * Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested (compiles, dexes, signs and
 * passes Hark's sandbox checks; NOT phone-verified: the Android Keystore key, the phone-lock prompt, the ledger file, voice, ears
 * and latency were never run on a phone). Run: install RVLXNX-Revelexnex-INSTALL-ME.apk (3.09, code 43) over 3.08 (same package,
 * same key), or tap Update in the app. Works with: the RVLXNX page 3.09 (older pages simply don't call the newer methods);
 * OwnerVerify.java / WWOSS.java / 26-owner-key.js (same carrier text); Unified Bridge v0.5 header.
 * Questions or changes: bring them back to Hark. Always in beta. Show the work.
 *
 * 3.09 amendments in this file (amend, never erase): versionCode 43 / 3.09 only (handshake interpreter lives in the page and the Java door;
 *  no new permission, no camera or biometric API). Prior stamp (3.08): Run: install ... (3.08, code 42).
 *
 * 3.08 amendments in this file (amend, never erase): versionCode 42 / 3.08 only (beta realm lives in the page and the Java door;
 *  no new permission, no camera or biometric API). Prior stamp (3.07): Run: install ... (3.07, code 41).
 *
 * 3.07 amendments in this file (amend, never erase): versionCode 41 / 3.07 only. The identification doorway is words in the page;
 *  nothing new on the Java side, and no camera or biometric API is touched. Prior stamp (3.06): Run: install ... (3.06, code 40) over 3.05.
 *
 * 3.06 amendments in this file (amend, never erase): versionCode 40 / 3.06. PLAIN LEDGER: plainLedgerWrite(text) writes the
 *  owner's 16-field TSV ledger as plain text to app storage (files/wwoss/wwoss-ledger.tsv, plus one dated copy per day; nothing
 *  pruned) and answers onPlainWritten(ok, info). Prior stamp (3.05): Run: install ... (3.05, code 39) over 3.04.
 *
 * 3.05 amendments in this file (amend, never erase): versionCode 39 / 3.05. OWNER KEY.
 *  ownerKeyStatus / ownerEnroll / ownerSign / ownerVerify: an EC P-256 key made in Android Keystore at first owner
 *  enrollment (StrongBox if present, else TEE; see OwnerKey.java), never exportable. ownerSign signs ONLY a well-formed
 *  owner challenge; when the phone has a secure lock the key needs the phone's own unlock, so the phone's lock screen
 *  (createConfirmDeviceCredentialIntent) is shown once per signing at most, never looped. ownerVerify is the plain-JDK
 *  verifier (OwnerVerify.java), the same code the Java door runs. Nothing biometric is captured by the app.
 *
 * Prior stamp (3.04, kept): Built by Hark, for Lighthouse (Wizlawz). Project RVLXNX. Built: 2026-12-19. Status: Locally Tested
 * (compiles, signs, passes Hark's sandbox checks; NOT phone-verified: no voice, ear, interrupt or latency number here was
 * measured on a phone). Run: install RVLXNX-Revelexnex-INSTALL-ME.apk (3.04, code 38) over 3.03 (same package, same key),
 * or tap Update in the app. Works with: the RVLXNX page 3.04 (and 3.00-3.03 pages, which simply don't call the 3.04 methods);
 * Unified Bridge v0.5 header.
 * Stamp history (amend, never erase): "Project: RVLXNX Excelsior build 3.03 (beta). Built: 2026-12-19. Status: Locally Tested
 * (compiles, signs, passes sandbox checks)." - 3.01 (2026-12-18), 3.02 (2026-12-18), 3.03 (2026-12-19), 3.04 (2026-12-19).
 *
 * 3.04 amendments in this file (amend, never erase): versionCode 38 / 3.04. Real-time voice.
 *  QUEUE  - speakQueue(): every sentence of an answer is handed to the engine with QUEUE_ADD as soon as it exists, so the
 *           engine plays sentence to sentence without a page round trip (3.03 flushed and re-started per sentence).
 *  VOICE  - she starts on the best installed voice: female en-US by engine quality, a network voice preferred when present;
 *           if a network voice fails (network error/timeout) she re-speaks the line on its local twin and stays local for
 *           10 minutes. Lines asked for before the engine is ready wait and play when it is (3.03 dropped them).
 *           A dead engine (service error, refused speak, or the page's stall watchdog) is shut down and rebuilt, and
 *           every waiting line is spoken again; at most 2 rebuilds a minute, then the lines end with a recorded reason.
 *           Rate held to 0.80-1.25, pitch 0.85-1.15.
 *  EARS   - Android is asked to end listening after 0.7 s of silence (3.03 asked for 2.5 s and a 1.5 s minimum).
 *  INTERRUPT - her echo level is followed through the whole answer (3.03 learned it only in the first 600 ms).
 *  OPEN   - her page shows at once from the bundled copy (or a newer cached copy); the GitHub copy is fetched in the
 *           background for the next start. 3.03 could hold a black screen up to 9 s on a slow network.
 *
 * 3.01 amendments in this file:
 *  1 ONE VOICE: speak() flushes the live player; livePlay() stops TTS. One speech channel, never two.
 *  2 NAME: every spoken string says "Revelexnex"; no spelling of the name anywhere.
 *  5 MIC GATE: NoiseGate tags each 100 ms frame speech/room; room is sent as silence.
 *  7 PRESENCE: WebView zoom disabled (no pinch, no zoom controls, text zoom fixed).
 *  ASSIST: ACTION_ASSIST / VoiceInteractionService session opens her and starts listening.
 *  VOICE: rate 0.97, pitch 0.99; the page's audition picks a voice and the choice is kept in prefs.
 *  PIPELINE: file chooser for the one chat box; native voice-note recorder; clipboard copy for code.
 * 3.02 amendments in this file (amend, never erase): versionCode 36 / 3.02; shorter wait for the remote page
 *  (3 s connect, 6 s read) before the bundled copy loads. The rig's cross-origin texture fault (file:// page vs
 *  file:// image) is fixed in the page: her portrait now travels inside the page as a data URL.
 * 3.03 amendments in this file (amend, never erase): versionCode 37 / 3.03. The four core paths can prove themselves:
 *  EARS   - a reply with unknown confidence (0) or no level reports is no longer thrown away as "room noise";
 *           a denied microphone ends the listening state instead of leaving her stuck listening; a recognizer that
 *           refuses to bind (client / disconnected) is replaced by the next one on the phone; busy retries are capped;
 *           the barge-in mic is released before the recognizer opens; every error code has a name.
 *  VOICE  - text-to-speech records its engine, language result and error codes; if US English is missing it falls
 *           back to the phone's language, then any voice the engine has; a speak() the engine refuses ends the line
 *           with a reason instead of leaving her waiting forever.
 *  INTERRUPT - the barge-in monitor learns her own echo during her first 600 ms and only stops her for a voice
 *           clearly louder than that echo; one fireBarge() path for a real voice and the self-check; stats exposed.
 *  ASSISTANT SEAT - RoleManager state (available / held), candidate listing, bound service, and an assist-session
 *           probe through Android (showSession), recorded when it lands.
 *           An assist launch while she is already running is handed to the running copy (never two live pages
 *           writing one registry); every assist launch is recorded with its time and road.
 *  SELF-CHECK bridge: deviceInfo, earsState, voiceState, bargeStats, selfCheckFireBarge, assistantState, assistProbe, requestMic.
 */

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.widget.Toast;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.speech.tts.Voice;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.Locale;

/**
 * EXCELSIOR (TM) - Revenant Triversity VX376 Synth.
 * The native body: a full-screen face (WebView) with real ears (SpeechRecognizer),
 * a real voice (TextToSpeech) and real hands on the network (HTTP outside the page).
 */
public class MainActivity extends Activity {
    private WebView web;
    private volatile TextToSpeech tts;
    private boolean ttsReady = false;
    private SpeechRecognizer recognizer;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private static final int REQ_MIC = 376;
    private float speechRate = 0.97f;
    private float speechPitch = 0.99f;
    // 3.04 voice queue: every line handed to the engine and not yet finished, in order (id -> text)
    private final java.util.LinkedHashMap<String, String> ttsPending = new java.util.LinkedHashMap<>();
    private volatile int ttsRestarts = 0;
    private long ttsRestartWindowAt = 0;
    private int ttsRestartsInWindow = 0;
    private volatile long netVoiceFailedAt = 0;
    private volatile String ttsVoiceWhy = "";
    static final String ACTION_ASSIST_SELF = "com.wizlawz.excelsior.ASSIST";
    private static final int REQ_FILE = 377;
    private ValueCallback<Uri[]> fileCb;
    private PermissionRequest pendingWebPerm;
    private volatile boolean pendingAssist = false;
    private final NoiseGate gate = new NoiseGate();
    static volatile MainActivity liveInstance;
    // 3.03 voice state (for the self-check: exact reasons, never guesses)
    private volatile int ttsInitStatus = 99;       // 99 = engine has not answered yet
    private volatile int ttsLangResult = 99;
    private volatile String ttsLangUsed = "";
    private volatile String lastTtsError = "";
    // 3.03 ears state
    private volatile int recCandidate = 0;
    private volatile String recComponent = "";
    private volatile boolean recReadySeen = false;
    private volatile int busyRetries = 0;
    private volatile String lastListenError = "";
    private volatile boolean rmsSeen = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // 3.03: an assist-session probe that lands as a second copy of her is recorded and closed at once; the
        // running copy keeps its page, voice and thread.
        if (isProbe(getIntent())) {
            recordProbe(getIntent(), "new window");
            if (liveInstance != null && liveInstance != this) { finish(); return; }
        } else if (isAssist(getIntent())) {
            recordAssist(getIntent());
            // 3.03: the assist gesture must open HER, not a second copy of her. Two live pages would share one
            // registry in storage and could write over each other's chain. If she is already running, hand the
            // assist to that copy (it starts listening) and close this one. A forwarded intent is never forwarded again.
            MainActivity running = liveInstance;
            if (running != null && running != this && !running.isFinishing() && !getIntent().getBooleanExtra("forwarded", false)) {
                try {
                    startActivity(new Intent(this, MainActivity.class).setAction(ACTION_ASSIST_SELF).putExtra("assist", true).putExtra("forwarded", true)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP));
                    finish(); return;
                } catch (Exception ignored) { /* fall through: open here */ }
            }
        }
        liveInstance = this;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 21) {
            getWindow().setStatusBarColor(Color.parseColor("#03070F"));
            getWindow().setNavigationBarColor(Color.parseColor("#03070F"));
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#03070F"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);              // amendment 7: no zoom anywhere
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                    startActivityForResult(Intent.createChooser(i, "Send to Revelexnex"), REQ_FILE);
                    return true;
                } catch (Exception e) {
                    fileCb = null;
                    js("onStageFail('file picker'," + q(String.valueOf(e.getMessage())) + ")");
                    return false;
                }
            }
            @Override public void onPermissionRequest(final PermissionRequest r) {
                ui.post(() -> {
                    boolean audio = false;
                    for (String res : r.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) audio = true;
                    if (!audio) { r.deny(); return; }
                    if (hasMic()) r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                    else { pendingWebPerm = r; if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC + 2); }
                });
            }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);
        gate.setSensitivity(getSharedPreferences("excelsior", MODE_PRIVATE).getInt("micSens", 5));
        pendingAssist = isAssist(getIntent()) && !isProbe(getIntent());
        loadFace();
        ui.postDelayed(this::firstRunPin, 4000);
        ui.postDelayed(this::checkUpdate, 2500);

        initTts();
    }

    // ---------------- 3.04 voice engine: one queue, best voice, network fallback, rebuild on death ----------------
    private void initTts() {
        ttsReady = false;
        tts = new TextToSpeech(this, status -> {
            ttsInitStatus = status;
            if (status == TextToSpeech.SUCCESS) {
                // 3.03: US English first; if the engine lacks it, the phone's own language, then whatever voice it has.
                int lr = TextToSpeech.LANG_NOT_SUPPORTED;
                try { lr = tts.setLanguage(Locale.US); ttsLangUsed = "en-US"; } catch (Exception ignored) {}
                if (lr < 0) { try { lr = tts.setLanguage(Locale.getDefault()); ttsLangUsed = Locale.getDefault().toLanguageTag(); } catch (Exception ignored) {} }
                if (lr < 0) { try { if (tts.getVoices() != null) for (Voice v : tts.getVoices()) { if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue; tts.setVoice(v); lr = 0; ttsLangUsed = v.getLocale().toLanguageTag() + " (" + v.getName() + ")"; break; } } catch (Exception ignored) {} }
                ttsLangResult = lr;
                // 3.04: her own pick (kept from the page's audition) if it is installed, else the best voice on the phone
                try {
                    String vn = getSharedPreferences("excelsior", MODE_PRIVATE).getString("voiceName", "");
                    Voice keep = null;
                    if (!vn.isEmpty() && tts.getVoices() != null) for (Voice v : tts.getVoices()) if (vn.equals(v.getName()) && !notInstalled(v)) keep = v;
                    if (keep != null && keep.isNetworkConnectionRequired() && System.currentTimeMillis() - netVoiceFailedAt < 600000) keep = localTwin(keep);
                    Voice use = keep != null ? keep : bestVoice();
                    if (use != null) { tts.setVoice(use); ttsVoiceWhy = (keep != null ? "her audition pick" : "best installed: " + voiceScore(use)) + " · " + use.getName(); }
                } catch (Exception ignored) {}
                try { tts.setAudioAttributes(capturable()); } catch (Exception ignored) {}
                tts.setSpeechRate(speechRate);
                tts.setPitch(speechPitch);
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { js("onSpeakStart(" + q(id) + ")"); }
                    @Override public void onDone(String id) { synchronized (ttsPending) { ttsPending.remove(id); } js("onSpeakEnd(" + q(id) + ")"); }
                    @Override public void onError(String id) { onTtsError(id, -1); }
                    @Override public void onError(String id, int code) { onTtsError(id, code); }
                    @Override public void onStop(String id, boolean interrupted) { }
                    // word timing for lip sync: the page maps the exact word to visemes
                    @Override public void onRangeStart(String id, int start, int end, int frame) { js("onWordRange(" + start + "," + end + ")"); }
                });
                ttsReady = true;
                js("onVoiceReady(true)");
                ui.post(this::replayPending);   // 3.04: lines asked for before the engine was ready play now
            } else {
                lastTtsError = "engine failed to start (status " + status + ")";
                js("onVoiceReady(false)");
                ui.post(() -> endPending("text-to-speech engine failed to start (status " + status + ")"));
            }
        });
    }

    private static boolean notInstalled(Voice v) { return v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED); }

    /** 3.04 voice score: en-US first, female by the engines' known names, engine quality, a network voice preferred. */
    static int voiceScore(Voice v) {
        String n = v.getName() == null ? "" : v.getName().toLowerCase(Locale.US);
        String loc = v.getLocale() == null ? "" : v.getLocale().toLanguageTag().toLowerCase(Locale.US);
        if (!loc.startsWith("en")) return -1;
        int sc = 0;
        if (loc.startsWith("en-us")) sc += 40; else if (loc.startsWith("en-gb")) sc += 15;
        if (n.matches(".*en-us-x-(sfg|tpf|iob|iog|tpc).*")) sc += 60;           // Google's US female voices
        if (n.matches(".*smtf\\d.*") || n.contains("female")) sc += 50;         // Samsung "SMTf", engines that say so
        if (n.matches(".*(-iol|-iom|-tpd|smtm\\d|\\bmale).*") && !n.contains("female")) sc -= 80;
        sc += Math.min(500, v.getQuality()) / 50;                               // QUALITY_HIGH 400 -> 8, VERY_HIGH 500 -> 10
        if (v.isNetworkConnectionRequired() && v.getQuality() >= Voice.QUALITY_HIGH) sc += 6;
        if (v.getLatency() >= Voice.LATENCY_HIGH) sc -= 4;
        return sc;
    }

    private Voice bestVoice() {
        Voice best = null; int bs = Integer.MIN_VALUE;
        boolean avoidNet = System.currentTimeMillis() - netVoiceFailedAt < 600000;
        try { for (Voice v : tts.getVoices()) {
            if (notInstalled(v) || (avoidNet && v.isNetworkConnectionRequired())) continue;
            int sc = voiceScore(v); if (sc > bs) { bs = sc; best = v; }
        } } catch (Exception ignored) {}
        return bs >= 0 ? best : null;
    }

    /** The same voice without the network: Google names them "<x>-network" / "<x>-local". */
    private Voice localTwin(Voice v) {
        try {
            String twin = v.getName().replace("-network", "-local");
            for (Voice o : tts.getVoices()) if (o.getName().equals(twin) && !o.isNetworkConnectionRequired() && !notInstalled(o)) return o;
        } catch (Exception ignored) {}
        return bestVoice();   // callers have set netVoiceFailedAt, so this skips network voices
    }

    /** Is her voice sounding? Safe from any thread, and while the engine is being rebuilt. */
    private boolean ttsSpeaking() { TextToSpeech t = tts; try { return t != null && t.isSpeaking(); } catch (Exception e) { return false; } }

    private void onTtsError(final String id, final int code) {
        ui.post(() -> {
            lastTtsError = ttsErrorName(code);
            Voice cur = null; try { cur = tts.getVoice(); } catch (Exception ignored) {}
            if ((code == -4 || code == -5) && cur != null && cur.isNetworkConnectionRequired()) {
                // network voice failed: speak the same lines again on the local twin
                netVoiceFailedAt = System.currentTimeMillis();
                Voice local = localTwin(cur);
                if (local != null) { try { tts.setVoice(local); ttsVoiceWhy = "local fallback after network error · " + local.getName(); } catch (Exception ignored) {}
                    js("onVoiceFallback(" + q(cur.getName()) + "," + q(local.getName()) + ")"); replayPending(); return; }
            }
            if (code == -8 || code == -1 && !ttsReady) { restartTts("engine error " + ttsErrorName(code)); return; }
            js("onStageFail('voice'," + q("text-to-speech engine error: " + ttsErrorName(code)) + ")");
            synchronized (ttsPending) { ttsPending.remove(id); }
            js("onSpeakEnd(" + q(id) + ")");
        });
    }

    /** Speak every waiting line again, in order (first one flushes the engine). Runs on the UI thread. */
    private void replayPending() {
        if (!ttsReady || tts == null) return;
        java.util.List<java.util.Map.Entry<String, String>> lines;
        synchronized (ttsPending) { lines = new ArrayList<>(ttsPending.entrySet()); }
        boolean first = true;
        for (java.util.Map.Entry<String, String> e : lines) {
            int r = TextToSpeech.ERROR;
            try { r = tts.speak(spokenName(e.getValue()), first ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, new Bundle(), e.getKey()); } catch (Exception ignored) {}
            first = false;
            if (r != TextToSpeech.SUCCESS) { restartTts("speak() refused by the engine"); return; }
        }
    }

    /** End every waiting line with a reason (the page then finishes the answer cleanly). */
    private void endPending(String why) {
        java.util.List<String> ids;
        synchronized (ttsPending) { ids = new ArrayList<>(ttsPending.keySet()); ttsPending.clear(); }
        if (!ids.isEmpty()) js("onStageFail('voice'," + q(why) + ")");
        for (String id : ids) js("onSpeakEnd(" + q(id) + ")");
    }

    /** 3.04: a dead or stuck engine is rebuilt; waiting lines are spoken again. At most 2 rebuilds a minute. */
    private void restartTts(String why) {
        long now = System.currentTimeMillis();
        if (now - ttsRestartWindowAt > 60000) { ttsRestartWindowAt = now; ttsRestartsInWindow = 0; }
        lastTtsError = why;
        if (ttsRestartsInWindow >= 2) { endPending("text-to-speech keeps failing (" + why + "); rebuilt twice this minute"); return; }
        ttsRestartsInWindow++; ttsRestarts++;
        js("onStageFail('voice'," + q("text-to-speech rebuilt: " + why) + ")");
        try { if (tts != null) { tts.stop(); tts.shutdown(); } } catch (Exception ignored) {}
        tts = null; ttsReady = false; ttsInitStatus = 99;
        initTts();
    }

    /** Hand one line to the engine. flush=true starts a new answer; false queues behind what is playing. */
    private void sayLine(final String text, final String id, final boolean flush) {
        if (flush) {
            playGen++; playQ.clear();
            try { if (track != null) { track.pause(); track.flush(); track.play(); } } catch (Exception ignored) {}
            synchronized (ttsPending) { ttsPending.clear(); }
        }
        synchronized (ttsPending) { ttsPending.put(id, text); }
        if (tts == null || !ttsReady) { if (ttsInitStatus != 99 && ttsInitStatus != TextToSpeech.SUCCESS) restartTts("engine was not running"); return; }   // plays when ready
        int r = TextToSpeech.ERROR;
        try { r = tts.speak(spokenName(text), flush ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, new Bundle(), id); } catch (Exception ignored) {}
        if (r != TextToSpeech.SUCCESS) restartTts("speak() refused by the engine");
    }

    static String ttsErrorName(int c) {
        switch (c) {
            case -1: return "generic error (-1)";
            case -2: return "synthesis error (-2)";
            case -3: return "invalid request (-3)";
            case -4: return "network error (-4)";
            case -5: return "network timeout (-5)";
            case -6: return "voice data not downloaded (-6)";
            case -7: return "output error (-7)";
            case -8: return "engine busy / service error (-8)";
            default: return "error " + c;
        }
    }

    static String recErrorName(int e) {
        switch (e) {
            case SpeechRecognizer.ERROR_NO_MATCH: return "nomatch";
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: return "timeout";
            case SpeechRecognizer.ERROR_NETWORK: case SpeechRecognizer.ERROR_NETWORK_TIMEOUT: return "network";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: return "permission";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: return "busy";
            case SpeechRecognizer.ERROR_AUDIO: return "audio (the microphone could not be opened)";
            case SpeechRecognizer.ERROR_SERVER: return "server error";
            case SpeechRecognizer.ERROR_CLIENT: return "client error (recognizer refused the call)";
            case 10: return "too many requests";
            case 11: return "recognizer disconnected";
            case 12: return "language not supported";
            case 13: return "language not available yet";
            case 14: return "cannot check support";
            case 15: return "cannot listen to the download";
            default: return "error" + e;
        }
    }

    private static boolean isProbe(Intent i) { return i != null && i.getBooleanExtra("rvlxnx_probe", false); }

    private void recordProbe(Intent i, String where) {
        try {
            long at = i.getLongExtra("session_at", 0);
            getSharedPreferences("excelsior", MODE_PRIVATE).edit().putLong("probeLandedAt", System.currentTimeMillis())
                    .putLong("probeSessionAt2", at).putString("probeLandedWhere", where).apply();
        } catch (Exception ignored) {}
    }

    private void recordAssist(Intent i) {
        try {
            String how = i.getBooleanExtra("assist", false) && i.hasExtra("session_at") ? "assist session (gesture or button)"
                    : Intent.ACTION_ASSIST.equals(i.getAction()) ? "ACTION_ASSIST" : Intent.ACTION_VOICE_COMMAND.equals(i.getAction()) ? "VOICE_COMMAND" : "assist";
            getSharedPreferences("excelsior", MODE_PRIVATE).edit().putLong("assistLaunchAt", System.currentTimeMillis()).putString("assistLaunchHow", how).apply();
        } catch (Exception ignored) {}
    }

    // ---- Self-update: her face/brain comes from the owner's GitHub; bundled copy is the fallback ----
    private static final String REMOTE = "https://raw.githubusercontent.com/wizlawz/rvlxnx/main/index.html";
    private static final String BASE = "file:///android_asset/";

    private String readAll(InputStream in) throws Exception {
        java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
        byte[] buf = new byte[16384]; int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        in.close();
        return b.toString("UTF-8");
    }

    /** Reads "const RVLXNX_BUILD=301;" from a page. Pages without it count as older than 3.01. */
    static int buildOf(String html) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("RVLXNX_BUILD\\s*=\\s*(\\d+)").matcher(html == null ? "" : html);
        return m.find() ? Integer.parseInt(m.group(1)) : 0;
    }

    private String injectKeys(String remote) {
        try {
            String local = readAll(getAssets().open("index.html"));
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("const BAKED_KEYS=\\{[^}]*\\};").matcher(local);
            if (m.find()) return remote.replaceFirst("const BAKED_KEYS=\\{[^}]*\\};", java.util.regex.Matcher.quoteReplacement(m.group()));
        } catch (Exception ignored) {}
        return remote;
    }

    private void showHtml(final String html) {
        ui.post(() -> { if (web != null) web.loadDataWithBaseURL(BASE, html, "text/html", "UTF-8", null); });
    }

    private void loadFace() {
        // 3.04: her page shows AT ONCE. The bundled page, or a cached GitHub copy that is the same build or newer, loads
        // immediately; the GitHub copy is fetched in the background and cached for the next start (only if its build is
        // this app's or newer). 3.03 waited for the network first (up to 3 s connect + 6 s read) behind a black screen.
        final java.io.File cache = new java.io.File(getFilesDir(), "face.html");
        int localBuild = 0; String cached = null;
        try { localBuild = buildOf(readAll(getAssets().open("index.html"))); } catch (Exception ignored) {}
        try { if (cache.exists()) { String c = readAll(new java.io.FileInputStream(cache)); if (buildOf(c) >= localBuild && c.contains("EXCELSIOR") && c.contains("Native")) cached = c; else cache.delete(); } } catch (Exception ignored) {}
        if (cached != null) showHtml(injectKeys(cached)); else web.loadUrl(BASE + "index.html");
        final int lb = localBuild;
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(REMOTE + "?t=" + System.currentTimeMillis()).openConnection();
                c.setConnectTimeout(5000); c.setReadTimeout(10000); c.setUseCaches(false);
                if (c.getResponseCode() == 200) {
                    String html = readAll(c.getInputStream());
                    // 3.01 self-heal kept: an older remote page must never override this build's own page.
                    if (html.contains("EXCELSIOR") && html.contains("Native") && html.length() > 20000 && buildOf(html) >= lb) writeAtomic(cache, html);
                }
            } catch (Exception ignored) {}
        }).start();
    }

    // ---- LIVE: real-time full-duplex voice (mic stream in, her voice stream out) ----
    private volatile boolean liveMicOn = false;
    private Thread micThread;
    private android.media.AudioTrack track;
    private final java.util.concurrent.LinkedBlockingQueue<byte[]> playQ = new java.util.concurrent.LinkedBlockingQueue<>();
    private Thread playThread;
    private volatile boolean playing = false;
    private volatile long playGen = 0;
    private int savedMode = -1;

    private static double rmsOf(byte[] b, int n) {
        long sum = 0; int cnt = n / 2;
        for (int i = 0; i + 1 < n; i += 2) { int v = (short) ((b[i] & 0xff) | (b[i + 1] << 8)); sum += (long) v * v; }
        return cnt > 0 ? Math.sqrt((double) sum / cnt) : 0;
    }

    private void audioRouteLive(boolean on) {
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
            if (on) { if (savedMode < 0) savedMode = am.getMode(); am.setMode(android.media.AudioManager.MODE_NORMAL); }
            else if (savedMode >= 0) { am.setMode(savedMode); savedMode = -1; }
        } catch (Exception ignored) {}
    }

    private void startLiveMic() {
        if (liveMicOn) return;
        if (!hasMic()) { if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC + 1); return; }
        if (recognizer != null) recognizer.cancel();
        bargeOn = false;
        synchronized (ttsPending) { ttsPending.clear(); }
        if (tts != null) tts.stop();
        audioRouteLive(true);
        liveMicOn = true;
        micThread = new Thread(() -> {
            int rate = 16000;
            int min = android.media.AudioRecord.getMinBufferSize(rate, android.media.AudioFormat.CHANNEL_IN_MONO, android.media.AudioFormat.ENCODING_PCM_16BIT);
            android.media.AudioRecord rec = null;
            try {
                android.media.AudioFormat fmt = new android.media.AudioFormat.Builder().setSampleRate(rate)
                        .setEncoding(android.media.AudioFormat.ENCODING_PCM_16BIT).setChannelMask(android.media.AudioFormat.CHANNEL_IN_MONO).build();
                android.media.AudioRecord.Builder rb = new android.media.AudioRecord.Builder()
                        .setAudioSource(android.media.MediaRecorder.AudioSource.VOICE_RECOGNITION)
                        .setAudioFormat(fmt).setBufferSizeInBytes(Math.max(min, 6400) * 2);
                if (Build.VERSION.SDK_INT >= 30) rb.setPrivacySensitive(false); // lets the screen recorder hear you too
                rec = rb.build();
                try { if (android.media.audiofx.AcousticEchoCanceler.isAvailable()) { android.media.audiofx.AcousticEchoCanceler e = android.media.audiofx.AcousticEchoCanceler.create(rec.getAudioSessionId()); if (e != null) e.setEnabled(true); } } catch (Exception ignored) {}
                try { if (android.media.audiofx.NoiseSuppressor.isAvailable()) { android.media.audiofx.NoiseSuppressor n = android.media.audiofx.NoiseSuppressor.create(rec.getAudioSessionId()); if (n != null) n.setEnabled(true); } } catch (Exception ignored) {}
                rec.startRecording();
                js("onLiveMic(true)");
                byte[] buf = new byte[3200]; // 100 ms
                while (liveMicOn) {
                    int n = 0;
                    while (n < buf.length && liveMicOn) { int r = rec.read(buf, n, buf.length - n); if (r <= 0) break; n += r; }
                    if (n <= 0) continue;
                    double rms = rmsOf(buf, n);
                    // amendment 5: tag speech vs room at intake; pass speech only. Room frames go out as silence.
                    boolean speech = gate.process(NoiseGate.toShorts(buf, n), n / 2, playing || ttsSpeaking());
                    if (!speech) java.util.Arrays.fill(buf, 0, n, (byte) 0);
                    String b64 = android.util.Base64.encodeToString(buf, 0, n, android.util.Base64.NO_WRAP);
                    js("onLiveIn('" + b64 + "'," + (int) rms + "," + speech + ")");
                }
            } catch (Exception e) {
                js("onLiveError(" + q("mic: " + e.getMessage()) + ")");
            } finally {
                try { if (rec != null) { rec.stop(); rec.release(); } } catch (Exception ignored) {}
                js("onLiveMic(false)");
            }
        });
        micThread.start();
        ensurePlayer();
    }

    private float maxRmsDb = -100f;

    private static android.media.AudioAttributes capturable() {
        android.media.AudioAttributes.Builder b = new android.media.AudioAttributes.Builder()
                .setUsage(android.media.AudioAttributes.USAGE_MEDIA).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH);
        if (Build.VERSION.SDK_INT >= 29) b.setAllowedCapturePolicy(android.media.AudioAttributes.ALLOW_CAPTURE_BY_ALL);
        return b.build();
    }

    private void ensurePlayer() {
        if (playThread != null) return;
        playThread = new Thread(() -> {
            int rate = 24000;
            int min = android.media.AudioTrack.getMinBufferSize(rate, android.media.AudioFormat.CHANNEL_OUT_MONO, android.media.AudioFormat.ENCODING_PCM_16BIT);
            track = new android.media.AudioTrack(
                    capturable(),
                    new android.media.AudioFormat.Builder().setSampleRate(rate).setEncoding(android.media.AudioFormat.ENCODING_PCM_16BIT)
                            .setChannelMask(android.media.AudioFormat.CHANNEL_OUT_MONO).build(),
                    Math.max(min, 9600) * 2, android.media.AudioTrack.MODE_STREAM, android.media.AudioManager.AUDIO_SESSION_ID_GENERATE);
            track.play();
            while (true) {
                try {
                    byte[] b = playQ.poll(250, java.util.concurrent.TimeUnit.MILLISECONDS);
                    if (b == null) { if (playing) { playing = false; js("onLivePlay(false)"); } continue; }
                    if (!playing) { playing = true; js("onLivePlay(true)"); }
                    long g = playGen;
                    for (int off = 0; off < b.length && g == playGen; off += 2400) {
                        int len = Math.min(2400, b.length - off);
                        js("onLiveOut(" + (int) rmsOf(java.util.Arrays.copyOfRange(b, off, off + len), len) + ")");
                        track.write(b, off, len);
                    }
                } catch (InterruptedException ie) { break; } catch (Exception ignored) {}
            }
        });
        playThread.start();
    }

    private void stopLive() {
        liveMicOn = false;
        playGen++; playQ.clear();
        try { if (track != null) { track.pause(); track.flush(); track.play(); } } catch (Exception ignored) {}
        audioRouteLive(false);
    }

    private void js(final String code) {
        ui.post(() -> { if (web != null) web.evaluateJavascript("try{" + code + "}catch(e){}", null); });
    }

    private static String q(String s) { return JSONObject.quote(s == null ? "" : s); }

    /** Amendment 2: the written form RVLXNX is always voiced as the one word Revelexnex. */
    static String spokenName(String t) {
        return t == null ? "" : t.replaceAll("(?i)\\bRVLXNX\\b", "Revelexnex").replaceAll("\\bREVELEXNEX\\b", "Revelexnex");
    }

    // ---- voice note: native recorder into the one chat box (pipeline intake) ----
    private volatile boolean noteOn = false;
    private void startNote() {
        if (noteOn) return;
        if (!hasMic()) { if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC + 3); return; }
        if (liveMicOn) stopLive();
        if (recognizer != null) recognizer.cancel();
        synchronized (ttsPending) { ttsPending.clear(); }
        if (tts != null) tts.stop();
        noteOn = true;
        new Thread(() -> {
            int rate = 16000; android.media.AudioRecord rec = null;
            java.io.ByteArrayOutputStream pcm = new java.io.ByteArrayOutputStream();
            try {
                int min = android.media.AudioRecord.getMinBufferSize(rate, android.media.AudioFormat.CHANNEL_IN_MONO, android.media.AudioFormat.ENCODING_PCM_16BIT);
                rec = new android.media.AudioRecord(android.media.MediaRecorder.AudioSource.VOICE_RECOGNITION, rate,
                        android.media.AudioFormat.CHANNEL_IN_MONO, android.media.AudioFormat.ENCODING_PCM_16BIT, Math.max(min, 6400) * 2);
                rec.startRecording();
                js("onNoteState(true)");
                byte[] buf = new byte[3200]; long maxBytes = rate * 2L * 120; // stated limit: 2 minutes per voice note
                while (noteOn && pcm.size() < maxBytes) { int r = rec.read(buf, 0, buf.length); if (r > 0) pcm.write(buf, 0, r); }
                boolean capped = pcm.size() >= maxBytes;
                byte[] d = pcm.toByteArray();
                java.io.ByteArrayOutputStream wav = new java.io.ByteArrayOutputStream();
                java.nio.ByteBuffer h = java.nio.ByteBuffer.allocate(44).order(java.nio.ByteOrder.LITTLE_ENDIAN);
                h.put("RIFF".getBytes()).putInt(36 + d.length).put("WAVEfmt ".getBytes()).putInt(16).putShort((short) 1).putShort((short) 1)
                        .putInt(rate).putInt(rate * 2).putShort((short) 2).putShort((short) 16).put("data".getBytes()).putInt(d.length);
                wav.write(h.array()); wav.write(d);
                js("onVoiceNote(" + q(android.util.Base64.encodeToString(wav.toByteArray(), android.util.Base64.NO_WRAP)) + "," + capped + ")");
            } catch (Exception e) {
                js("onStageFail('voice note'," + q(String.valueOf(e.getMessage())) + ")");
            } finally {
                noteOn = false;
                try { if (rec != null) { rec.stop(); rec.release(); } } catch (Exception ignored) {}
                js("onNoteState(false)");
            }
        }).start();
    }

    private static boolean isAssist(Intent i) {
        if (i == null) return false;
        String a = i.getAction();
        return i.getBooleanExtra("assist", false) || Intent.ACTION_ASSIST.equals(a) || ACTION_ASSIST_SELF.equals(a) || Intent.ACTION_VOICE_COMMAND.equals(a);
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (isProbe(i)) { recordProbe(i, "running window"); js("onAssistProbe()"); return; }
        if (isAssist(i)) { if (!i.getBooleanExtra("forwarded", false)) recordAssist(i); js("onAssist()"); }
    }

    // ---- 3.05 owner signing: the phone's own lock is asked for at most once per signing (never a loop) ----
    private static final int REQ_OWNER_CONFIRM = 378;
    private String ownerPendingId = null, ownerPendingText = null;
    private void ownerSignNow(final String id, final String challenge, final boolean mayAskLock) {
        new Thread(() -> {
            try {
                String sig = OwnerKey.sign(challenge);
                js("onOwnerSigned(" + q(id) + "," + q(sig) + ",'')");
            } catch (android.security.keystore.UserNotAuthenticatedException e) {
                if (!mayAskLock) { js("onOwnerSigned(" + q(id) + ",''," + q("the phone lock was not confirmed") + ")"); return; }
                ui.post(() -> {
                    try {
                        android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(KEYGUARD_SERVICE);
                        Intent i = km == null ? null : km.createConfirmDeviceCredentialIntent("RVLXNX owner key", "Unlock to sign this door's challenge. Nothing leaves the phone but the signature.");
                        if (i == null) { js("onOwnerSigned(" + q(id) + ",''," + q("this phone has no lock to confirm") + ")"); return; }
                        ownerPendingId = id; ownerPendingText = challenge;
                        startActivityForResult(i, REQ_OWNER_CONFIRM);
                    } catch (Exception x) { js("onOwnerSigned(" + q(id) + ",''," + q("phone lock prompt failed: " + x.getClass().getSimpleName()) + ")"); }
                });
            } catch (Exception e) {
                js("onOwnerSigned(" + q(id) + ",''," + q(String.valueOf(e.getMessage())) + ")");
            }
        }).start();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == REQ_OWNER_CONFIRM) {
            final String id = ownerPendingId, text = ownerPendingText; ownerPendingId = null; ownerPendingText = null;
            if (id == null) return;
            if (result == RESULT_OK) ownerSignNow(id, text, false);   // one retry after the lock, never another prompt
            else js("onOwnerSigned(" + q(id) + ",''," + q("the phone lock was cancelled") + ")");
            return;
        }
        if (code == REQ_FILE && fileCb != null) {
            Uri[] r = null;
            if (result == RESULT_OK && data != null && data.getData() != null) r = new Uri[]{data.getData()};
            fileCb.onReceiveValue(r); fileCb = null;
        }
    }

    private static void writeAtomic(java.io.File f, String text) throws Exception {
        java.io.File tmp = new java.io.File(f.getPath() + ".tmp");
        java.io.FileOutputStream o = new java.io.FileOutputStream(tmp); o.write(text.getBytes("UTF-8")); o.getFD().sync(); o.close();
        if (!tmp.renameTo(f)) { f.delete(); if (!tmp.renameTo(f)) throw new Exception("rename failed"); }
    }

    // ---- barge-in monitor (only while her TTS speaks; never during Live, which has its own) ----
    // 3.03: she learns her own echo in the first 600 ms of each armed stretch and only stops for a voice clearly louder
    // than that echo (3 frames in a row). One fireBarge() path serves a real voice and the self-check alike.
    private volatile boolean bargeOn = false;
    private Thread bargeThread;
    private volatile boolean bargeOpened = false;
    private volatile String bargeErr = "";
    private volatile int bargeFrames = 0, bargeFramesWhileSpeaking = 0, bargeLoudRuns = 0;
    private volatile double bargeMaxRms = 0, bargeEchoRef = 0;
    private volatile String bargeFiredBy = "";
    private volatile long bargeArmedAt = 0, bargeFiredAt = 0, bargeStopMs = -1;
    private volatile boolean bargeStillSpeaking = false;

    private void startBarge() {
        if (bargeOn || liveMicOn || noteOn || !hasMic()) return;
        bargeOn = true;
        bargeOpened = false; bargeErr = ""; bargeFrames = 0; bargeFramesWhileSpeaking = 0; bargeLoudRuns = 0;
        bargeMaxRms = 0; bargeEchoRef = 0; bargeArmedAt = System.currentTimeMillis();
        bargeThread = new Thread(() -> {
            android.media.AudioRecord rec = null;
            NoiseGate g = new NoiseGate(); g.setSensitivity(gate.getSensitivity());
            try {
                int rate = 16000, min = android.media.AudioRecord.getMinBufferSize(rate, android.media.AudioFormat.CHANNEL_IN_MONO, android.media.AudioFormat.ENCODING_PCM_16BIT);
                rec = new android.media.AudioRecord(android.media.MediaRecorder.AudioSource.VOICE_COMMUNICATION, rate,
                        android.media.AudioFormat.CHANNEL_IN_MONO, android.media.AudioFormat.ENCODING_PCM_16BIT, Math.max(min, 6400) * 2);
                if (rec.getState() != android.media.AudioRecord.STATE_INITIALIZED) throw new Exception("microphone could not be opened (AudioRecord not initialized)");
                try { if (android.media.audiofx.AcousticEchoCanceler.isAvailable()) { android.media.audiofx.AcousticEchoCanceler e = android.media.audiofx.AcousticEchoCanceler.create(rec.getAudioSessionId()); if (e != null) e.setEnabled(true); } } catch (Exception ignored) {}
                rec.startRecording();
                if (rec.getRecordingState() != android.media.AudioRecord.RECORDSTATE_RECORDING) throw new Exception("microphone is in use by another app");
                bargeOpened = true;
                byte[] buf = new byte[3200]; int warm = 0, loud = 0;
                while (bargeOn) {
                    int n = rec.read(buf, 0, buf.length); if (n <= 0) continue;
                    boolean herVoice = ttsSpeaking();
                    bargeFrames++; if (herVoice) bargeFramesWhileSpeaking++;
                    boolean speech = g.process(NoiseGate.toShorts(buf, n), n / 2, true);
                    double r = g.lastRms; if (r > bargeMaxRms) bargeMaxRms = r;
                    if (warm < 6) { warm++; if (herVoice && r > bargeEchoRef) bargeEchoRef = r; continue; } // learn her echo first
                    boolean louder = r > Math.max(g.lastThreshold, bargeEchoRef * 1.6);
                    // 3.04: follow her echo through the whole answer (a frame that isn't clearly louder is her, or the room)
                    if (herVoice && !louder) bargeEchoRef = Math.max(bargeEchoRef * 0.995, r);
                    loud = speech && louder ? loud + 1 : 0;
                    if (loud > bargeLoudRuns) bargeLoudRuns = loud;
                    if (loud >= 3) { bargeOn = false; fireBarge("voice"); }
                }
            } catch (Exception e) {
                bargeErr = String.valueOf(e.getMessage());
                js("onStageFail('barge-in'," + q(bargeErr) + ")");
            } finally {
                bargeOn = false;
                try { if (rec != null) { if (rec.getRecordingState() == android.media.AudioRecord.RECORDSTATE_RECORDING) rec.stop(); rec.release(); } } catch (Exception ignored) {}
            }
        });
        bargeThread.start();
    }

    /** The one interrupt path: stop her voice now, tell the page (which starts listening), and time it. */
    private void fireBarge(final String by) {
        bargeFiredBy = by; bargeFiredAt = System.currentTimeMillis();
        ui.post(() -> {
            long t0 = System.currentTimeMillis();
            bargeOn = false;
            synchronized (ttsPending) { ttsPending.clear(); }   // 3.04: nothing queued from the old answer plays after a stop
            if (tts != null) tts.stop();
            playGen++; playQ.clear();
            bargeStopMs = System.currentTimeMillis() - t0;
            bargeStillSpeaking = ttsSpeaking();
            js("onBargeIn(" + q(by) + ")");
        });
    }

    private void releaseBargeMic() {
        bargeOn = false;
        Thread t = bargeThread;
        if (t != null && t.isAlive() && t != Thread.currentThread()) { try { t.join(400); } catch (InterruptedException ignored) {} }
    }

    private boolean hasMic() {
        return Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    private void startListening() {
        if (!hasMic()) {
            if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
            return;
        }
        java.util.List<android.content.ComponentName> cands = RvlxnxRecognitionService.foreignRecognizers(this);
        if (cands.isEmpty() && !SpeechRecognizer.isRecognitionAvailable(this)) {
            lastListenError = "no speech recognizer on this phone";
            js("onListenError('norecognizer')");
            return;
        }
        if (ttsSpeaking()) { synchronized (ttsPending) { ttsPending.clear(); } tts.stop(); }
        if (liveMicOn) stopLive();
        releaseBargeMic();   // 3.03: the barge-in mic lets go before the recognizer opens
        if (recognizer == null) {
            // Use the phone's own recognizer explicitly, so when she is the default assistant it never loops into her own service.
            android.content.ComponentName cn = recCandidate < cands.size() ? cands.get(recCandidate) : null;
            recognizer = cn != null ? SpeechRecognizer.createSpeechRecognizer(this, cn) : SpeechRecognizer.createSpeechRecognizer(this);
            recComponent = cn != null ? cn.flattenToShortString() : "phone default";
            recReadySeen = false;
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle p) { recReadySeen = true; busyRetries = 0; js("onListenState('ready')"); }
                @Override public void onBeginningOfSpeech() { js("onListenState('hearing')"); }
                @Override public void onRmsChanged(float rms) { rmsSeen = true; if (rms > maxRmsDb) maxRmsDb = rms; js("onLevel(" + rms + ")"); }
                @Override public void onBufferReceived(byte[] b) {}
                @Override public void onEndOfSpeech() { js("onListenState('processing')"); }
                @Override public void onError(int error) {
                    String why = recErrorName(error);
                    lastListenError = why + " (code " + error + ", " + recComponent + ")";
                    // 3.03: a recognizer that refuses to bind is replaced by the next one on the phone, once per candidate.
                    if (!recReadySeen && (error == SpeechRecognizer.ERROR_CLIENT || error == 11 || error == SpeechRecognizer.ERROR_SERVER)) {
                        int n = RvlxnxRecognitionService.foreignRecognizers(MainActivity.this).size();
                        if (recCandidate < n) {
                            recCandidate++;
                            ui.post(() -> { try { if (recognizer != null) recognizer.destroy(); } catch (Exception ignored) {} recognizer = null; startListening(); });
                            return;
                        }
                    }
                    if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) {
                        // 3.03: busy is retried at most twice, with a fresh recognizer; never an endless loop.
                        if (busyRetries++ < 2) { ui.post(() -> { try { if (recognizer != null) recognizer.destroy(); } catch (Exception ignored) {} recognizer = null; }); }
                        else why = "busy (still busy after 2 retries)";
                    }
                    js("onListenError(" + q(why) + ")");
                }
                @Override public void onResults(Bundle results) {
                    ArrayList<String> r = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    float[] conf = results.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES);
                    String t = r != null && !r.isEmpty() ? r.get(0) : "";
                    float c = conf != null && conf.length > 0 ? conf[0] : -1f;
                    // amendment 5 (recognizer path): a quiet, low-confidence or one-letter result is the room, not the speaker.
                    // 3.03 fix: many recognizers report confidence 0.0 (= unknown) or send no level at all; 3.02 threw
                    // those real replies away as room noise and re-listened forever. Now only a known-low confidence on
                    // a short result, or a very quiet one-word result, counts as room.
                    int sens = gate.getSensitivity();
                    float minDb = 1.0f + (10 - sens) * 0.5f, minConf = 0.20f + (10 - sens) * 0.03f;
                    int words = t.trim().isEmpty() ? 0 : t.trim().split("\\s+").length;
                    boolean knownConf = c > 0f;
                    boolean room = t.trim().length() < 2
                            || (knownConf && c < minConf && words <= 2)
                            || (rmsSeen && maxRmsDb < minDb && words <= 1 && knownConf && c < 0.6f);
                    if (room) { js("onRoomNoise(" + q(t) + "," + c + "," + maxRmsDb + ")"); return; }
                    js("onHeard(" + q(t) + ")");
                }
                @Override public void onPartialResults(Bundle partial) {
                    ArrayList<String> r = partial.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (r != null && !r.isEmpty()) js("onPartial(" + q(r.get(0)) + ")");
                }
                @Override public void onEvent(int t, Bundle p) {}
            });
        }
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault().toLanguageTag());
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        // 3.04: end after 0.7 s of silence (3.03: 2.5 s, plus a 1.5 s minimum). Some recognizers ignore these; the page
        // also calls stopListening() 0.7 s after the last new word, which every recognizer honors.
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 700L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 500L);
        maxRmsDb = -100f; rmsSeen = false;
        try { recognizer.startListening(i); }
        catch (Exception e) { lastListenError = "startListening threw " + e.getClass().getSimpleName(); js("onListenError(" + q("client error (" + e.getClass().getSimpleName() + ")") + ")"); }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_MIC) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            js("onMicPermission(" + ok + ")");
            if (ok) startListening(); else js("onListenError('permission')");   // 3.03: never left stuck "listening"
        }
        if (code == REQ_MIC + 4) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            boolean askable = Build.VERSION.SDK_INT < 23 || shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO);
            js("onMicPermission(" + ok + ")");
            js("onSCMic(" + ok + "," + (res.length == 0) + "," + askable + ")");
        }
        if (code == REQ_MIC + 2 && pendingWebPerm != null) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            if (ok) pendingWebPerm.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else pendingWebPerm.deny();
            pendingWebPerm = null;
        }
        if (code == REQ_MIC + 3) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            js("onMicPermission(" + ok + ")");
            if (ok) startNote(); else js("onStageFail('voice note','microphone permission denied')");
        }
        if (code == REQ_MIC + 1) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            js("onMicPermission(" + ok + ")");
            if (ok) startLiveMic(); else js("onLiveError('microphone permission denied')");
        }
    }

    class Bridge {
        @JavascriptInterface public boolean isNative() { return true; }
        @JavascriptInterface public void pinToHome() { ui.post(MainActivity.this::pinToHome); }
        @JavascriptInterface public void checkForUpdate() { checkUpdate(true); }
        @JavascriptInterface public String appVersion() { return "3.09"; }
        @JavascriptInterface public int appBuild() { return 309; }   // 3.09 (3.08 answered 308; 3.07 answered 307; 3.06 answered 306; 3.05 answered 305; 3.04 answered 304; 3.03 answered 303; 3.01 and 3.02 both answered 301)

        // ---------------- 3.06 PLAIN LEDGER bridge ----------------
        /** The owner's TSV ledger as plain text in app storage: wwoss-ledger.tsv and a dated copy per day. Nothing is pruned. */
        @JavascriptInterface public void plainLedgerWrite(final String text) {
            new Thread(() -> {
                try {
                    java.io.File dir = new java.io.File(getFilesDir(), "wwoss"); if (!dir.exists()) dir.mkdirs();
                    String day = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new java.util.Date());
                    writeAtomic(new java.io.File(dir, "wwoss-ledger.tsv"), text);
                    writeAtomic(new java.io.File(dir, "wwoss-ledger-" + day + ".tsv"), text);
                    js("onPlainWritten(true," + q("files/wwoss/wwoss-ledger.tsv (+ wwoss-ledger-" + day + ".tsv), " + text.length() + " chars") + ")");
                } catch (Exception e) { js("onPlainWritten(false," + q(String.valueOf(e.getMessage())) + ")"); }
            }).start();
        }
        // ---------------- 3.05 OWNER KEY bridge ----------------
        /** Facts read from Android Keystore: enrolled, carrier (public half only), level, lock gate. Never the private key. */
        @JavascriptInterface public String ownerKeyStatus() { return OwnerKey.status(MainActivity.this).toString(); }
        /** First owner enrollment (the page shows it only behind MENU > OWNER KEY). Answers onOwnerKey(id, json). */
        @JavascriptInterface public void ownerEnroll(final String id) {
            new Thread(() -> {
                try { js("onOwnerKey(" + q(id) + "," + q(OwnerKey.enroll(MainActivity.this).toString()) + ")"); }
                catch (Exception e) { js("onOwnerKey(" + q(id) + "," + q("{\"error\":" + q(String.valueOf(e.getMessage())) + "}") + ")"); }
            }).start();
        }
        /** Signs a door's challenge inside the hardware key. Answers onOwnerSigned(id, sigB64, why). */
        @JavascriptInterface public void ownerSign(final String id, final String challenge) { ui.post(() -> ownerSignNow(id, challenge, true)); }
        /** Plain-JDK verifier (OwnerVerify.java, the Java door's code): "ok" or the reason it failed. */
        @JavascriptInterface public String ownerVerify(final String carrier, final String challenge, final String sigB64) {
            String[] why = {""};
            return OwnerVerify.verify(carrier, challenge, sigB64, why) ? "ok" : why[0];
        }

        // ---------------- 3.03 self-check bridge: facts only, read from Android ----------------
        @JavascriptInterface public String deviceInfo() {
            JSONObject o = new JSONObject();
            try {
                o.put("manufacturer", Build.MANUFACTURER); o.put("model", Build.MODEL); o.put("device", Build.DEVICE);
                o.put("android", Build.VERSION.RELEASE); o.put("sdk", Build.VERSION.SDK_INT);
                if (Build.VERSION.SDK_INT >= 23) o.put("patch", Build.VERSION.SECURITY_PATCH);
                o.put("appVersion", "3.09"); o.put("versionCode", myVersion());
                try { if (Build.VERSION.SDK_INT >= 26) { android.content.pm.PackageInfo wv = WebView.getCurrentWebViewPackage(); if (wv != null) o.put("webview", wv.packageName + " " + wv.versionName); } } catch (Exception ignored) {}
            } catch (Exception ignored) {}
            return o.toString();
        }
        @JavascriptInterface public void requestMic() {
            ui.post(() -> {
                if (hasMic()) { js("onSCMic(true,false,true)"); return; }
                if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC + 4);
            });
        }
        @JavascriptInterface public String earsState() {
            JSONObject o = new JSONObject();
            try {
                o.put("permission", hasMic());
                o.put("recognitionAvailable", SpeechRecognizer.isRecognitionAvailable(MainActivity.this));
                org.json.JSONArray a = new org.json.JSONArray();
                for (android.content.ComponentName cn : RvlxnxRecognitionService.foreignRecognizers(MainActivity.this)) a.put(cn.flattenToShortString());
                o.put("recognizers", a); o.put("using", recComponent); o.put("lastError", lastListenError);
                o.put("readySeen", recReadySeen); o.put("peakLevelDb", maxRmsDb); o.put("levelReported", rmsSeen);
            } catch (Exception ignored) {}
            return o.toString();
        }
        @JavascriptInterface public String voiceState() {
            JSONObject o = new JSONObject();
            try {
                o.put("initStatus", ttsInitStatus == 99 ? "engine has not answered" : ttsInitStatus == TextToSpeech.SUCCESS ? "ready" : "failed (" + ttsInitStatus + ")");
                o.put("ready", ttsReady); o.put("language", ttsLangUsed);
                o.put("languageResult", ttsLangResult == 99 ? "n/a" : ttsLangResult == TextToSpeech.LANG_MISSING_DATA ? "missing voice data" : ttsLangResult == TextToSpeech.LANG_NOT_SUPPORTED ? "language not supported" : "ok (" + ttsLangResult + ")");
                o.put("lastError", lastTtsError);
                if (tts != null) {
                    o.put("engine", String.valueOf(tts.getDefaultEngine()));
                    org.json.JSONArray e = new org.json.JSONArray(); for (TextToSpeech.EngineInfo ei : tts.getEngines()) e.put(ei.name); o.put("engines", e);
                    try { Voice v = tts.getVoice(); if (v != null) { o.put("voice", v.getName()); o.put("voiceQuality", v.getQuality()); o.put("voiceNetwork", v.isNetworkConnectionRequired()); } } catch (Exception ignored) {}
                    o.put("voiceWhy", ttsVoiceWhy); o.put("restarts", ttsRestarts); o.put("rate", speechRate); o.put("pitch", speechPitch);
                    synchronized (ttsPending) { o.put("waitingLines", ttsPending.size()); }
                    try { o.put("voices", tts.getVoices() == null ? 0 : tts.getVoices().size()); } catch (Exception ignored) {}
                }
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
                o.put("mediaVolume", am.getStreamVolume(android.media.AudioManager.STREAM_MUSIC)); o.put("mediaVolumeMax", am.getStreamMaxVolume(android.media.AudioManager.STREAM_MUSIC));
            } catch (Exception ignored) {}
            return o.toString();
        }
        @JavascriptInterface public String bargeStats() {
            JSONObject o = new JSONObject();
            try {
                o.put("on", bargeOn); o.put("opened", bargeOpened); o.put("error", bargeErr);
                o.put("frames", bargeFrames); o.put("framesWhileSpeaking", bargeFramesWhileSpeaking);
                o.put("peakRms", (int) bargeMaxRms); o.put("echoRef", (int) bargeEchoRef); o.put("longestLoudRun", bargeLoudRuns);
                o.put("firedBy", bargeFiredBy); o.put("firedAt", bargeFiredAt); o.put("armedAt", bargeArmedAt);
                o.put("stopMs", bargeStopMs); o.put("stillSpeakingAfterStop", bargeStillSpeaking);
                o.put("speakingNow", ttsSpeaking());
            } catch (Exception ignored) {}
            return o.toString();
        }
        /** Self-check: trip the same interrupt path a real voice trips. */
        @JavascriptInterface public void selfCheckFireBarge() { fireBarge("self-check"); }
        @JavascriptInterface public void resetBargeStats() { bargeFiredBy = ""; bargeFiredAt = 0; bargeStopMs = -1; bargeStillSpeaking = false; }
        @JavascriptInterface public String assistantState() {
            JSONObject o = new JSONObject();
            try {
                SharedPreferences sp = getSharedPreferences("excelsior", MODE_PRIVATE);
                o.put("sdk", Build.VERSION.SDK_INT);
                if (Build.VERSION.SDK_INT >= 29) {
                    android.app.role.RoleManager rm = (android.app.role.RoleManager) getSystemService(Context.ROLE_SERVICE);
                    o.put("roleApi", true);
                    o.put("roleAvailable", rm != null && rm.isRoleAvailable(android.app.role.RoleManager.ROLE_ASSISTANT));
                    o.put("roleHeld", rm != null && rm.isRoleHeld(android.app.role.RoleManager.ROLE_ASSISTANT));
                } else o.put("roleApi", false);
                android.content.ComponentName vis = new android.content.ComponentName(MainActivity.this, RvlxnxVoiceInteractionService.class);
                boolean listed = false;
                for (android.content.pm.ResolveInfo r : getPackageManager().queryIntentServices(new Intent("android.service.voice.VoiceInteractionService").setPackage(getPackageName()), PackageManager.GET_META_DATA))
                    if (r.serviceInfo != null && r.serviceInfo.name.equals(vis.getClassName()) && "android.permission.BIND_VOICE_INTERACTION".equals(r.serviceInfo.permission) && r.serviceInfo.metaData != null && r.serviceInfo.metaData.containsKey("android.voice_interaction")) listed = true;
                o.put("candidateDeclared", listed);
                boolean active = false; try { active = android.service.voice.VoiceInteractionService.isActiveService(MainActivity.this, vis); } catch (Exception ignored) {}
                o.put("activeService", active);
                o.put("serviceBound", RvlxnxVoiceInteractionService.live != null);
                o.put("serviceReadyAt", sp.getLong("visReadyAt", 0));
                o.put("assistLaunchAt", sp.getLong("assistLaunchAt", 0)); o.put("assistLaunchHow", sp.getString("assistLaunchHow", ""));
                o.put("assistSessionAt", sp.getLong("assistSessionAt", 0));
                o.put("probeSessionAt", sp.getLong("probeSessionAt", 0)); o.put("probeLandedAt", sp.getLong("probeLandedAt", 0));
                o.put("probeLandedWhere", sp.getString("probeLandedWhere", "")); o.put("sessionLaunchHow", sp.getString("sessionLaunchHow", ""));
            } catch (Exception e) { try { o.put("error", e.getClass().getSimpleName() + ": " + e.getMessage()); } catch (Exception ignored) {} }
            return o.toString();
        }
        /** Self-check: ask Android to open her assist session (the assist gesture's road). "ok" or the reason. */
        @JavascriptInterface public String assistProbe() { return RvlxnxVoiceInteractionService.probe(); }
        @JavascriptInterface public boolean consumeAssist() { boolean a = pendingAssist; pendingAssist = false; return a; }
        @JavascriptInterface public void setMicGate(final int sens) {
            gate.setSensitivity(sens);
            getSharedPreferences("excelsior", MODE_PRIVATE).edit().putInt("micSens", gate.getSensitivity()).apply();
        }
        /** Voices installed on this phone, for her audition (she picks; the page seals the choice in her registry). */
        @JavascriptInterface public String voices() {
            org.json.JSONArray a = new org.json.JSONArray();
            try {
                if (ttsReady && tts.getVoices() != null) for (Voice v : tts.getVoices()) {
                    JSONObject o = new JSONObject();
                    o.put("name", v.getName()); o.put("locale", v.getLocale().toLanguageTag());
                    o.put("quality", v.getQuality()); o.put("network", v.isNetworkConnectionRequired());
                    o.put("notInstalled", v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
                    a.put(o);
                }
            } catch (Exception ignored) {}
            return a.toString();
        }
        @JavascriptInterface public boolean setVoiceName(final String name) {
            try {
                if (!ttsReady || tts.getVoices() == null) return false;
                for (Voice v : tts.getVoices()) if (v.getName().equals(name)) {
                    ui.post(() -> tts.setVoice(v));
                    getSharedPreferences("excelsior", MODE_PRIVATE).edit().putString("voiceName", name).apply();
                    return true;
                }
            } catch (Exception ignored) {}
            return false;
        }
        @JavascriptInterface public void copy(final String text) {
            ui.post(() -> {
                try {
                    android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                    cm.setPrimaryClip(android.content.ClipData.newPlainText("RVLXNX", text));
                    toast("Copied");
                } catch (Exception e) { js("onStageFail('copy'," + q(String.valueOf(e.getMessage())) + ")"); }
            });
        }
        @JavascriptInterface public void noteStart() { ui.post(MainActivity.this::startNote); }
        @JavascriptInterface public void noteStop() { noteOn = false; }
        @JavascriptInterface public boolean liveCapable() { return true; }
        @JavascriptInterface public void liveStart() { ui.post(MainActivity.this::startLiveMic); }
        @JavascriptInterface public void liveStop() { ui.post(MainActivity.this::stopLive); }
        @JavascriptInterface public void livePlay(final String b64) {
            // one speech channel: her live voice cuts any TTS still sounding
            try { if (ttsSpeaking()) { synchronized (ttsPending) { ttsPending.clear(); } tts.stop(); } ensurePlayer(); playQ.offer(android.util.Base64.decode(b64, android.util.Base64.DEFAULT)); } catch (Exception ignored) {}
        }
        @JavascriptInterface public void liveFlush() {
            playGen++; playQ.clear();
            try { if (track != null) { track.pause(); track.flush(); track.play(); } } catch (Exception ignored) {}
            if (playing) { playing = false; js("onLivePlay(false)"); }
        }


        @JavascriptInterface public void speak(final String text) { final String id = "ex" + System.currentTimeMillis(); ui.post(() -> sayLine(text, id, true)); }

        @JavascriptInterface public void stopSpeaking() { ui.post(() -> { bargeOn = false; synchronized (ttsPending) { ttsPending.clear(); } if (tts != null) tts.stop(); }); }
        /** One speech channel with ids, so the page always knows which sentence is sounding. Starts a new answer. */
        @JavascriptInterface public void speakId(final String text, final String id) { ui.post(() -> sayLine(text, id, true)); }
        /** 3.04: the next sentence of the same answer, queued behind the one playing (no gap, no round trip). */
        @JavascriptInterface public void speakQueue(final String text, final String id) { ui.post(() -> sayLine(text, id, false)); }
        /** 3.04: the page's stall watchdog asks for a rebuilt engine; waiting lines are spoken again. */
        @JavascriptInterface public void ttsRestart() { ui.post(() -> restartTts("page watchdog: the engine went quiet")); }
        /** Barge-in: while she speaks, a gated mic listens; a real voice stops her and she listens. */
        @JavascriptInterface public void bargeArm(final boolean on) { if (on) ui.post(MainActivity.this::startBarge); else bargeOn = false; }
        /** Lineage: JSONL copy of a ledger into app-private storage, plus a dated copy per day. Nothing is pruned. */
        @JavascriptInterface public void lineageWrite(final String name, final String jsonl, final String kept) {
            new Thread(() -> {
                try {
                    String n = name.replaceAll("[^a-z0-9._-]", "");
                    java.io.File dir = new java.io.File(getFilesDir(), "lineage"); if (!dir.exists()) dir.mkdirs();
                    String day = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new java.util.Date());
                    writeAtomic(new java.io.File(dir, n + ".jsonl"), jsonl);
                    writeAtomic(new java.io.File(dir, n + "-" + day + ".jsonl"), jsonl);
                    if (kept != null && !kept.isEmpty()) writeAtomic(new java.io.File(dir, n + "-kept.jsonl"), kept);
                    String[] all = dir.list(); int dated = 0; if (all != null) for (String f : all) if (f.startsWith(n + "-2")) dated++;
                    JSONObject o = new JSONObject();
                    o.put("files", new org.json.JSONArray().put(n + ".jsonl").put(n + "-" + day + ".jsonl"));
                    o.put("bytes", jsonl.length()); o.put("dated_copies", dated);
                    js("onLineage(" + q(name) + ",true," + q(o.toString()) + ")");
                } catch (Exception e) { js("onLineage(" + q(name) + ",false," + q(String.valueOf(e.getMessage())) + ")"); }
            }).start();
        }
        /** AETHER payload store: one file per fingerprint in app-private storage. Returns "ok" or the reason. */
        @JavascriptInterface public String payloadWrite(final String key, final String json) {
            try {
                java.io.File dir = new java.io.File(getFilesDir(), "aether-payloads"); if (!dir.exists()) dir.mkdirs();
                writeAtomic(new java.io.File(dir, key.replaceAll("[^A-Za-z0-9:._-]", "").replace(':', '_') + ".json"), json);
                return "ok";
            } catch (Exception e) { return "payload store failed: " + e.getMessage(); }
        }
        /** Streaming HTTP (server-sent events): each line goes to the page as it arrives, so she can speak sentence one first. */
        @JavascriptInterface public void httpStream(final String id, final String method, final String url, final String headersJson, final String body) {
            new Thread(() -> {
                int code = 0; HttpURLConnection c = null; StringBuilder err = new StringBuilder();
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setRequestMethod(method); c.setConnectTimeout(15000); c.setReadTimeout(60000);
                    JSONObject h = new JSONObject(headersJson == null || headersJson.isEmpty() ? "{}" : headersJson);
                    Iterator<String> it = h.keys(); while (it.hasNext()) { String k = it.next(); c.setRequestProperty(k, h.getString(k)); }
                    if (body != null && !body.isEmpty()) { c.setDoOutput(true); OutputStream os = c.getOutputStream(); os.write(body.getBytes("UTF-8")); os.close(); }
                    code = c.getResponseCode();
                    InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    if (is != null) {
                        BufferedReader br = new BufferedReader(new InputStreamReader(is, "UTF-8")); String line;
                        while ((line = br.readLine()) != null) { if (code >= 400) err.append(line); else js("onHttpLine(" + q(id) + "," + q(line) + ")"); }
                        br.close();
                    }
                } catch (Exception e) { err.append(e.getClass().getSimpleName()).append(": ").append(e.getMessage()); }
                finally { if (c != null) c.disconnect(); }
                js("onHttpEnd(" + q(id) + "," + code + "," + q(err.toString()) + ")");
            }).start();
        }

        @JavascriptInterface public void setVoice(final float rate, final float pitch) {
            final float r = Math.max(0.80f, Math.min(1.25f, rate)), p = Math.max(0.85f, Math.min(1.15f, pitch));   // 3.04: sane band
            ui.post(() -> { speechRate = r; speechPitch = p; if (tts != null) { tts.setSpeechRate(r); tts.setPitch(p); } });
        }

        @JavascriptInterface public void listen() { ui.post(MainActivity.this::startListening); }

        @JavascriptInterface public void cancelListening() { ui.post(() -> { if (recognizer != null) recognizer.cancel(); }); }
        @JavascriptInterface public void stopListening() { ui.post(() -> { if (recognizer != null) recognizer.stopListening(); }); }

        @JavascriptInterface public boolean micGranted() { return hasMic(); }

        @JavascriptInterface public void share(final String subject, final String text) {
            ui.post(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_SUBJECT, subject);
                i.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, subject));
            });
        }

        /** HTTP from native code: no browser CORS walls between her and her minds. */
        @JavascriptInterface public void http(final String id, final String method, final String url,
                                              final String headersJson, final String body) {
            new Thread(() -> {
                int code = 0; String out;
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setRequestMethod(method);
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(60000);
                    JSONObject h = new JSONObject(headersJson == null || headersJson.isEmpty() ? "{}" : headersJson);
                    Iterator<String> it = h.keys();
                    while (it.hasNext()) { String k = it.next(); c.setRequestProperty(k, h.getString(k)); }
                    if (body != null && !body.isEmpty()) {
                        c.setDoOutput(true);
                        OutputStream os = c.getOutputStream();
                        os.write(body.getBytes("UTF-8"));
                        os.close();
                    }
                    code = c.getResponseCode();
                    InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    StringBuilder sb = new StringBuilder();
                    if (is != null) {
                        BufferedReader br = new BufferedReader(new InputStreamReader(is, "UTF-8"));
                        char[] buf = new char[8192]; int n;
                        while ((n = br.read(buf)) > 0) sb.append(buf, 0, n);
                        br.close();
                    }
                    out = sb.toString();
                } catch (Exception e) {
                    out = e.getClass().getSimpleName() + ": " + e.getMessage();
                } finally {
                    if (c != null) c.disconnect();
                }
                js("onHttp(" + q(id) + "," + code + "," + q(out) + ")");
            }).start();
        }
    }


    // ---------- v2.91: home screen + self-update ----------
    static final String UPDATE_URL = "https://raw.githubusercontent.com/wizlawz/rvlxnx/main/version.json";
    static final String ACTION_INSTALL = "com.wizlawz.excelsior.INSTALL_STATUS";
    private boolean updating = false;

    private int myVersion() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
    }

    private void firstRunPin() {
        SharedPreferences sp = getSharedPreferences("excelsior", MODE_PRIVATE);
        if (sp.getBoolean("pinAsked", false) || Build.VERSION.SDK_INT < 26) return;
        sp.edit().putBoolean("pinAsked", true).apply();
        try {
            if (!getSystemService(ShortcutManager.class).isRequestPinShortcutSupported()) return;
        } catch (Exception e) { return; }
        new AlertDialog.Builder(this).setTitle("Put RVLXNX on your home screen?")
            .setMessage("One tap opens her from there.")
            .setPositiveButton("Add", (d, w) -> pinToHome())
            .setNegativeButton("Not now", null).show();
    }

    void pinToHome() {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            ShortcutManager sm = getSystemService(ShortcutManager.class);
            if (sm == null || !sm.isRequestPinShortcutSupported()) { toast("Long-press her icon in your app drawer, then drag her to the home screen."); return; }
            Intent launch = new Intent(Intent.ACTION_MAIN).setClassName(this, MainActivity.class.getName());
            launch.addCategory(Intent.CATEGORY_LAUNCHER);
            ShortcutInfo si = new ShortcutInfo.Builder(this, "excelsior-home").setShortLabel("RVLXNX")
                .setIcon(Icon.createWithResource(this, getResources().getIdentifier("ic_launcher","mipmap",getPackageName()))).setIntent(launch).build();
            sm.requestPinShortcut(si, null);
        } catch (Exception e) { toast("Long-press her icon in your app drawer, then drag her to the home screen."); }
    }

    private void toast(final String m) { ui.post(() -> Toast.makeText(this, m, Toast.LENGTH_LONG).show()); }

    private String fetchText(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u + (u.contains("?") ? "&" : "?") + "t=" + System.currentTimeMillis()).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(15000); c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
            BufferedReader br = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
            StringBuilder sb = new StringBuilder(); String line;
            while ((line = br.readLine()) != null) sb.append(line).append('\n');
            br.close(); return sb.toString();
        } finally { c.disconnect(); }
    }

    void checkUpdate() { checkUpdate(false); }

    void checkUpdate(final boolean manual) {
        new Thread(() -> {
            try {
                JSONObject o = new JSONObject(fetchText(UPDATE_URL));
                final int vc = o.getInt("versionCode");
                final String name = o.optString("versionName", "" + vc);
                final String apk = o.getString("apk");
                final String notes = o.optString("notes", "");
                if (vc > myVersion()) {
                    ui.post(() -> new AlertDialog.Builder(this).setTitle("RVLXNX " + name + " is ready")
                        .setMessage(notes.isEmpty() ? "Tap Update to install it over this one." : notes)
                        .setPositiveButton("Update", (d, w) -> startUpdate(apk))
                        .setNegativeButton("Later", null).show());
                } else if (manual) toast("You're on the newest RVLXNX.");
            } catch (Exception e) { if (manual) toast("Couldn't reach the update server."); }
        }).start();
    }

    private void startUpdate(final String apkUrl) {
        if (updating) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            toast("Allow RVLXNX to install updates, then come back and tap Update again.");
            try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (Exception e) {}
            return;
        }
        updating = true;
        toast("Downloading the update...");
        new Thread(() -> {
            PackageInstaller.Session session = null;
            try {
                PackageInstaller pi = getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                params.setAppPackageName(getPackageName());
                int sid = pi.createSession(params);
                session = pi.openSession(sid);
                HttpURLConnection c = (HttpURLConnection) new URL(apkUrl).openConnection();
                c.setConnectTimeout(15000); c.setReadTimeout(60000);
                if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
                long len = c.getContentLengthLong();
                InputStream in = c.getInputStream();
                OutputStream out = session.openWrite("excelsior.apk", 0, len > 0 ? len : -1);
                byte[] buf = new byte[65536]; int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                session.fsync(out); out.close(); in.close(); c.disconnect();
                Intent cb = new Intent(ACTION_INSTALL).setPackage(getPackageName());
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? 0x02000000 /* FLAG_MUTABLE */ : 0);
                PendingIntent pend = PendingIntent.getBroadcast(this, sid, cb, flags);
                session.commit(pend.getIntentSender());
                session.close();
            } catch (Exception e) {
                if (session != null) try { session.abandon(); } catch (Exception x) {}
                updating = false;
                toast("Update failed: " + e.getMessage());
            }
        }).start();
    }

    private final BroadcastReceiver installReceiver = new BroadcastReceiver() {
        @Override public void onReceive(Context ctx, Intent i) {
            int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -999);
            if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = (Intent) i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirm != null) { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(confirm); }
            } else if (st != PackageInstaller.STATUS_SUCCESS) {
                updating = false;
                toast("Update stopped: " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
            }
        }
    };

    @Override
    protected void onStart() {
        super.onStart();
        IntentFilter f = new IntentFilter(ACTION_INSTALL);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(installReceiver, f, 4 /* RECEIVER_NOT_EXPORTED */);
        else registerReceiver(installReceiver, f);
    }

    @Override
    protected void onStop() {
        try { unregisterReceiver(installReceiver); } catch (Exception e) {}
        super.onStop();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.goBack&&goBack())?'1':'0'", v -> { if (!"\"1\"".equals(v)) MainActivity.super.onBackPressed(); });
    }

    @Override
    protected void onPause() { super.onPause(); stopLive(); noteOn = false; bargeOn = false; js("onAppPause()"); }

    @Override
    protected void onResume() { super.onResume(); js("onAppResume()"); }

    @Override
    protected void onDestroy() {
        if (liveInstance == this) liveInstance = null;
        if (web == null) { super.onDestroy(); return; }   // 3.03: a probe copy closed before it built anything
        if (recognizer != null) recognizer.destroy();
        if (tts != null) { tts.stop(); tts.shutdown(); }
        super.onDestroy();
    }
}
