#!/usr/bin/env bash
# Built by Hark, for Lighthouse (Wizlawz). RVLXNX 3.01 secret scan. Prints file:pattern hits only, never the secret.
# Usage: secret-scan.sh <paths...>
pat='AIza[0-9A-Za-z_-]{30,}|AQ\.[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9]{20,}|sk-or-v1-[a-f0-9]{20,}|ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|xox[abp]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY|BAKED_KEYS=\{[^}]+\}|ks-pass pass:|storepass|keypass'
hits=0
self="$(basename "$0")"
while IFS= read -r -d '' f; do
  [ "$(basename "$f")" = "$self" ] && continue   # the scanner's own pattern list is not a secret
  case "$f" in *.jks|*.keystore) echo "KEYSTORE FILE PRESENT: $f"; hits=$((hits+1)); continue;; esac
  if unzip -l "$f" >/dev/null 2>&1 && [[ "$f" == *.apk || "$f" == *.zip ]]; then
    tmp=$(mktemp -d); unzip -q -o "$f" -d "$tmp" 2>/dev/null
    while IFS= read -r line; do echo "HIT in $f -> ${line%%:*} (pattern ${line##*:})"; hits=$((hits+1)); done < <(grep -rEaoH --exclude="$self" "$pat" "$tmp" 2>/dev/null | sed -E 's/(:.{0,12}).*/\1…/' )
    find "$tmp" \( -name '*.jks' -o -name '*.keystore' \) | while read k; do echo "KEYSTORE inside $f: $k"; done
    rm -rf "$tmp"
  else
    n=$(grep -Eaoc "$pat" "$f" 2>/dev/null || true); [ "${n:-0}" -gt 0 ] && { echo "HIT in $f ($n)"; hits=$((hits+n)); }
  fi
done < <(find "$@" -type f -print0)
echo "SECRET_SCAN_HITS=$hits"
