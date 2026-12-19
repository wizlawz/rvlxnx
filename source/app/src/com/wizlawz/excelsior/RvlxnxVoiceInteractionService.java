package com.wizlawz.excelsior;

/*
 * Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.03 (beta).
 * Built: 2026-12-19. Status: compiles and is declared in the manifest; whether Android binds it is proven only by
 * the phone's Vitals self-check (ASSISTANT SEAT). Always in beta. Show the work.
 * Run: install RVLXNX-Revelexnex-INSTALL-ME.apk; Settings > Apps > Default apps > Digital assistant app > RVLXNX Revelexnex.
 * Works with: Unified Bridge v0.5 header; Seed 3.01 spec. Questions or changes: bring them back to Hark.
 * Amendments (amend, never erase): 2026-12-18 15:45 CST makes RVLXNX Revelexnex selectable as Digital assistant app.
 *  3.03: remembers when Android binds it (onReady) and lets the self-check open one assist session through the
 *  system (showSession), the same road the assist gesture takes, so the seat proves itself without coaching.
 */

import android.os.Bundle;
import android.service.voice.VoiceInteractionService;

public class RvlxnxVoiceInteractionService extends VoiceInteractionService {
    /** The bound instance while Android holds her as the active assistant; null otherwise. */
    static volatile RvlxnxVoiceInteractionService live;

    @Override public void onReady() {
        super.onReady();
        live = this;
        try { getSharedPreferences("excelsior", MODE_PRIVATE).edit().putLong("visReadyAt", System.currentTimeMillis()).apply(); } catch (Exception ignored) {}
    }

    @Override public void onShutdown() {
        if (live == this) live = null;
        super.onShutdown();
    }

    /** Self-check probe: ask Android to open her assist session. Returns "ok" or the reason it could not. */
    static String probe() {
        RvlxnxVoiceInteractionService s = live;
        if (s == null) return "assistant service is not bound by Android right now";
        try {
            Bundle b = new Bundle();
            b.putBoolean("rvlxnx_probe", true);
            b.putLong("rvlxnx_probe_at", System.currentTimeMillis());
            s.showSession(b, 0);
            return "ok";
        } catch (Exception e) { return "showSession refused: " + e.getClass().getSimpleName() + ": " + e.getMessage(); }
    }
}
