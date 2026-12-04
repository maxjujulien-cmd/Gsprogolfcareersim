import subprocess, json, sys
C = __import__('os').path.join(__import__('os').path.dirname(__file__), 'clips') + '/'
# (clip, début, durée)
S = [('c-open', 0.0, 4.6), ('round-ff', 0.0, 15.4), ('results', 0.5, 5.0), ('leagues', 0.5, 5.2), ('golfer', 0.5, 5.6),
     ('rookies', 0.5, 4.8), ('tv', 0.5, 8.1), ('voyage', 0.6, 5.6), ('handicap', 0.4, 5.9), ('c-end', 0.0, 6.5)]
X = 0.45
inp, fl = [], []
for i, (c, ss, d) in enumerate(S):
    inp += ['-i', C + c + '.mp4']
    fl.append(f'[{i}:v]trim={ss}:{ss + d},setpts=PTS-STARTPTS,fps=30,format=yuv420p,settb=AVTB[v{i}]')
cur, t = 'v0', S[0][2]
for i in range(1, len(S)):
    off = t - X
    fl.append(f'[{cur}][v{i}]xfade=transition=fade:duration={X}:offset={off:.3f}[x{i}]'); cur = f'x{i}'; t = off + S[i][2]
fl.append(f'[{cur}]fade=t=in:st=0:d=0.6,fade=t=out:st={t - 0.8:.3f}:d=0.8[out]')
out = sys.argv[1]
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y'] + inp + ['-filter_complex', ';'.join(fl), '-map', '[out]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], check=True)
print('durée', round(t, 1))
