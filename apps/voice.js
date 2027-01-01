// Voice channels, over the chat WebSocket (no WebRTC: it works wherever chat does).
//
// Sending: the microphone (echo cancellation, noise suppression) → an AudioWorklet that cuts 20 ms
// frames → Opus (WebCodecs AudioEncoder, 32 kb/s) → a binary frame on the socket, only while you're
// speaking (a level gate with a short hang-over, and the two frames before speech starts so the first
// syllable isn't clipped). Without WebCodecs' Opus, 16 kHz 16-bit PCM instead.
// Receiving: frames tagged with the speaker → an Opus decoder per speaker → a mixing AudioWorklet
// with a small jitter buffer per speaker (starts at 60 ms, never lets delay grow past 250 ms).
//
// Frames: [codec u8][seq u16][payload] up, [codec u8][speaker id u32][seq u16][payload] down.

const OPUS = 1;
const PCM16 = 2;
const RATE = 48000;
const FRAME = 960; // 20 ms at 48 kHz
const GATE = 0.012; // RMS that counts as speaking
const HANG = 15; // frames (300 ms) kept open after speech
const PREROLL = 2;

const WORKLETS = `
class Capture extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(${FRAME}); this.n = 0; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) for (let i = 0; i < ch.length; i++) {
      this.buf[this.n++] = ch[i];
      if (this.n === ${FRAME}) { this.port.postMessage(this.buf.slice(0)); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('tc-capture', Capture);
class Mix extends AudioWorkletProcessor {
  constructor() {
    super();
    this.q = new Map();
    this.port.onmessage = (e) => {
      const { id, pcm } = e.data;
      if (!pcm) return void this.q.delete(id);
      let s = this.q.get(id);
      if (!s) this.q.set(id, (s = { chunks: [], off: 0, len: 0, playing: false }));
      s.chunks.push(pcm);
      s.len += pcm.length;
      while (s.len > ${RATE} * 0.25 && s.chunks.length > 1) { const c = s.chunks.shift(); s.len -= c.length - s.off; s.off = 0; }
    };
  }
  process(_, outputs) {
    const out = outputs[0][0];
    for (const s of this.q.values()) {
      if (!s.playing) { if (s.len < ${RATE} * 0.06) continue; s.playing = true; }
      let i = 0;
      while (i < out.length && s.chunks.length) {
        const c = s.chunks[0];
        const take = Math.min(out.length - i, c.length - s.off);
        for (let k = 0; k < take; k++) out[i + k] += c[s.off + k];
        i += take; s.off += take; s.len -= take;
        if (s.off >= c.length) { s.chunks.shift(); s.off = 0; }
      }
      if (!s.chunks.length) s.playing = false; // ran dry: build up a little again before playing
    }
    for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(out);
    return true;
  }
}
registerProcessor('tc-mix', Mix);
`;

async function opusSupported() {
  if (typeof AudioEncoder !== 'function' || typeof AudioDecoder !== 'function') return false;
  try {
    const e = await AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: RATE, numberOfChannels: 1, bitrate: 32000 });
    const d = await AudioDecoder.isConfigSupported({ codec: 'opus', sampleRate: RATE, numberOfChannels: 1 });
    return !!(e.supported && d.supported);
  } catch {
    return false;
  }
}

export class Voice {
  /** live: the chat connection (api.live); self: your username; onChange: membership or state
   * changed; onSpeaking: who's talking changed. */
  constructor({ live, self, toast, onChange, onSpeaking }) {
    this.live = live;
    this.self = self;
    this.toast = toast;
    this.onChange = onChange || (() => {});
    this.onSpeaking = onSpeaking || (() => {});
    this.room = null;
    this.members = [];
    this.muted = false;
    this.deaf = false;
    this.speaking = new Set(); // usernames, you included
    this.heard = new Map(); // speaker id → last frame time
    this.decoders = new Map(); // speaker id → AudioDecoder
    this.waiting = new Map(); // ref → { resolve, reject }
    this.seq = 0;
    this.ts = 0;
  }

  get joined() {
    return !!this.room;
  }

