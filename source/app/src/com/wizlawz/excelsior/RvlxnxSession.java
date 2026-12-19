package com.wizlawz.excelsior;

/*
 * Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.03 (beta).
 * Built: 2026-12-19. Status: compiles; the assist launch is proven only by the phone's Vitals self-check.
 * Run: install RVLXNX-Revelexnex-INSTALL-ME.apk, then Settings > Apps > Default apps > Digital assistant app > RVLXNX Revelexnex.
 * Works with: Unified Bridge v0.5 header; Seed 3.01 spec. Questions or changes: bring them back to Hark.
 * Always in beta. Show the work.
 * 3.03: every session open is recorded (time and whether it was a self-check probe), so the self-check can tell
 * "Android opened her assist session" from "nothing happened". A probe opens her without starting to listen.
 */

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.service.voice.VoiceInteractionSession;

/** Assist gesture / long-press: open her one window (one voice, one thread) and start listening. */
public class RvlxnxSession extends VoiceInteractionSession {
    public RvlxnxSession(Context c) { super(c); }

    @Override public void onShow(Bundle args, int showFlags) {
        super.onShow(args, showFlags);
        boolean probe = args != null && args.getBoolean("rvlxnx_probe", false);
        long now = System.currentTimeMillis();
        try {
            getContext().getSharedPreferences("excelsior", Context.MODE_PRIVATE).edit()
                    .putLong(probe ? "probeSessionAt" : "assistSessionAt", now).apply();
        } catch (Exception ignored) {}
        Intent i = new Intent(getContext(), MainActivity.class)
                .setAction(MainActivity.ACTION_ASSIST_SELF)
                .putExtra("assist", !probe)
                .putExtra("rvlxnx_probe", probe)
                .putExtra("session_at", now)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        String how = "startAssistantActivity";
        try {
            if (Build.VERSION.SDK_INT >= 29) startAssistantActivity(i); else { how = "startActivity"; getContext().startActivity(i); }
        } catch (Exception e) {
            how = "startActivity (fallback after " + e.getClass().getSimpleName() + ")";
            try { getContext().startActivity(i); } catch (Exception e2) { how = "could not start her: " + e2.getClass().getSimpleName(); }
        }
        try { getContext().getSharedPreferences("excelsior", Context.MODE_PRIVATE).edit().putString("sessionLaunchHow", how).apply(); } catch (Exception ignored) {}
        hide();
    }
}
