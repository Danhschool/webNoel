/* ==========================================================================
   WEB AUDIO API CHRISTMAS SYNTHESIZER & UI SFX
   Tổng hợp giai điệu Jingle Bells & Silent Night (không cần file MP3)
   ========================================================================== */

(function () {
  const NOTE_FREQ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
    C6: 1046.5
  };

  // [note, beats, optional bass note]
  const SONGS = {
    jingleBells: {
      tempo: 158,
      notes: [
        // Jingle bells, jingle bells, jingle all the way
        ['E5', 1, 'C3'], ['E5', 1], ['E5', 2, 'G3'],
        ['E5', 1, 'C3'], ['E5', 1], ['E5', 2, 'G3'],
        ['E5', 1, 'C3'], ['G5', 1], ['C5', 1.5, 'E3'], ['D5', 0.5],
        ['E5', 4, 'C3'],
        // Oh what fun it is to ride
        ['F5', 1, 'F3'], ['F5', 1], ['F5', 1.5, 'C3'], ['F5', 0.5],
        ['F5', 1, 'C3'], ['E5', 1], ['E5', 1, 'G3'], ['E5', 0.5], ['E5', 0.5],
        ['E5', 1, 'G3'], ['D5', 1], ['D5', 1, 'D3'], ['E5', 1],
        ['D5', 2, 'G3'], ['G5', 2, 'G3'],
        // Jingle bells, jingle bells, jingle all the way
        ['E5', 1, 'C3'], ['E5', 1], ['E5', 2, 'G3'],
        ['E5', 1, 'C3'], ['E5', 1], ['E5', 2, 'G3'],
        ['E5', 1, 'C3'], ['G5', 1], ['C5', 1.5, 'E3'], ['D5', 0.5],
        ['E5', 4, 'C3'],
        // In a one-horse open sleigh!
        ['F5', 1, 'F3'], ['F5', 1], ['F5', 1.5, 'C3'], ['F5', 0.5],
        ['F5', 1, 'C3'], ['E5', 1], ['E5', 1, 'G3'], ['E5', 0.5], ['E5', 0.5],
        ['G5', 1, 'G3'], ['G5', 1], ['F5', 1, 'G3'], ['D5', 1],
        ['C5', 4, 'C3'],
        // Short sparkle pause before loop
        [null, 1]
      ]
    },
    silentNight: {
      tempo: 96,
      notes: [
        ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'G3'],
        ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'G3'],
        ['D5', 2, 'G3'], ['D5', 1], ['B4', 3, 'G3'],
        ['C5', 2, 'C3'], ['C5', 1], ['G4', 3, 'E3'],
        ['A4', 2, 'F3'], ['A4', 1], ['C5', 1.5, 'F3'], ['B4', 0.5], ['A4', 1],
        ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'C3'],
        ['A4', 2, 'F3'], ['A4', 1], ['C5', 1.5, 'F3'], ['B4', 0.5], ['A4', 1],
        ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'C3'],
        ['D5', 2, 'G3'], ['D5', 1], ['F5', 1.5, 'G3'], ['D5', 0.5], ['B4', 1],
        ['C5', 3, 'C3'], ['E5', 3, 'G3'],
        ['C5', 1, 'C3'], ['G4', 1], ['E4', 1], ['G4', 1.5, 'G3'], ['F4', 0.5], ['D4', 1],
        ['C4', 4, 'C3'],
        [null, 2]
      ]
    }
  };

  class NoelAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.muted = false;
      this.isPlaying = false;
      this.currentSongKey = 'jingleBells';
      this.noteIndex = 0;
      this.timerId = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.42;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.04);
      }
      return this.muted;
    }

    toggleMute() {
      this.ensureContext();
      return this.setMuted(!this.muted);
    }

    // Music-box / celesta bell note
    playBell(freq, duration = 0.65, volume = 0.24, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || !freq) return;

      const now = ctx.currentTime + delay;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.16, now);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + Math.min(duration, 0.28));

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      osc1.connect(gain);
      osc2.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(this.masterGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.05);
      osc2.stop(now + duration + 0.05);
    }

    // Soft warm bass accompaniment
    playWarmBass(freq, duration = 0.9, volume = 0.1) {
      const ctx = this.ensureContext();
      if (!ctx || !freq) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + duration + 0.05);
    }

    startMusic(songKey = 'jingleBells') {
      this.ensureContext();
      const target = SONGS[songKey] ? songKey : 'jingleBells';
      if (this.isPlaying && this.currentSongKey === target) return;

      this.stopMusic();
      this.currentSongKey = target;
      this.isPlaying = true;
      this.noteIndex = 0;
      this._scheduleNext();
    }

    stopMusic() {
      this.isPlaying = false;
      if (this.timerId) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }
    }

    _scheduleNext() {
      if (!this.isPlaying) return;
      const song = SONGS[this.currentSongKey];
      const [note, beats, bass] = song.notes[this.noteIndex];
      const beatMs = (60 / song.tempo) * 1000;
      const durationMs = beats * beatMs;

      if (note && NOTE_FREQ[note]) {
        this.playBell(NOTE_FREQ[note], Math.max(0.45, (durationMs / 1000) * 1.45), 0.22);
      }
      if (bass && NOTE_FREQ[bass]) {
        this.playWarmBass(NOTE_FREQ[bass], Math.max(0.65, (durationMs / 1000) * 1.8), 0.09);
      }

      this.noteIndex = (this.noteIndex + 1) % song.notes.length;
      this.timerId = setTimeout(() => this._scheduleNext(), durationMs);
    }

    // UI Sound Effects
    playTap() {
      this.playBell(880, 0.12, 0.11);
    }

    playDelete() {
      this.playBell(520, 0.12, 0.09);
    }

    playError() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(135, now + 0.18);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    playUnlock() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => this.playBell(f, 0.55, 0.18, idx * 0.075));
    }

    playTreeBurst() {
      const notes = [659.25, 783.99, 987.77, 1174.66, 1318.51];
      notes.forEach((f, idx) => this.playBell(f, 0.72, 0.16, idx * 0.055));
    }

    playHeartReveal() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((f, idx) => this.playBell(f, 0.65, 0.15, idx * 0.06));
    }
  }

  window.noelAudio = new NoelAudio();
})();
