package com.wizlawz.excelsior;

/*
 * Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.01 (beta).
 * Built: 2026-12-18. Status: compiles and is declared in the manifest; untested on the phone.
 * Run: install RVLXNX-3.01.apk, then Settings > Apps > Default apps > Digital assistant app > RVLXNX Revelexnex.
 * Works with: Unified Bridge v0.5 header; Seed 3.01 spec. Questions or changes: bring them back to Hark.
 * Always in beta. Show the work.
 */

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.os.Bundle;
import android.os.RemoteException;
import android.speech.RecognitionListener;
import android.speech.RecognitionService;
import android.speech.SpeechRecognizer;
import java.util.List;

/**
 * Recognition service required for a digital-assistant app. When she is the default assistant, Android routes
 * speech recognition here; this service relays to the phone's own recognizer (Google's when present) so
 * recognition never loops back into itself. If no other recognizer exists, it fails with a stated error.
 */
public class RvlxnxRecognitionService extends RecognitionService {
    private SpeechRecognizer inner;

    /** The phone's own recognizer, never ours. Google first. */
    public static ComponentName foreignRecognizer(Context c) {
        try {
            List<ResolveInfo> l = c.getPackageManager().queryIntentServices(new Intent(RecognitionService.SERVICE_INTERFACE), 0);
            ComponentName best = null;
            for (ResolveInfo r : l) {
                if (r.serviceInfo == null || c.getPackageName().equals(r.serviceInfo.packageName)) continue;
                ComponentName cn = new ComponentName(r.serviceInfo.packageName, r.serviceInfo.name);
                if (r.serviceInfo.packageName.contains("google")) return cn;
                if (best == null) best = cn;
            }
            return best;
        } catch (Exception e) { return null; }
    }

    @Override protected void onStartListening(Intent intent, final Callback cb) {
        ComponentName cn = foreignRecognizer(this);
        if (cn == null) { try { cb.error(SpeechRecognizer.ERROR_CLIENT); } catch (RemoteException ignored) {} return; }
        if (inner != null) inner.destroy();
        inner = SpeechRecognizer.createSpeechRecognizer(this, cn);
        inner.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle p) { try { cb.readyForSpeech(p); } catch (RemoteException ignored) {} }
            @Override public void onBeginningOfSpeech() { try { cb.beginningOfSpeech(); } catch (RemoteException ignored) {} }
            @Override public void onRmsChanged(float v) { try { cb.rmsChanged(v); } catch (RemoteException ignored) {} }
            @Override public void onBufferReceived(byte[] b) { try { cb.bufferReceived(b); } catch (RemoteException ignored) {} }
            @Override public void onEndOfSpeech() { try { cb.endOfSpeech(); } catch (RemoteException ignored) {} }
            @Override public void onError(int e) { try { cb.error(e); } catch (RemoteException ignored) {} }
            @Override public void onResults(Bundle r) { try { cb.results(r); } catch (RemoteException ignored) {} }
            @Override public void onPartialResults(Bundle r) { try { cb.partialResults(r); } catch (RemoteException ignored) {} }
            @Override public void onEvent(int t, Bundle p) {}
        });
        inner.startListening(intent);
    }
    @Override protected void onCancel(Callback cb) { if (inner != null) inner.cancel(); }
    @Override protected void onStopListening(Callback cb) { if (inner != null) inner.stopListening(); }
    @Override public void onDestroy() { if (inner != null) inner.destroy(); super.onDestroy(); }
}
