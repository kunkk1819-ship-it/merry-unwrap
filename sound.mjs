const cues = {
  hat:[72,76,79,84], snow:[89,84,86,81], beard:[69,72,69,77], wink:[86,89,93],
};

export class HolidaySound {
  constructor(onState) {
    this.enabled = true;
    this.onState = onState;
    this.voices = new Set();
  }

  async arm() {
    if (!this.enabled) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!this.context) {
        const ctx = this.context = new Audio();
        this.master = ctx.createGain();
        this.master.gain.value = .78;
        this.master.connect(ctx.destination);
        const noise = ctx.createBuffer(1,Math.round(ctx.sampleRate*.48),ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
        this.noise = noise;
        ctx.addEventListener('statechange', () => this.report());
        void this.loadGrandTrack();
      }
      if (this.context.state !== 'running') await this.context.resume();
      this.report();
    } catch {
      // All interaction remains available with sound disabled or blocked.
    }
  }

  report() {
    this.onState?.(this.context?.state, Boolean(this.grand));
  }

  async loadGrandTrack() {
    try {
      const reply = await fetch('./assets/jingle-grand.mp3');
      if (!reply.ok) return;
      this.grandTrack = await this.context.decodeAudioData(await reply.arrayBuffer());
      if (this.grandUntil > performance.now()) this.fanfare();
    } catch { /* Use synthesized effects if a track cannot load. */ }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) this.stop();
    else void this.arm();
    return this.enabled;
  }

  stop() {
    this.grandUntil = 0;
    if (this.grand) { this.grand.stop(); this.grand = null; }
    for (const voice of this.voices) {
      try { voice.stop(); } catch { /* Voice has already ended. */ }
    }
    this.voices.clear();
    this.report();
  }

  fanfare() {
    if (!this.enabled || this.grand || !this.grandTrack || this.context.state !== 'running') return;
    const src = this.context.createBufferSource();
    const gain = this.context.createGain();
    gain.gain.value = .50;
    src.buffer = this.grandTrack;
    src.connect(gain).connect(this.master);
    this.grand = src;
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
      if (this.grand !== src) return;
      this.grand = null;
      this.report();
    };
    src.start(Math.max(this.context.currentTime,this.fanfareStart));
    this.report();
  }

  connectVoice(src, nodes, end) {
    this.voices.add(src);
    src.onended = () => {
      src.disconnect();
      nodes.forEach((node)=>node.disconnect());
      this.voices.delete(src);
    };
    src.stop(end);
  }

  pop(now) {
    const ctx = this.context;
    const thump = ctx.createOscillator();
    const low = ctx.createGain();
    thump.frequency.setValueAtTime(194,now);
    thump.frequency.exponentialRampToValueAtTime(55,now+.155);
    low.gain.setValueAtTime(.002,now);
    low.gain.exponentialRampToValueAtTime(.16,now+.020);
    low.gain.exponentialRampToValueAtTime(.0001,now+.225);
    thump.connect(low).connect(this.master);
    thump.start(now);
    this.connectVoice(thump,[low],now+.24);

    const crackle = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
    crackle.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(640,now);
    filter.frequency.exponentialRampToValueAtTime(2200,now+.085);
    envelope.gain.setValueAtTime(.001,now);
    envelope.gain.exponentialRampToValueAtTime(.22,now+.055);
    envelope.gain.exponentialRampToValueAtTime(.0001,now+.26);
    crackle.connect(filter).connect(envelope).connect(this.master);
    crackle.start(now);
    this.connectVoice(crackle,[filter,envelope],now+.29);
  }

  play(kind) {
    if (!this.enabled || this.context?.state !== 'running') return false;
    const show = kind === 'sleigh' || kind === 'tree';
    const ctx = this.context;
    const now = ctx.currentTime + .016;
    if (kind !== 'wink') this.pop(now);
    if (show) {
      this.grandUntil = performance.now() + 1900;
      this.fanfareStart = now + .30;
      this.fanfare();
      return true;
    }
    for (const [i,note] of (cues[kind] || []).entries()) {
      const t = now + .10*i + .13;
      const hz = 440 * 2 ** ((note - 69) / 12);
      for (const [ratio,volume,tail] of [[1,.075,.65],[2.04,.017,.46],[3.12,.008,.32]]) {
        const src = ctx.createOscillator();
        const gain = ctx.createGain();
        src.frequency.value = hz*ratio;
        gain.gain.setValueAtTime(.001,t);
        gain.gain.exponentialRampToValueAtTime(volume,t+.013);
        gain.gain.exponentialRampToValueAtTime(.0001,t+tail);
        src.connect(gain).connect(this.master);
        src.start(t);
        this.connectVoice(src,[gain],t+tail+.015);
      }
    }
    return true;
  }
}
