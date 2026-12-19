package com.wizlawz.excelsior;

/*
 * Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.01 (beta).
 * Built: 2026-12-18. Status: compiles and is declared in the manifest; untested on the phone.
 * Run: install RVLXNX-3.01.apk, then Settings > Apps > Default apps > Digital assistant app > RVLXNX Revelexnex.
 * Works with: Unified Bridge v0.5 header; Seed 3.01 spec. Questions or changes: bring them back to Hark.
 * Always in beta. Show the work.
 */

import android.os.Bundle;
import android.service.voice.VoiceInteractionSession;
import android.service.voice.VoiceInteractionSessionService;

public class RvlxnxSessionService extends VoiceInteractionSessionService {
    @Override public VoiceInteractionSession onNewSession(Bundle args) { return new RvlxnxSession(this); }
}
