#!/usr/bin/env python3
"""Kokoro TTS narration.

Reads shots.json, fills eval placeholders from eval/results/summary.json, speaks every scene with
Kokoro (af_heart) and caches one WAV per unique text (key = sha1 of voice, speed and spoken text), so
only changed scenes are regenerated. Writes build/audio/<scene>.wav, build/durations.json and
build/narration.json (the filled caption text per scene).

Usage: video/.venv/bin/python video/narrate.py [--speed 1.0]
"""
import argparse, hashlib, json, re, shutil, sys, time
from pathlib import Path

import soundfile as sf

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import evalnums  # noqa: E402

MODEL = "/var/tmp/misstep-video/kokoro-v1.0.onnx"
VOICES = "/var/tmp/misstep-video/voices-v1.0.bin"
VOICE, LANG = "af_heart", "en-us"
BUILD = HERE / "build"
AUDIO = BUILD / "audio"
CACHE = AUDIO / "cache"

# Spoken-form fixes: only the TTS input is changed, captions keep the written form.
SPOKEN = [
    (r"\bMisstep\b", "Miss step"),
    (r"\bMIT\b", "M I T"),
    (r"\bAPI\b", "A P I"),
    (r"\bSymPy\b", "SymPy"),
]


def spoken(text: str) -> str:
    for pat, rep in SPOKEN:
        text = re.sub(pat, rep, text)
    return text


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--speed", type=float, default=1.0)
    args = ap.parse_args()
    evalnums.snapshot()
    shots = json.loads((HERE / "shots.json").read_text())
    CACHE.mkdir(parents=True, exist_ok=True)
    kokoro = None
    durations, texts = {}, {}
    for sc in shots["scenes"]:
        text = evalnums.fill(sc["narration"])
        texts[sc["id"]] = text
        tts = spoken(text)
        key = hashlib.sha1(f"{VOICE}|{args.speed}|{tts}".encode()).hexdigest()[:16]
        wav = CACHE / f"{key}.wav"
        if not wav.exists():
            if kokoro is None:
                import onnxruntime as ort
                from kokoro_onnx import Kokoro
                so = ort.SessionOptions()
                so.intra_op_num_threads = 2   # shared machine: keep the CPU footprint small
                so.inter_op_num_threads = 1
                kokoro = Kokoro.from_session(
                    ort.InferenceSession(MODEL, sess_options=so, providers=["CPUExecutionProvider"]), VOICES)
            t0 = time.time()
            samples, sr = kokoro.create(tts, voice=VOICE, speed=args.speed, lang=LANG)
            sf.write(wav, samples, sr)
            print(f"tts {sc['id']}: {len(samples)/sr:.1f}s audio in {time.time()-t0:.1f}s", flush=True)
        else:
            print(f"cached {sc['id']}", flush=True)
        shutil.copyfile(wav, AUDIO / f"{sc['id']}.wav")
        info = sf.info(wav)
        durations[sc["id"]] = round(info.frames / info.samplerate, 3)
    (BUILD / "durations.json").write_text(json.dumps(durations, indent=2))
    (BUILD / "narration.json").write_text(json.dumps(texts, indent=2, ensure_ascii=False))
    total = sum(durations.values())
    words = sum(len(t.split()) for t in texts.values())
    print(f"total narration {total:.1f}s, {words} words")


if __name__ == "__main__":
    main()
