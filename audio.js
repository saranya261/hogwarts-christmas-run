class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmAudio = new Audio('theme.mp3');
    this.bgmAudio.loop = true;
    this.bgmAudio.volume = 0.5;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.startMusic();
  }

  startMusic() {
    if (this.muted) return;
    this.bgmAudio.play()
      .then(() => console.log('Playing theme.mp3!'))
      .catch((err) => console.warn('Could not play theme.mp3:', err));
  }

  toggleMute() {
    this.muted = !this.muted;
    this.bgmAudio.muted = this.muted;
    if (!this.muted) {
      this.startMusic();
    }
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', volume = 0.08) {
    if (this.muted || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  star() {
    this.playTone(880, 0.12, 'triangle', 0.09);
    setTimeout(() => this.playTone(1320, 0.18, 'sine', 0.07), 50);
  }

  jump() {
    this.playTone(260, 0.15, 'sine', 0.08);
    setTimeout(() => this.playTone(420, 0.15, 'sine', 0.05), 40);
  }

  slide() {
    this.playTone(180, 0.18, 'sawtooth', 0.04);
  }

  hit() {
    this.playTone(110, 0.3, 'sawtooth', 0.12);
  }

  powerup() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.2, 'triangle', 0.08), i * 60);
    });
  }
}