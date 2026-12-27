/* LEVEL 2: THE ENCHANTED SLIP */
class ZipPuzzle {
  constructor(onComplete) {
    this.onComplete = onComplete;
    this.cardEl = document.getElementById('slip-card');
    this.roundEl = document.getElementById('slip-round-label');
    this.inputWrap = document.getElementById('slip-input-wrap');
    this.inputEl = document.getElementById('slip-input');
    this.statusEl = document.getElementById('puzzle-status');
    this.openBtn = document.getElementById('slip-open-btn');
    this.submitBtn = document.getElementById('slip-submit-btn');
    this.peekBtn = document.getElementById('slip-peek-btn');

    this.round = 1;
    this.maxRounds = 3;
    this.currentCode = '';
    this.flashTimer = null;

    this.openBtn.onclick = () => this.showSlip();
    this.peekBtn.onclick = () => this.showSlip();
    this.submitBtn.onclick = () => this.checkAnswer();
    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.checkAnswer();
    });
  }

  reset() {
    clearTimeout(this.flashTimer);
    this.round = 1;
    this.prepareRound();
  }

  generateCode(digits) {
    let code = '';
    for (let i = 0; i < digits; i++) code += Math.floor(Math.random() * 10);
    return code;
  }

  prepareRound() {
    const digits = 3 + this.round;
    this.currentCode = this.generateCode(digits);
    this.roundEl.textContent = `Round ${this.round} / ${this.maxRounds} (${digits} digits) — Click "Open Slip" for a glance!`;
    this.statusEl.textContent = '';
    this.inputEl.value = '';
    this.inputWrap.classList.add('hidden');
    this.openBtn.classList.remove('hidden');
    this.cardEl.style.background = 'linear-gradient(135deg, #2b1f14, #1a120b)';
    this.cardEl.style.color = '#ffd56b';
    this.cardEl.textContent = 'SEALED';
  }

  showSlip() {
    clearTimeout(this.flashTimer);
    this.openBtn.classList.add('hidden');
    this.inputWrap.classList.add('hidden');
    this.statusEl.textContent = 'Look closely!';
    this.cardEl.style.background = 'linear-gradient(135deg, #f5e6c4, #e3c891)';
    this.cardEl.style.color = '#2b180a';
    this.cardEl.style.transform = 'scale(1.06)';
    this.cardEl.textContent = this.currentCode;

    this.flashTimer = setTimeout(() => {
      this.cardEl.style.background = 'linear-gradient(135deg, #2b1f14, #1a120b)';
      this.cardEl.style.color = '#ffd56b';
      this.cardEl.style.transform = 'scale(1)';
      this.cardEl.textContent = '✦ ✦ ✦';
      this.statusEl.textContent = 'The slip is sealed! Enter the magic number:';
      this.inputWrap.classList.remove('hidden');
      this.inputEl.focus();
    }, 500);
  }

  checkAnswer() {
    const val = this.inputEl.value.trim();
    if (!val) return;
    if (val === this.currentCode) {
      celebrateSmall('✨ Brilliant!', this.cardEl);
      if (this.round >= this.maxRounds) {
        this.statusEl.textContent = '✨ Correct! Baubles & Tinsel Unlocked!';
        this.inputWrap.classList.add('hidden');
        setTimeout(() => this.onComplete(), 800);
      } else {
        this.statusEl.textContent = 'Correct! Preparing next slip...';
        this.inputWrap.classList.add('hidden');
        this.round++;
        setTimeout(() => this.prepareRound(), 850);
      }
    } else {
      this.statusEl.textContent = 'Not quite! Click "Peek Again" to glance at the slip.';
      this.inputEl.value = '';
      this.inputEl.focus();
    }
  }
}

/* LEVEL 3: SNOWFLAKE MATCH (MEMORY PAIRS) */
class CandleMemoryGame {
  constructor(sound, onComplete) {
    this.sound = sound;
    this.onComplete = onComplete;
    this.gridEl = document.getElementById('match-grid');
    this.statusEl = document.getElementById('memory-status');
    this.symbols = ['🦉', '⚡', '🎄', '🕯️', '🎁', '⭐'];
    this.cards = [];
    this.flipped = [];
    this.matched = 0;
    this.locked = false;
  }

