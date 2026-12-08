"""Render original instrumental recordings of the traditional Jingle Bells refrain."""
from pathlib import Path
import subprocess
import tempfile
import wave

import numpy as np

RATE = 32000
OUT = Path(__file__).resolve().parents[1] / 'assets'
MELODY = [
    (0,76,.5),(0.5,76,.5),(1,76,1.45),(2,76,.5),(2.5,76,.5),(3,76,.85),
    (4,76,.5),(4.5,79,.5),(5,72,.65),(5.75,74,.25),(6,76,1.75),
    (8,77,.5),(8.5,77,.5),(9,77,.75),(10,77,.5),(10.5,77,.5),
    (11,76,.5),(11.5,76,.5),(12,76,.5),(12.5,76,.5),(13,74,.5),(13.5,74,.5),
    (14,76,.75),(15,74,.75),(15.75,79,.23),
    (16,76,.5),(16.5,76,.5),(17,76,1.45),(18,76,.5),(18.5,76,.5),(19,76,.85),
    (20,76,.5),(20.5,79,.5),(21,72,.65),(21.75,74,.25),(22,76,1.75),
    (24,77,.5),(24.5,77,.5),(25,77,.75),(26,77,.5),(26.5,77,.5),
    (27,76,.5),(27.5,76,.5),(28,79,.55),(28.75,79,.25),(29,77,.55),(29.75,74,.25),(30,72,1.85),
]
CHORDS = [(48,60,64,67),(48,60,64,67),(53,60,65,69),(55,59,62,67),
          (48,60,64,67),(48,60,64,67),(53,60,65,69),(48,60,64,67)]


def synth(bpm, bars):
    beat = 60 / bpm
    seconds = bars * 4 * beat
    n = round(seconds*RATE)
    out = np.zeros((n,2))
    rng = np.random.default_rng(20261208)

    def add(start, data, amp, pan):
        index = (round(start*RATE) + np.arange(len(data))) % n
        np.add.at(out[:,0],index,data*amp*np.sqrt(.5*(1-pan)))
        np.add.at(out[:,1],index,data*amp*np.sqrt(.5*(1+pan)))

    def play(key, start, duration, gain, pan, recipe):
        t = np.arange(round((duration+.48)*RATE))/RATE
        hz = 440*2**((key-69)/12)
        attack = np.minimum(1,t/.022)
        hold = np.exp(-np.maximum(0,t-duration)*13)
        waveforms = []
        for ratio, level, damping in recipe:
            waveforms.append(np.sin(2*np.pi*hz*ratio*t)*level*np.exp(-t*damping))
        data = sum(waveforms)*attack*hold
        add(start,data,gain,pan)
        add(start+.095,data,gain*.16,-pan)
        add(start+.192,data,gain*.08,-pan*.8)

    celeste = [(1,1,2.1),(2,.32,4.2),(3.02,.15,6),(4.15,.07,9)]
    bell = [(1,1,2.2),(2.02,.32,4),(3.17,.24,5.5),(4.28,.095,7)]
    bass = [(1,1,1.8),(2,.22,3.1),(3,.05,5)]
    harmony = [(1,1,1.9),(2.002,.14,3),(3,.06,4)]
    for at, note, dur in MELODY:
        if at>=bars*4: break
        play(note, at*beat, dur*beat,.20,.13,bell)
        if float(at).is_integer():
            play(note-12,at*beat+.014,dur*beat,.063,-.24,celeste)
    for bar,chord in enumerate(CHORDS[:bars]):
        for step in (0,2):
            play(chord[0],(bar*4+step)*beat,.8*beat,.135,-.16,bass)
        for step,key in enumerate((*chord[1:],chord[1],*chord[1:],chord[2])):
            play(key,(bar*4+.27+step*.47)*beat,.47*beat,.072,(-1)**step*.31,harmony)
    t=np.arange(round(.17*RATE))/RATE
    for step in range(bars*8):
        noise=rng.standard_normal(len(t))
        metallic=np.convolve(noise,[1,-.8],mode='same')*.2
        add((step*.5+.07)*beat,metallic*np.exp(-t*35)*np.minimum(1,t/.003),.095,(-1)**step*.3)
    t=np.arange(round(.7*RATE))/RATE
    add(0,np.sin(2*np.pi*(95*t-35*t*t))*np.exp(-7*t)*np.minimum(1,t/.008),.26,0)
    for note in (72,76,79,84):
        play(note,.012,.42,.105,(note-78)*.05,bell)
    peak = max(abs(out).max(),.001)
    return np.int16(np.clip(out/peak*.76,-1,1)*32767)


def write(name, data):
    with tempfile.TemporaryDirectory() as temp:
        wav = Path(temp)/'audio.wav'
        with wave.open(str(wav),'wb') as f:
            f.setparams((2,2,RATE,0,'NONE','not compressed'))
            f.writeframes(data.astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),
                        '-codec:a','libmp3lame','-b:a','96k',str(OUT/name)],check=True)


if __name__ == '__main__':
    write('jingle-grand.mp3',synth(130,4))
