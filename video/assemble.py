#!/usr/bin/env python3
"""Assemble the final video.

Inputs (all in video/build/): durations.json, narration.json, audio/<scene>.wav, rec/frames.json,
rec/scenes.json, manim/<Name>.mp4 (optional per scene, see shots.json "manim").
Outputs: build/misstep-demo.mp4, build/misstep-demo.srt (+ captions.ass).

Order of work: per-scene video segments (screencast frames -> constant 30 fps, or the Manim clip),
narration track placed at the segment starts and loudness-normalized (two-pass loudnorm, -16 LUFS),
burned-in captions (ASS) generated from the narration, final H.264 + AAC encode.
"""
import json, os, subprocess, sys, textwrap
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
BUILD = HERE / "build"
SEG = Path("/var/tmp/misstep-video/segments")
MAX_TOTAL = 175.0   # GenHacks hard limit is 3:00; aim for 2:50 or less
FPS = 30
W, H = 1920, 1080
PAPER_HEX = "0xf4eedf"
FADE = 0.3
OUT_NAME = os.environ.get("OUT_NAME", "misstep-demo")   # e.g. OUT_NAME=misstep-demo-v2 keeps the previous cut untouched
# JPEG screencast frames are full-range BT.601; everything in the output is limited-range BT.709 (mixing ranges in one
# concat makes some scenes look washed out or dark).
TO_TV_FROM_JPEG = "scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=lanczos,format=yuv420p"
TAGS = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
SR = 24000


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode:
        print(r.stderr[-1500:])
        raise SystemExit(f"command failed: {' '.join(map(str, cmd[:4]))}")
    return r


def probe_dur(p):
    return float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]).stdout.strip())


def fmt_srt(t):
    ms = int(round(t * 1000))
    return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"


def fmt_ass(t):
    cs = int(round(t * 100))
    return f"{cs//360000}:{cs//6000%60:02d}:{cs//100%60:02d}.{cs%100:02d}"