  async join(room) {
    if (this.room?.id === room.id) return;
    if (this.room) this.leave();
    if (this.live.mode !== 'websocket') throw new Error('Voice needs a WebSocket, and this network only lets chat through by polling');
    await this._start();
    const ref = `v${Date.now()}`;
    const answer = new Promise((resolve, reject) => {
      this.waiting.set(ref, { resolve, reject });
      setTimeout(() => this.waiting.has(ref) && (this.waiting.delete(ref), reject(new Error('The server did not answer'))), 8000);
    });
    this.live.send({ t: 'voice-join', room: room.id, ref });
    try {
      const joined = await answer;
      this.room = room;
      this.members = joined.members;
      this.onChange();
    } catch (e) {
      this._stop();
      throw e;
    }
  }

  leave() {
    if (!this.room) return;
    this.live.send({ t: 'voice-leave' });
    this.room = null;
    this.members = [];
    this.speaking.clear();
    this._stop();
    this.onChange();
    this.onSpeaking();
  }

  setMuted(on) {
    this.muted = !!on;
    if (!this.muted && this.deaf) this.deaf = false; // unmuting while deafened undeafens, as people expect
    this._state();
  }
  setDeaf(on) {
    this.deaf = !!on;
    this.muted = this.deaf ? true : this.muted;
    if (this.out) this.out.gain.value = this.deaf ? 0 : 1;
    this._state();
  }
  _state() {
    if (this.room) this.live.send({ t: 'voice-state', muted: this.muted, deaf: this.deaf });
    this.onChange();
  }

  /** Chat events that concern voice. */
  handleEvent(e) {
    if (e.t === 'voice-joined' && this.waiting.has(e.ref)) {
      this.waiting.get(e.ref).resolve(e);
      this.waiting.delete(e.ref);
    } else if (e.t === 'error' && this.waiting.has(e.ref)) {
      this.waiting.get(e.ref).reject(new Error(e.error));
      this.waiting.delete(e.ref);
    } else if (e.t === 'voice' && this.room && e.room === this.room.id) {
      this.members = e.members;
      for (const id of [...this.decoders.keys()]) if (!e.members.some((m) => m.id === id)) this._forget(id);
      this.onChange();
    } else if (e.t === 'hello' && this.room) {
      // The connection came back (the server let us go when it dropped): join again.
      this.live.send({ t: 'voice-join', room: this.room.id });
      this._state();
    }
  }

