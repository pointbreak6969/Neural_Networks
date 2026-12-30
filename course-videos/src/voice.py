"""Narration through VoiceStudio: one WAV per line, checked against its own transcript,
joined per video, with a start and end time for every spoken word."""
import difflib, hashlib, json, os, re, subprocess, sys, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API, VOICE = "http://localhost:3900", os.environ.get("VOICE", "elizabeth")
GAP, LEAD, TAIL = 0.42, 0.25, 1.1
cache = os.path.join(ROOT, ".cache"); os.makedirs(cache, exist_ok=True)
run = lambda *a: subprocess.run(a, check=True, capture_output=True, text=True, encoding="utf8", shell=False).stdout
FF, FP = "ffmpeg", "ffprobe"
if os.name == "nt":
    import shutil; FF, FP = shutil.which("ffmpeg"), shutil.which("ffprobe")
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def say(n):
    if n < 20: return [ONES[n]]
    if n < 100: return [TENS[n // 10]] + ([ONES[n % 10]] if n % 10 else [])
    if n < 1000: return [ONES[n // 100], "hundred"] + (["and"] + say(n % 100) if n % 100 else [])
    return say(n // 1000) + ["thousand"] + (say(n % 1000) if n % 1000 else [])
def spoken(w):                              # "91%," -> ninety one percent
    m = re.fullmatch(r"([-−]?)([\d,]*\d)?(?:\.(\d+))?(%?)[.,!?:;]*", w)
    if not m or not (m[2] or m[3]): return [norm(w)]
    out = (["minus"] if m[1] else []) + say(int((m[2] or "0").replace(",", "")))
    if m[3]: out += ["point"] + [ONES[int(c)] for c in m[3]]
    return out + (["percent"] if m[4] else [])
def expand(words):                          # share a number's time between its spoken words
    out = []
    for w in words:
        q = spoken(w["word"].strip()); L = sum(len(x) + 1 for x in q); t = w["start"]
        for x in q:
            e = t + (w["end"] - w["start"]) * (len(x) + 1) / L
            out.append({"word": x, "start": t, "end": e}); t = e
    return out
pid = next(p["id"] for p in json.load(urllib.request.urlopen(API + "/profiles")) if p["name"] == VOICE)

def line(text):
    best = None
    for seed in (42, 7, 1234, 99):
        f = os.path.join(cache, hashlib.md5(f"{VOICE}|{seed}|{text}".encode()).hexdigest()[:16])
        if not os.path.exists(f + ".json"):
            run("curl", "-sf", "-X", "POST", API + "/generate", "--form-string", "text=" + text,
                "-F", "profile_id=" + pid, "-F", f"seed={seed}", "-F", "language=en", "-o", f + ".raw.wav")
            cut = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03"
            run(FF, "-v", "error", "-y", "-i", f + ".raw.wav", "-af", f"{cut},areverse,{cut},areverse,apad=pad_dur=0.05",
                "-ar", "48000", "-ac", "1", f + ".wav")
            t = json.loads(run("curl", "-sf", "-X", "POST", API + "/v1/audio/transcriptions", "-F", f"file=@{f}.wav",
                "-F", "model=whisper-1", "-F", "response_format=verbose_json", "-F", "timestamp_granularities[]=word"))
            json.dump(t, open(f + ".json", "w"))
        t = json.load(open(f + ".json"))
        t["words"] = expand(t["words"])
        a, b = [norm(w) for w in text.split()], [w["word"] for w in t["words"]]
        r = difflib.SequenceMatcher(None, "".join(a), "".join(b)).ratio()
        if best is None or r > best[0]: best = (r, f, t, a, b, seed)
        if r > 0.93: break
    return best

def times(best, dur):
    _, _, t, a, b, _ = best
    st, en = [None] * len(a), [None] * len(a)
    for m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(m.size):
            st[m.a + k], en[m.a + k] = t["words"][m.b + k]["start"], t["words"][m.b + k]["end"]
    i = 0
    while i < len(a):                       # numbers and odd words: share the gap by length
        if st[i] is not None: i += 1; continue
        j = i
        while j < len(a) and st[j] is None: j += 1
        s, e = (en[i - 1] if i else 0.0), (st[j] if j < len(a) else dur)
        span, tot = e - s, sum(len(w) + 1 for w in a[i:j])
        for k in range(i, j):
            st[k] = s; s += span * (len(a[k]) + 1) / tot; en[k] = s
        i = j
    return st, en

data = json.loads(run("node", os.path.join(ROOT, "src", "lines.mjs"), "dump"))
for vid in (sys.argv[1:] or data):
    t, parts, out = LEAD, [], {}
    for ln in data[vid]:
        b = line(" ".join(ln["words"]))
        dur = float(run(FP, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", b[1] + ".wav"))
        st, en = times(b, dur)
        out[ln["key"]] = {"start": round(t, 3), "end": round(t + dur, 3),
            "words": [[w, round(t + s, 3), round(t + e, 3)] for w, s, e in zip(ln["words"], st, en)]}
        flag = "" if b[0] > 0.93 else "   <<< heard: " + b[2]["text"]
        print(f"{vid}/{ln['key']} {dur:.1f}s match {b[0]:.2f} seed {b[5]}{flag}", flush=True)
        parts.append((t, b[1] + ".wav")); t += dur + GAP
    total = round(t - GAP + TAIL, 2)
    d = os.path.join(ROOT, "videos", vid, "assets", "voice"); os.makedirs(d, exist_ok=True)
    inp = [x for _, f in parts for x in ("-i", f)]
    fc = ";".join(f"[{i}]adelay={int(s*1000)}[a{i}]" for i, (s, _) in enumerate(parts))
    fc += ";" + "".join(f"[a{i}]" for i in range(len(parts))) + f"amix={len(parts)}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur={total}"
    run(FF, "-v", "error", "-y", *inp, "-filter_complex", fc, "-ar", "48000", "-ac", "1", os.path.join(d, "voice.wav"))
    json.dump({"duration": total, "lines": out}, open(os.path.join(ROOT, "videos", vid, "timing.json"), "w"), indent=1)
    print("==", vid, total, flush=True)