  start() {
    this.flipped = [];
    this.matched = 0;
    this.locked = false;
    this.statusEl.textContent = 'Pairs found: 0 / 6';

    const deck = [...this.symbols, ...this.symbols];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    this.gridEl.innerHTML = '';
    this.cards = deck.map((symbol, idx) => {
      const btn = document.createElement('button');
      btn.style.cssText = 'width:76px;height:76px;padding:0;font-size:2rem;border-radius:8px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#1b2838,#0e1621);border:1.5px solid #c9a35d;color:#f0d290;text-transform:none;';
      btn.textContent = '❄️';
      btn.dataset.symbol = symbol;
      btn.dataset.index = idx;
      btn.addEventListener('click', () => this.flipCard(btn));
      this.gridEl.appendChild(btn);
      return btn;
    });
  }

  flipCard(btn) {
    if (this.locked || btn.classList.contains('matched') || this.flipped.includes(btn)) return;
    btn.textContent = btn.dataset.symbol;
    btn.style.background = 'linear-gradient(135deg, #3c3120, #231c12)';
    btn.style.borderColor = '#ffd56b';
    this.sound.playTone(440, 0.08, 'sine', 0.06);
    this.flipped.push(btn);

    if (this.flipped.length === 2) {
      this.locked = true;
      const [first, second] = this.flipped;
      if (first.dataset.symbol === second.dataset.symbol) {
        celebrateSmall('✨ Match!', second);
        first.classList.add('matched');
        second.classList.add('matched');
        first.style.boxShadow = '0 0 14px rgba(255, 213, 107, 0.65)';
        second.style.boxShadow = '0 0 14px rgba(255, 213, 107, 0.65)';
        this.matched++;
        this.sound.star();
        this.flipped = [];
        this.locked = false;

        if (this.matched === this.symbols.length) {
          this.statusEl.textContent = '✨ All pairs matched! Fairy Lights Unlocked!';
          setTimeout(() => this.onComplete(), 800);
        } else {
          this.statusEl.textContent = `Pairs found: ${this.matched} / 6`;
        }
      } else {
        this.sound.hit();
        setTimeout(() => {
          [first, second].forEach((c) => {
            c.textContent = '❄️';
            c.style.background = 'linear-gradient(135deg, #1b2838, #0e1621)';
            c.style.borderColor = '#c9a35d';
          });
          this.flipped = [];
          this.locked = false;
        }, 500);
      }
    }
  }
}

/* LEVEL 4: WINGARDIUM LEVIOSA (STAR TIMING) */
class StarTimingGame {
  constructor(sound, onComplete) {
    this.sound = sound;
    this.onComplete = onComplete;
    this.ringEl = document.getElementById('timing-ring');
    this.statusEl = document.getElementById('timing-status');
    this.btnEl = document.getElementById('timing-cast-btn');
    this.hits = 0;
    this.goal = 3;
    this.size = 180;
    this.running = false;
    this.raf = null;
    this.btnEl.onclick = () => this.cast();
  }

  start() {
    this.hits = 0;
    this.size = 180;
    this.running = true;
    this.statusEl.textContent = `Hits: 0 / ${this.goal} — Cast when the ring hits the gold circle!`;
    this.loop();
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
  }

  loop() {
    if (!this.running) return;
    this.size -= 1.85;
    if (this.size < 40) this.size = 180;
    this.ringEl.style.width = `${this.size}px`;
    this.ringEl.style.height = `${this.size}px`;
    this.raf = requestAnimationFrame(() => this.loop());
  }

  cast() {
    if (!this.running) return;
    if (this.size >= 68 && this.size <= 112) {
      celebrateSmall(`⭐ Great Cast! (${this.hits + 1}/${this.goal})`, this.ringEl);
      this.hits++;
      this.sound.star();
      this.size = 180;
      if (this.hits >= this.goal) {
        this.stop();
        this.statusEl.textContent = '⭐ Grand Golden Star Placed!';
        setTimeout(() => this.onComplete(), 800);
      } else {
        this.statusEl.textContent = `Great cast! Hits: ${this.hits} / ${this.goal}`;
      }
    } else {
      this.sound.hit();
      this.statusEl.textContent = `Missed! Wait for the gold circle (${this.hits}/${this.goal})`;
    }
  }
}