package com.wizlawz.excelsior;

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
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private SpeechRecognizer recognizer;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private static final int REQ_MIC = 376;
    private float speechRate = 1.0f;
    private float speechPitch = 1.05f;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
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
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "Native");
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);
        loadFace();
        ui.postDelayed(this::firstRunPin, 4000);
        ui.postDelayed(this::checkUpdate, 2500);

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setLanguage(Locale.US);
                try { tts.setAudioAttributes(capturable()); } catch (Exception ignored) {}
                tts.setSpeechRate(speechRate);
                tts.setPitch(speechPitch);
                ttsReady = true;
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { js("onSpeakStart()"); }
                    @Override public void onDone(String id) { js("onSpeakEnd()"); }
                    @Override public void onError(String id) { js("onSpeakEnd()"); }
                    @Override public void onRangeStart(String id, int start, int end, int frame) { js("onWord(" + (end - start) + ")"); }
                });
                js("onVoiceReady(true)");
            } else {
                js("onVoiceReady(false)");
            }
        });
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
        new Thread(() -> {
            java.io.File cache = new java.io.File(getFilesDir(), "face.html");
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(REMOTE + "?t=" + System.currentTimeMillis()).openConnection();
                c.setConnectTimeout(5000); c.setReadTimeout(8000); c.setUseCaches(false);
                if (c.getResponseCode() == 200) {
                    String html = readAll(c.getInputStream());
                    if (html.contains("EXCELSIOR") && html.contains("Native") && html.length() > 20000) {
                        java.io.FileOutputStream o = new java.io.FileOutputStream(cache);
                        o.write(html.getBytes("UTF-8")); o.close();
                        showHtml(injectKeys(html));
                        return;
                    }
                }
            } catch (Exception ignored) {}
            // A stale cached face overrode newer bundled builds (2.93 reverted on launch). Bundled copy wins now.
            try { if (cache.exists()) cache.delete(); } catch (Exception ignored) {}
            ui.post(() -> { if (web != null) web.loadUrl(BASE + "index.html"); });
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
                    // while she is talking, drop faint residue (echo) so she does not interrupt herself
                    if (playing) {
                        double gate = Math.max(Math.max(1100, echoEma * 2.4), noiseFloor * 3.0);
                        if (rms >= gate) loudRun++; else { loudRun = 0; echoEma = echoEma * 0.8 + rms * 0.2; }
                        // only a real voice held ~300 ms can interrupt her; a fan or a bump cannot
                        if (loudRun < 3) java.util.Arrays.fill(buf, 0, n, (byte) 0);
                    } else {
                        echoEma = echoEma * 0.95; loudRun = 0;
                        noiseFloor = rms < noiseFloor ? noiseFloor * 0.9 + rms * 0.1 : noiseFloor * 0.995 + rms * 0.005;
                        if (rms < noiseFloor * 1.5) java.util.Arrays.fill(buf, 0, n, (byte) 0); // steady hum sent as silence
                    }
                    String b64 = android.util.Base64.encodeToString(buf, 0, n, android.util.Base64.NO_WRAP);
                    js("onLiveIn('" + b64 + "'," + (int) rms + ")");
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

    private double echoEma = 0;
    private volatile double noiseFloor = 300; private int loudRun = 0; // steady room noise (a fan) learned so it cannot cut her off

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

    private boolean hasMic() {
        return Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    private void startListening() {
        if (!hasMic()) {
            if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            js("onListenError('No speech recognition service on this phone. Install or enable the Google app.')");
            return;
        }
        if (tts != null && tts.isSpeaking()) tts.stop();
        if (recognizer == null) {
            recognizer = SpeechRecognizer.createSpeechRecognizer(this);
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle p) { js("onListenState('ready')"); }
                @Override public void onBeginningOfSpeech() { js("onListenState('hearing')"); }
                @Override public void onRmsChanged(float rms) { js("onLevel(" + rms + ")"); }
                @Override public void onBufferReceived(byte[] b) {}
                @Override public void onEndOfSpeech() { js("onListenState('processing')"); }
                @Override public void onError(int error) {
                    String why;
                    switch (error) {
                        case SpeechRecognizer.ERROR_NO_MATCH: why = "nomatch"; break;
                        case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: why = "timeout"; break;
                        case SpeechRecognizer.ERROR_NETWORK: case SpeechRecognizer.ERROR_NETWORK_TIMEOUT: why = "network"; break;
                        case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: why = "permission"; break;
                        case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: why = "busy"; break;
                        default: why = "error" + error;
                    }
                    js("onListenError(" + q(why) + ")");
                }
                @Override public void onResults(Bundle results) {
                    ArrayList<String> r = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    js("onHeard(" + q(r != null && !r.isEmpty() ? r.get(0) : "") + ")");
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
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 1500L);
        recognizer.startListening(i);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_MIC) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            js("onMicPermission(" + ok + ")");
            if (ok) startListening();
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
        @JavascriptInterface public String appVersion() { return "2.92"; }
        @JavascriptInterface public boolean liveCapable() { return true; }
        @JavascriptInterface public void liveStart() { ui.post(MainActivity.this::startLiveMic); }
        @JavascriptInterface public void liveStop() { ui.post(MainActivity.this::stopLive); }
        @JavascriptInterface public void livePlay(final String b64) {
            try { ensurePlayer(); playQ.offer(android.util.Base64.decode(b64, android.util.Base64.DEFAULT)); } catch (Exception ignored) {}
        }
        @JavascriptInterface public void liveFlush() {
            playGen++; playQ.clear();
            try { if (track != null) { track.pause(); track.flush(); track.play(); } } catch (Exception ignored) {}
            if (playing) { playing = false; js("onLivePlay(false)"); }
        }


        @JavascriptInterface public void speak(final String text) {
            ui.post(() -> {
                if (!ttsReady) { js("onSpeakEnd()"); return; }
                Bundle b = new Bundle();
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, b, "ex" + System.currentTimeMillis());
            });
        }

        @JavascriptInterface public void stopSpeaking() { ui.post(() -> { if (tts != null) tts.stop(); js("onSpeakEnd()"); }); }

        @JavascriptInterface public void setVoice(final float rate, final float pitch) {
            ui.post(() -> { speechRate = rate; speechPitch = pitch; if (tts != null) { tts.setSpeechRate(rate); tts.setPitch(pitch); } });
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
                } else if (manual) toast("You're on the newest Excelsior.");
            } catch (Exception e) { if (manual) toast("Couldn't reach the update server."); }
        }).start();
    }

    private void startUpdate(final String apkUrl) {
        if (updating) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            toast("Allow Excelsior to install updates, then come back and tap Update again.");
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
    protected void onPause() { super.onPause(); stopLive(); js("onAppPause()"); }

    @Override
    protected void onResume() { super.onResume(); js("onAppResume()"); }

    @Override
    protected void onDestroy() {
        if (recognizer != null) recognizer.destroy();
        if (tts != null) { tts.stop(); tts.shutdown(); }
        super.onDestroy();
    }
}
