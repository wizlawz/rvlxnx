package com.wizlawz.excelsior;

/*
 * Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.01 (beta).
 * Built: 2026-12-18. Status: compiles and is declared in the manifest; untested on the phone.
 * Run: install RVLXNX-3.01.apk, then Settings > Apps > Default apps > Digital assistant app > RVLXNX Revelexnex.
 * Works with: Unified Bridge v0.5 header; Seed 3.01 spec. Questions or changes: bring them back to Hark.
 * Always in beta. Show the work.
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
        Intent i = new Intent(getContext(), MainActivity.class)
                .setAction(MainActivity.ACTION_ASSIST_SELF)
                .putExtra("assist", true)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        try {
            if (Build.VERSION.SDK_INT >= 29) startAssistantActivity(i); else getContext().startActivity(i);
        } catch (Exception e) {
            try { getContext().startActivity(i); } catch (Exception ignored) {}
        }
        hide();
    }
}
