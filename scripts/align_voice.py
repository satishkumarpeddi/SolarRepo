#!/usr/bin/env python3
"""Align narration lines to a recorded voice file using silence gaps + dynamic programming.
Usage: python3 scripts/align_voice.py [wav] [script.txt] [out.json]
NOTE: boundaries are inferred from silences, not from a transcript (see README)."""
import sys, wave, json, math, unicodedata
import numpy as np
wav = sys.argv[1] if len(sys.argv)>1 else 'assets/audio/voice_source.wav'
txt = sys.argv[2] if len(sys.argv)>2 else 'voiceover_script_te.txt'
out = sys.argv[3] if len(sys.argv)>3 else 'assets/audio/voice_alignment.json'
w = wave.open(wav); sr=w.getframerate(); n=w.getnframes()
x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64)
if w.getnchannels()>1: x = x.reshape(-1,w.getnchannels()).mean(1)
length = n/sr
fl = int(sr*0.01); nf = len(x)//fl
rms = np.sqrt((x[:nf*fl].reshape(nf,fl)**2).mean(1))
thr = max(0.02*rms.max(), 50)
sil = rms < thr
runs=[]; i=0
while i<nf:
    if sil[i]:
        j=i
        while j<nf and sil[j]: j+=1
        runs.append((i*0.01, j*0.01)); i=j
    else: i+=1
pauses=[[round(a,3),round(b,3)] for a,b in runs if b-a>=0.2]
speech_start = next((b for a,b in runs if a==0), 0.0)
speech_end = length - (runs[-1][1]-runs[-1][0] if runs and abs(runs[-1][1]-length)<0.02 else 0)
lines=[l.strip() for l in open(txt,encoding='utf-8') if l.strip()]
def weight(s):
    t=0
    for ch in s:
        if ch.isdigit(): t+=3
        elif unicodedata.category(ch)[0] in 'LM': t+=1
    return t
W=[weight(l) for l in lines]; N=len(lines)
cands=[(a,b) for a,b in runs if b-a>=0.25 and a>speech_start+0.3 and b<speech_end-0.3]
K=len(cands)
spw=(speech_end-speech_start)/sum(W)
print(f'length {length:.2f}s speech {speech_start:.2f}-{speech_end:.2f} lines {N} candidates {K} sec/weight {spw:.4f}')
# segment from cand i (or start) to cand j (or end): time between pause midpoints-ish
def seg(i,j):
    s = speech_start if i<0 else cands[i][1]
    e = speech_end if j>=K else cands[j][0]
    return s,e
INF=1e18
# dp[k][j]: first k lines placed, line k ends at break j (cand j). 
dp=[[INF]*(K+1) for _ in range(N+1)]; bk=[[None]*(K+1) for _ in range(N+1)]
dp[0][0]=0  # index shift: state j means previous break = cand j-1 (0 = start)
def cost(k,pi,nj):  # line k between prev break pi (cand idx or -1) and next break nj (cand idx or K=end)
    s,e=seg(pi,nj); d=e-s
    if d<=0.2: return INF
    pred=W[k]*spw
    c=math.log(d/pred)**2
    if nj<K: c-=0.15*min(cands[nj][1]-cands[nj][0],1.5)
    return c
for k in range(N):
    for pj in range(K+1):
        if dp[k][pj]>=INF: continue
        pi=pj-1
        rng = range(pj, K+1) if k<N-1 else [K]
        for nj in rng:
            nxt = nj+1 if nj<K else K+1
            c=dp[k][pj]+cost(k,pi,nj)
            if nj<K:
                if c<dp[k+1][nxt]: dp[k+1][nxt]=c; bk[k+1][nxt]=pj
            else:
                if c<dp[k+1][K] or k==N-1:
                    pass
# simplified: redo clean DP with explicit arrays
best=[[INF]*(K+2) for _ in range(N+1)]; prev=[[None]*(K+2) for _ in range(N+1)]
best[0][0]=0  # state s: previous break index = s-1 (s=0 start)
for k in range(N-1):
    for s in range(K+1):
        if best[k][s]>=INF: continue
        for nj in range(s, K):
            c=best[k][s]+cost(k,s-1,nj)
            if c<best[k+1][nj+1]: best[k+1][nj+1]=c; prev[k+1][nj+1]=s
fin=INF; fs=None
for s in range(K+1):
    if best[N-1][s]<INF:
        c=best[N-1][s]+cost(N-1,s-1,K)
        if c<fin: fin=c; fs=s
sel=[]; s=fs
for k in range(N-1,0,-1):
    sel.append(s-1); s=prev[k][s]
sel=sel[::-1]
sentences=[]; ps=speech_start
for k in range(N):
    if k<N-1: pe=cands[sel[k]][0]; ns=cands[sel[k]][1]
    else: pe=speech_end; ns=None
    sentences.append({'i':k,'t0':round(ps,3),'t1':round(pe,3)})
    ps=ns
for s_,wt in zip(sentences,W):
    d=s_['t1']-s_['t0']; s_['ratio']=round(d/(wt*spw),2)
    print(f"{s_['i']+1:2d} {s_['t0']:7.2f}-{s_['t1']:7.2f} dur {d:5.2f} ratio {s_['ratio']}")
json.dump({'length':round(length,3),'speech_start':round(speech_start,3),'speech_end':round(speech_end,3),'sentences':sentences,'pauses':pauses},open(out,'w'),indent=1)