def make_chunks(text, width=42):
    """Split narration into caption chunks of at most 2 lines of ~width characters, never crossing a sentence."""
    import re
    chunks = []
    for sent in [s for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s]:
        lines = textwrap.wrap(sent, width=width, break_long_words=False)
        # balance: if the sentence fits 2 lines, make the lines even
        if 1 < len(lines) <= 2:
            lines = textwrap.wrap(sent, width=max(width // 2 + 2, -(-len(sent) // 2) + 4), break_long_words=False)
            if len(lines) > 2:
                lines = textwrap.wrap(sent, width=width, break_long_words=False)
        for i in range(0, len(lines), 2):
            chunks.append(lines[i:i + 2])
    return chunks


NL = "\\N"   # ASS hard line break


def main():
    shots = json.loads((HERE / "shots.json").read_text())
    dur = json.loads((BUILD / "durations.json").read_text())
    narr = json.loads((BUILD / "narration.json").read_text())
    rec_dir = BUILD / "rec"
    frames_meta = json.loads((rec_dir / "frames.json").read_text()) if (rec_dir / "frames.json").exists() else None
    rec = {s["id"]: s for s in json.loads((rec_dir / "scenes.json").read_text())} if frames_meta else {}
    frames = sorted(frames_meta["frames"], key=lambda f: f["ts"]) if frames_meta else []
    fdir = Path(frames_meta["dir"]) if frames_meta else None
    SEG.mkdir(parents=True, exist_ok=True)
    for old in SEG.glob("*"):
        old.unlink()

    segs = []   # dicts: id, path, dur, audio_off
    for i, sc in enumerate(shots["scenes"]):
        sid = sc["id"]
        out = SEG / f"{i:02d}_{sid}.mp4"
        clip = BUILD / "manim" / f"{sc.get('manim', '_')}.mp4"
        if sc.get("manim") and clip.exists():
            vf = f"fps={FPS},scale={W}:{H}:flags=lanczos"
            d = probe_dur(clip)
            if i > 0:
                vf += f",fade=t=in:st=0:d={FADE}:color={PAPER_HEX}"
            if i < len(shots["scenes"]) - 1:
                vf += f",fade=t=out:st={d - FADE:.3f}:d={FADE}:color={PAPER_HEX}"
            run(["ffmpeg", "-y", "-v", "error", "-threads", "2", "-i", clip, "-vf", vf + ",format=yuv420p", "-an",
                 *TAGS, "-c:v", "libx264", "-crf", "12", "-preset", "veryfast", str(out)])
            segs.append({"id": sid, "path": out, "audio_off": sc.get("audio_delay_s", 0.3), "src": "manim"})
        elif sid in rec:
            r = rec[sid]
            s, e = r["start"], r["end"]
            idx = [k for k, f in enumerate(frames) if f["ts"] <= s]
            first = idx[-1] if idx else 0
            items = []
            for k in range(first, len(frames)):
                if frames[k]["ts"] >= e:
                    break
                a = max(frames[k]["ts"], s)
                b = min(frames[k + 1]["ts"] if k + 1 < len(frames) else e, e)
                if b - a > 1e-4:
                    items.append((frames[k]["f"], b - a))
            lst = SEG / f"{i:02d}_{sid}.ffconcat"
            body = "ffconcat version 1.0\n" + "".join(f"file '{fdir / f}'\nduration {d:.6f}\n" for f, d in items)
            body += f"file '{fdir / items[-1][0]}'\n"
            lst.write_text(body)
            # app frames are 1920x918: pad to 1080p with the page background so the caption band is free
            vf = f"fps={FPS},scale={W}:-2:flags=lanczos"
            if sc["kind"] == "app":
                from PIL import Image
                px = Image.open(fdir / items[0][0]).convert("RGB")
                col = "0x%02x%02x%02x" % px.getpixel((4, px.height - 3))
                vf += f",pad={W}:{H}:0:0:color={col}"
            else:
                vf += f",scale={W}:{H}"
            prev_kind = shots["scenes"][i - 1]["kind"] if i > 0 else None
            next_kind = shots["scenes"][i + 1]["kind"] if i + 1 < len(shots["scenes"]) else None
            d = e - s
            if prev_kind != sc["kind"] and i > 0:
                vf += f",fade=t=in:st=0:d={FADE}:color={PAPER_HEX}"
            if next_kind and next_kind != sc["kind"]:
                vf += f",fade=t=out:st={d - FADE:.3f}:d={FADE}:color={PAPER_HEX}"
            run(["ffmpeg", "-y", "-v", "error", "-threads", "2", "-f", "concat", "-safe", "0", "-i", str(lst),
                 "-vf", vf + "," + TO_TV_FROM_JPEG, "-t", f"{d:.4f}", "-an",
                 *TAGS, "-c:v", "libx264", "-crf", "12", "-preset", "veryfast", str(out)])
            segs.append({"id": sid, "path": out, "audio_off": r["audio_start"] - r["start"], "src": "rec"})
        else:
            print(f"WARNING: no video for scene {sid} (no manim clip, not recorded); skipped")
            continue
        segs[-1]["dur"] = probe_dur(out)
        print(f"segment {sid}: {segs[-1]['dur']:.2f}s ({segs[-1]['src']})", flush=True)

    # timeline in the output video
    t = 0.0
    for s in segs:
        s["t0"] = t
        t += s["dur"]
    total = t
    print(f"total video {total:.2f}s")

    # ---- narration track
    n = int((total + 2) * SR)
    mix = np.zeros(n, dtype=np.float32)
    for s in segs:
        data, sr = sf.read(BUILD / "audio" / f"{s['id']}.wav", dtype="float32")
        if data.ndim > 1:
            data = data.mean(axis=1)
        assert sr == SR, sr
        o = int((s["t0"] + s["audio_off"]) * SR)
        mix[o:o + len(data)] += data[: max(0, n - o)]
        s["a0"] = s["t0"] + s["audio_off"]
        s["a1"] = s["a0"] + len(data) / SR
        if s["a1"] > s["t0"] + s["dur"] + 0.05:
            print(f"WARNING: narration of {s['id']} runs {s['a1'] - s['t0'] - s['dur']:.2f}s past its segment")
    raw = BUILD / "narration_raw.wav"
    sf.write(raw, mix[: int(total * SR) + SR // 2], SR)
    ln = "loudnorm=I=-16:TP=-1.5:LRA=11"
    p1 = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(raw), "-af", ln + ":print_format=json", "-f", "null", "-"])
    j = json.loads(p1.stderr[p1.stderr.rfind("{"):p1.stderr.rfind("}") + 1])
    ln2 = (f"{ln}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
           f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
    norm = BUILD / "narration.wav"
    run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", ln2, "-ar", "48000", "-ac", "2", str(norm)])
    print(f"narration loudness before: {j['input_i']} LUFS, normalized to -16")

    # ---- captions
    events = []
    for s in segs:
        chunks = make_chunks(narr[s["id"]])
        wts = [sum(len(l) for l in c) + 10 for c in chunks]   # +10: a little pause weight per chunk
        span = s["a1"] - s["a0"]
        c0 = s["a0"]
        for c, w in zip(chunks, wts):
            d = span * w / sum(wts)
            events.append((c0, c0 + d - 0.05, c))
            c0 += d
    srt = "".join(f"{i+1}\n{fmt_srt(a)} --> {fmt_srt(b)}\n" + "\n".join(c) + "\n\n" for i, (a, b, c) in enumerate(events))
    (BUILD / f"{OUT_NAME}.srt").write_text(srt)
    ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Cap,Liberation Sans,40,&H00FFFFFF,&H00FFFFFF,&H33141414,&H00000000,0,0,0,0,100,100,0,0,3,14,0,2,60,60,34,1

[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
""" + "".join(f"Dialogue: 0,{fmt_ass(a)},{fmt_ass(b)},Cap,,0,0,0,,{NL.join(c)}\n" for a, b, c in events)
    (BUILD / "captions.ass").write_text(ass)

    # ---- final encode
    lst = SEG / "all.txt"
    lst.write_text("".join(f"file '{s['path']}'\n" for s in segs))
    final = BUILD / f"{OUT_NAME}.mp4"
    run(["ffmpeg", "-y", "-v", "error", "-threads", "2", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(norm),
         "-vf", f"ass={BUILD / 'captions.ass'}", "-r", str(FPS), "-c:v", "libx264", "-crf", "18", "-preset", "medium",
         "-pix_fmt", "yuv420p", *TAGS, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", str(final)])
    fd = probe_dur(final)
    (BUILD / "timeline.json").write_text(json.dumps([{k: (str(v) if k == "path" else v) for k, v in s.items()} for s in segs], indent=1))
    print(f"FINAL {final} {fd:.1f}s ({int(fd // 60)}:{int(fd % 60):02d})")
    if fd > MAX_TOTAL:
        print(f"ERROR: longer than {MAX_TOTAL}s; tighten the narration in shots.json")
        raise SystemExit(3)


if __name__ == "__main__":
    main()
