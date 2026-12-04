# Musique originale synthétisée (aucun échantillon externe) : 104 BPM, Do majeur, C–G–Am–F.
import numpy as np, wave, sys
SR = 44100; DUR = float(sys.argv[2]); N = int(SR * DUR)
DROP, END = float(sys.argv[3]), float(sys.argv[4])   # début de la ronde, début de la carte de fin
BPM = 104; B = 60 / BPM; BAR = 4 * B
L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(7)
def note(m): return 440 * 2 ** ((m - 69) / 12)
def add(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR); 
    if i >= N: return
    s = sig[: N - i] * gain; L[i:i + len(s)] += s * (1 - max(0, pan)); R[i:i + len(s)] += s * (1 + min(0, pan))
def env(n, a, d, s, r, sus):
    e = np.ones(n) * s; A = int(a * SR); D = int(d * SR); Rl = int(r * SR); S_ = max(0, int(sus * SR))
    e[:A] = np.linspace(0, 1, A); e[A:A + D] = np.linspace(1, s, len(e[A:A + D]))
    rel = np.linspace(s, 0, Rl); end = min(n, S_ + Rl); e[S_:end] = rel[: end - S_]; e[end:] = 0; return e
def lp(x, fc):   # passe-bas à un pôle
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); acc = 0.0
    # vectorisé par blocs grâce à lfilter maison (récurrence) : on passe par une boucle numpy rapide
    from itertools import accumulate
    y = np.frombuffer(np.array(list(accumulate(x * (1 - a), lambda p, v: p * a + v)), dtype=float).tobytes())
    return y
def saw(f, n, det=0.0):
    t = np.arange(n) / SR; return 2 * ((t * f * (1 + det)) % 1) - 1
CH = [[48, 52, 55, 60], [43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 57]]   # C, G, Am, F
def pad(ch, t, dur, g):
    n = int((dur + 1.2) * SR); x = sum(saw(note(m + 12), n, d) for m in ch for d in (-0.004, 0.004)) / 8
    x = lp(x, 3200) * env(n, 0.5, 0.3, 0.8, 1.2, dur); add(x, t, -0.3, g * 0.55); add(x, t + 0.012, 0.3, g * 0.55)
def pluck(m, t, g, pan):
    n = int(0.6 * SR); tt = np.arange(n) / SR; f = note(m)
    x = (2 * np.abs(2 * ((tt * f) % 1) - 1) - 1) * np.exp(-tt * 7) + 0.3 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt * 12)
    add(x, t, pan, g)
def kick(t, g):
    n = int(0.35 * SR); tt = np.arange(n) / SR; f = 58 + 110 * np.exp(-tt * 30); ph = 2 * np.pi * np.cumsum(f) / SR
    click = rng.standard_normal(n) * np.exp(-tt * 300) * 0.25; add(np.sin(ph) * np.exp(-tt * 12) + click, t, 0, g)
def hat(t, g, pan=0.15):
    n = int(0.06 * SR); x = rng.standard_normal(n); x = x - lp(x, 6000); add(x * np.exp(-np.arange(n) / SR * 70), t, pan, g)
def bass(m, t, dur, g):
    n = int(dur * SR); tt = np.arange(n) / SR; f = note(m)
    x = np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * 2 * f * tt); x *= env(n, 0.005, 0.1, 0.7, 0.05, dur - 0.05); add(x, t, 0, g)
def impact(t, g):
    n = int(2.5 * SR); tt = np.arange(n) / SR; x = rng.standard_normal(n); x = lp(x, 900) * np.exp(-tt * 2.2)
    sub = np.sin(2 * np.pi * (55 + 40 * np.exp(-tt * 6)) * tt) * np.exp(-tt * 3); hi = (rng.standard_normal(n) - lp(rng.standard_normal(n), 4000)) * np.exp(-tt * 3) * 0.5; add(x * 0.6 + sub * 0.6 + hi, t, 0, g)
def riser(t0, t1, g):
    n = int((t1 - t0) * SR); x = rng.standard_normal(n); k = np.linspace(0, 1, n) ** 2
    x = x - lp(x, 2500); add(x * k, t0, 0, g)
# Intro : nappes qui montent jusqu'au « drop »
for i, t in enumerate(np.arange(0, DROP, BAR)): pad(CH[i % 4], t, min(BAR, DROP - t), 0.35 + 0.1 * i)
for k, t in enumerate(np.arange(0.0, DROP, B / 2)): pluck(CH[(k // 8) % 4][k % 4] + 24, t, 0.10 + 0.05 * t / DROP, (-0.4, 0.4)[k % 2])
riser(DROP - 2.2, DROP, 0.10); impact(DROP, 0.55)
# Corps : de la ronde à la carte de fin
bars = int((END - DROP) / BAR) + 1
for b in range(bars):
    t = DROP + b * BAR; ch = CH[b % 4]
    if t >= END: break
    pad(ch, t, BAR, 0.45)
    for q in range(4):
        tq = t + q * B
        if tq >= END - 0.05: break
        kick(tq, 0.32); hat(tq + B / 2, 0.30); hat(tq + B / 4, 0.12, -0.2); hat(tq + 3 * B / 4, 0.12, -0.2)
        bass(ch[0], tq, B / 2, 0.22); bass(ch[0] + (12 if q % 2 else 0), tq + B / 2, B / 2, 0.16)
    for k in range(16):
        tk = t + k * B / 4
        if tk >= END - 0.05: break
        arp = [ch[0], ch[1], ch[2], ch[3], ch[2], ch[1], ch[3] + 0, ch[2]]
        pluck(arp[k % 8] + 24, tk, 0.20, (-0.35, 0.35)[k % 2]); (pluck(arp[k % 8] + 36, tk, 0.05, (0.35, -0.35)[k % 2]) if k % 4 == 0 else None)
riser(END - 2.0, END, 0.10)
# Fin : accord final tenu
impact(END, 0.6); pad([48, 52, 55, 60, 64], END, DUR - END - 0.3, 0.7)
for k, m in enumerate([72, 76, 79, 84]): pluck(m, END + k * 0.12, 0.16, (-0.3, 0.3)[k % 2])
# Réverbération (convolution avec une réponse synthétique)
ir_n = int(1.6 * SR); ir = rng.standard_normal(ir_n) * np.exp(-np.arange(ir_n) / SR * 3.2); ir[0] = 0
def conv(x):
    m = len(x) + ir_n; F = 1 << (m - 1).bit_length(); return np.fft.irfft(np.fft.rfft(x, F) * np.fft.rfft(ir, F), F)[: len(x)]
wl, wr = conv(L), conv(R); L2 = L + 0.012 * wl; R2 = R + 0.012 * wr
out = np.stack([L2, R2], 1); out /= np.max(np.abs(out)) + 1e-9; out = np.tanh(out * 1.6) / np.tanh(1.6) * 0.89
fade = np.ones(N); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo); fi = int(0.3 * SR); fade[:fi] = np.linspace(0, 1, fi); out *= fade[:, None]
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok', DUR)
