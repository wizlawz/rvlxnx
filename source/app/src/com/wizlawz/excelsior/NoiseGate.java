package com.wizlawz.excelsior;

/*
 * Built by Hark, for Lighthouse (Wizlawz). Project: RVLXNX Excelsior build 3.01 (beta).
 * Built: 2026-12-18. Status: built and unit-tested in the sandbox on synthetic audio; untested on the phone.
 * Run: part of the app (install RVLXNX-3.01.apk). Works with: Unified Bridge v0.5 header; Seed 3.01 spec.
 * Questions or changes: bring them back to Hark. Always in beta. Show the work.
 *
 * Amendment 5: microphone intake gating. Hear the speaker, not the house.
 * Pure Java (no Android classes) so it can be tested off the phone.
 * Each 100 ms frame of 16 kHz mono PCM is tagged SPEECH or ROOM; only speech passes.
 *  - band-pass ~150 Hz..4 kHz removes rumble/hum and hiss before measuring
 *  - adaptive room floor learned from frames tagged ROOM
 *  - threshold = max(absolute minimum, floor x ratio); ratio and minimum come from sensitivity 1..10
 *  - zero-crossing rate rejects broadband hiss (fans, AC) and steady hum
 *  - attack: 2 speech-like frames (200 ms) to open; hang: 6 frames (600 ms) before closing
 *  - while her own voice plays, threshold doubles and attack is 3 frames (so echo cannot cut her off)
 */
public final class NoiseGate {
    private int sensitivity = 5;          // 1 = least sensitive (loud rooms) .. 10 = most sensitive
    private double floor = 300;           // learned room level (band-passed RMS)
    private int run = 0, hang = 0;
    private boolean open = false;
    private double hpPrevIn = 0, hpPrevOut = 0, lpPrev = 0;
    public double lastRms, lastZcr, lastThreshold;
    public boolean lastSpeechLike;

    public void setSensitivity(int s) { sensitivity = Math.max(1, Math.min(10, s)); }
    public int getSensitivity() { return sensitivity; }
    public double getFloor() { return floor; }

    /** @return true if this frame is passed as speech; false means it is room and should be sent as silence. */
    public boolean process(short[] s, int n, boolean herPlaying) {
        if (n <= 0) return false;
        double sum = 0; int zc = 0; double prev = 0;
        for (int i = 0; i < n; i++) {
            double x = s[i];
            double hp = 0.94 * (hpPrevOut + x - hpPrevIn);      // ~150 Hz high-pass @16k
            hpPrevIn = x; hpPrevOut = hp;
            double lp = lpPrev + 0.6 * (hp - lpPrev);           // ~4 kHz low-pass @16k
            lpPrev = lp;
            sum += lp * lp;
            if (i > 0 && ((lp >= 0) != (prev >= 0))) zc++;
            prev = lp;
        }
        double rms = Math.sqrt(sum / n);
        double zcr = (double) zc / n;
        double ratio = 1.6 + (10 - sensitivity) * 0.35;
        double minAbs = 250 + (10 - sensitivity) * 60;
        double thr = Math.max(minAbs, floor * ratio);
        if (herPlaying) thr *= 2.0;
        boolean speechLike = rms >= thr && zcr >= 0.01 && zcr <= 0.30;
        boolean voicedBand = zcr >= 0.01 && zcr <= 0.30;
        if (!speechLike && voicedBand) {
            // learn the room from frames that sound like the voice band but are too quiet: fall fast, rise slowly.
            // Hum (zcr too low) and hiss (zcr too high) are already rejected by shape, so they do not raise the bar for speech.
            floor = rms < floor ? floor * 0.85 + rms * 0.15 : floor * 0.97 + rms * 0.03;
            if (floor < 30) floor = 30;
        }
        int attack = herPlaying ? 3 : 2;
        if (speechLike) { run++; if (run >= attack) { open = true; hang = 6; } }
        else { run = 0; if (open && --hang <= 0) open = false; }
        lastRms = rms; lastZcr = zcr; lastThreshold = thr; lastSpeechLike = speechLike;
        return open;
    }

    public static short[] toShorts(byte[] b, int n) {
        short[] out = new short[n / 2];
        for (int i = 0; i + 1 < n; i += 2) out[i / 2] = (short) ((b[i] & 0xff) | (b[i + 1] << 8));
        return out;
    }
}