  /** A frame of someone else's voice. */
  handleBinary(buf) {
    if (!this.room || !this.mix || buf.byteLength < 8) return;
    const v = new DataView(buf);
    const codec = v.getUint8(0);
    const id = v.getUint32(1);
    const payload = new Uint8Array(buf, 7);
    this._heard(id);
    if (this.deaf) return;
    if (codec === OPUS) {
      let d = this.decoders.get(id);
      if (!d || d.state === 'closed') {
        d = new AudioDecoder({
          output: (a) => {
            const pcm = new Float32Array(a.numberOfFrames);
            a.copyTo(pcm, { planeIndex: 0, format: 'f32-planar' });
            a.close();
            this.mix?.port.postMessage({ id, pcm }, [pcm.buffer]);
          },
          error: () => this.decoders.delete(id),
        });
        d.configure({ codec: 'opus', sampleRate: RATE, numberOfChannels: 1 });
        this.decoders.set(id, d);
      }
      d.decode(new EncodedAudioChunk({ type: 'key', timestamp: (this.ts += 20000), data: payload }));
    } else if (codec === PCM16) {
      const n = payload.byteLength >> 1;
      const s = new DataView(payload.buffer, payload.byteOffset, n * 2);
      const pcm = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const x = s.getInt16(i * 2, true) / 32768;
        pcm[i * 3] = pcm[i * 3 + 1] = pcm[i * 3 + 2] = x;
      }
      this.mix.port.postMessage({ id, pcm }, [pcm.buffer]);
    }
  }

  _heard(id) {
    this.heard.set(id, performance.now());
    const name = this.members.find((m) => m.id === id)?.user;
    if (name && !this.speaking.has(name)) {
      this.speaking.add(name);
      this.onSpeaking();
    }
  }
  _forget(id) {
    try {
      this.decoders.get(id)?.close();
    } catch {}
    this.decoders.delete(id);
    this.heard.delete(id);
    this.mix?.port.postMessage({ id, pcm: null });
  }

  async _start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    } catch (e) {
      throw new Error(e?.name === 'NotAllowedError' ? 'Tachyon needs your microphone for voice: allow it in the address bar' : `No microphone (${e?.message || e})`);
    }
    this.ctx = new AudioContext({ sampleRate: RATE, latencyHint: 'interactive' });
    const url = URL.createObjectURL(new Blob([WORKLETS], { type: 'text/javascript' }));
    await this.ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    this.opus = await opusSupported();
    // Out: everyone else, mixed.
    this.mix = new AudioWorkletNode(this.ctx, 'tc-mix', { numberOfInputs: 0, outputChannelCount: [2] });
    this.out = this.ctx.createGain();
    this.out.gain.value = this.deaf ? 0 : 1;
    this.mix.connect(this.out).connect(this.ctx.destination);
    // In: the microphone, 20 ms at a time.
    this.src = this.ctx.createMediaStreamSource(this.stream);
    this.cap = new AudioWorkletNode(this.ctx, 'tc-capture', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
    this.src.connect(this.cap);
    const recent = []; // the last encoded frames, for pre-roll
    let open = 0; // frames left before the gate closes
    const sendFrame = (codec, payload) => {
      const b = new Uint8Array(3 + payload.byteLength);
      b[0] = codec;
      const s = this.seq++ & 0xffff;
      b[1] = s >> 8;
      b[2] = s & 255;
      b.set(payload, 3);
      return b;
    };
    const ship = (frame, loud) => {
      if (loud) {
        if (!open) for (const f of recent) this.live.sendBinary(f.buffer);
        open = HANG;
        recent.length = 0;
      }
      if (open > 0 && !this.muted) {
        open--;
        this.live.sendBinary(frame.buffer);
      } else {
        recent.push(frame);
        if (recent.length > PREROLL) recent.shift();
      }
      const me = this._me();
      const talking = open > 0 && !this.muted;
      if (me && talking !== this.speaking.has(me)) {
        talking ? this.speaking.add(me) : this.speaking.delete(me);
        this.onSpeaking();
      }
    };
    let pendingLoud = [];
    if (this.opus) {
      this.enc = new AudioEncoder({
        output: (chunk) => {
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          ship(sendFrame(OPUS, data), pendingLoud.shift() ?? false);
        },
        error: (e) => this.toast(`Voice encoder stopped: ${e.message}`),
      });
      const config = { codec: 'opus', sampleRate: RATE, numberOfChannels: 1, bitrate: 32000, opus: { frameDuration: 20000, signal: 'voice', application: 'voip' } };
      const ok = await AudioEncoder.isConfigSupported(config).then((r) => r.supported, () => false);
      this.enc.configure(ok ? config : { codec: 'opus', sampleRate: RATE, numberOfChannels: 1, bitrate: 32000 });
    }
    let t = 0;
    this.cap.port.onmessage = (e) => {
      if (!this.room && !this.waiting.size) return;
      const f = e.data;
      let sum = 0;
      for (let i = 0; i < f.length; i++) sum += f[i] * f[i];
      const loud = Math.sqrt(sum / f.length) > GATE;
      if (this.enc) {
        pendingLoud.push(loud);
        this.enc.encode(new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: FRAME, numberOfChannels: 1, timestamp: (t += 20000), data: f }));
      } else {
        const n = FRAME / 3;
        const pcm = new DataView(new ArrayBuffer(n * 2));
        for (let i = 0; i < n; i++) pcm.setInt16(i * 2, Math.max(-1, Math.min(1, (f[i * 3] + f[i * 3 + 1] + f[i * 3 + 2]) / 3)) * 32767, true);
        ship(sendFrame(PCM16, new Uint8Array(pcm.buffer)), loud);
      }
    };
    // Someone stops talking: nothing arrives for a quarter second.
    this.quiet = setInterval(() => {
      const now = performance.now();
      let changed = false;
      for (const [id, at] of this.heard) {
        if (now - at < 250) continue;
        this.heard.delete(id);
        const name = this.members.find((m) => m.id === id)?.user;
        if (name && this.speaking.delete(name)) changed = true;
      }
      if (changed) this.onSpeaking();
    }, 100);
    if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => {});
  }

  _me() {
    return this.self || '';
  }

  _stop() {
    clearInterval(this.quiet);
    for (const id of [...this.decoders.keys()]) this._forget(id);
    try {
      this.enc?.close();
    } catch {}
    this.enc = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.ctx?.close().catch(() => {});
    this.ctx = this.mix = this.out = this.cap = this.src = null;
  }
}
