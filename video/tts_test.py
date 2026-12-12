import sys, time
import soundfile as sf
from kokoro_onnx import Kokoro
M = "/var/tmp/misstep-video"
t0 = time.time()
k = Kokoro(f"{M}/kokoro-v1.0.onnx", f"{M}/voices-v1.0.bin")
print("load", round(time.time() - t0, 2), "s")
text = "This is Misstep. It checks every step of your math with SymPy, and it runs entirely in this browser tab."
for v in sys.argv[1:]:
    t0 = time.time()
    samples, sr = k.create(text, voice=v, speed=1.0, lang="en-us")
    sf.write(f"video/build/sample_{v}.wav", samples, sr)
    print(v, "gen", round(time.time() - t0, 2), "s for", round(len(samples) / sr, 2), "s audio")
