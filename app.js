(() => {
  const MAX_GUESSES = 6;
  const WORD_LENGTH = 5;
  const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const STATUS_RANK = { absent: 1, present: 2, correct: 3 };
  const VICTORY_REWARDS = [
    { name: 'Legendary', stars: 6, className: 'reward-tier-1', color: '#ffe05c' },
    { name: 'Masterful', stars: 5, className: 'reward-tier-2', color: '#7cecff' },
    { name: 'Brilliant', stars: 4, className: 'reward-tier-3', color: '#ff74e1' },
    { name: 'Great Solve', stars: 3, className: 'reward-tier-4', color: '#ffcc4d' },
    { name: 'Nice Save', stars: 2, className: 'reward-tier-5', color: '#5ae197' },
    { name: 'Close Call', stars: 1, className: 'reward-tier-6', color: '#a4b4dc' },
  ];
  const REWARD_TIER_CLASSES = VICTORY_REWARDS.map(reward => reward.className);

  const fallbackWords = ['ABOUT', 'ABOVE', 'APPLE', 'BRAVE', 'CANDY', 'CRANE', 'DREAM', 'FLAME', 'GHOST', 'HOUSE', 'LIGHT', 'MUSIC', 'PARTY', 'PLANT', 'ROBOT', 'SMILE', 'SPACE', 'TIGER', 'WATER', 'WORLD'];
  let allWords = new Set(fallbackWords);
  let loadedWordCount = fallbackWords.length;

  async function loadWordList() {
    try {
      const response = await fetch('words.txt', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      const words = text.split(/\s+/).map(w => w.trim().toUpperCase()).filter(w => /^[A-Z]{5}$/.test(w));
      if (words.length < 1000) throw new Error('word list looked too small');
      allWords = new Set(words);
      loadedWordCount = allWords.size;
      setMessage(els.setupMessage, `${loadedWordCount.toLocaleString()} valid five-letter words loaded. Enter the secret word.`);
    } catch (error) {
      console.warn('Using small fallback word list because words.txt could not be loaded:', error);
      setMessage(els.setupMessage, 'Word list could not load, so a small fallback list is active. Use the local server instructions instead of opening the file directly.', 'error');
    }
  }

  function normalizeWord(value) {
    return String(value || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
  }

  function isValidWord(value) {
    const word = normalizeWord(value);
    return word.length === WORD_LENGTH && allWords.has(word);
  }

  function scoreGuess(secret, guess) {
    secret = normalizeWord(secret);
    guess = normalizeWord(guess);
    const result = Array(WORD_LENGTH).fill('absent');
    const remaining = {};

    for (let i = 0; i < WORD_LENGTH; i++) {
      if (guess[i] === secret[i]) {
        result[i] = 'correct';
      } else {
        remaining[secret[i]] = (remaining[secret[i]] || 0) + 1;
      }
    }

    for (let i = 0; i < WORD_LENGTH; i++) {
      if (result[i] === 'correct') continue;
      const letter = guess[i];
      if (remaining[letter] > 0) {
        result[i] = 'present';
        remaining[letter] -= 1;
      }
    }
    return result;
  }

  const logic = { normalizeWord, isValidWord, scoreGuess, MAX_GUESSES, WORD_LENGTH };
  window.WordleLogic = logic;
  window.SecretWordleLogic = logic;

  const els = {
    setupScreen: document.getElementById('setupScreen'),
    gameScreen: document.getElementById('gameScreen'),
    secretForm: document.getElementById('secretForm'),
    secretInput: document.getElementById('secretInput'),
    secretBackspaceButton: document.getElementById('secretBackspaceButton'),
    secretKeyboard: document.getElementById('secretKeyboard'),
    submitSecret: document.getElementById('submitSecret'),
    peekButton: document.getElementById('peekButton'),
    setupMessage: document.getElementById('setupMessage'),
    board: document.getElementById('board'),
    guessForm: document.getElementById('guessForm'),
    guessInput: document.getElementById('guessInput'),
    backspaceButton: document.getElementById('backspaceButton'),
    submitGuess: document.getElementById('submitGuess'),
    keyboard: document.getElementById('keyboard'),
    gameMessage: document.getElementById('gameMessage'),
    muteButton: document.getElementById('muteButton'),
    muteIcon: document.getElementById('muteIcon'),
    newRoundButton: document.getElementById('newRoundButton'),
    victoryCelebration: document.getElementById('victoryCelebration'),
    victoryTitle: document.getElementById('victoryTitle'),
    victoryWord: document.getElementById('victoryWord'),
    victoryStats: document.getElementById('victoryStats'),
    victoryStars: document.getElementById('victoryStars'),
    victoryNewGame: document.getElementById('victoryNewGame'),
    toast: document.getElementById('toast'),
    confetti: document.getElementById('confetti'),
  };

  const state = {
    secret: '',
    secretDraft: '',
    secretVisible: false,
    guesses: [],
    current: '',
    gameOver: false,
    isSubmitting: false,
    muted: localStorage.getItem('wordleMuted') === 'true',
    keyStatuses: {},
    audioContext: null,
  };

  function setMessage(element, text, kind = '') {
    element.textContent = text;
    if (element === els.gameMessage) return;
    element.className = `message ${kind}`.trim();
  }

  function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.remove('hidden');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => els.toast.classList.add('hidden'), 1900);
  }

  function hideToast() {
    clearTimeout(showToast.timer);
    els.toast.classList.add('hidden');
  }

  function initAudio() {
    if (state.audioContext || state.muted) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    state.audioContext = new AudioContext();
  }

  function playSound(type, rewardStars = 0) {
    if (state.muted) return;
    initAudio();
    const ctx = state.audioContext;
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.exponentialRampToValueAtTime(type === 'win' ? 0.18 : 0.12, now + 0.02);
    const winNotes = [392, 494, 659, 784, 988, 1175, 1318, 1568];
    const winNoteCount = Math.min(winNotes.length, 3 + Math.max(1, rewardStars));
    const soundDuration = type === 'win' ? 0.34 + winNoteCount * 0.09 : 0.28;
    master.gain.exponentialRampToValueAtTime(0.001, now + soundDuration);
    master.connect(ctx.destination);

    const patterns = {
      lock: [196, 246, 392],
      tap: [520],
      error: [180, 118],
      flip: [330, 415],
      win: winNotes.slice(0, winNoteCount),
      lose: [220, 185, 147],
    };
    const wave = type === 'error' || type === 'lose' ? 'sawtooth' : 'triangle';
    (patterns[type] || patterns.tap).forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + index * 0.085;
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);
      if (type === 'lock') osc.frequency.exponentialRampToValueAtTime(freq * 0.7, start + 0.11);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.7, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      osc.connect(gain).connect(master);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  function syncMuteButton() {
    els.muteButton.setAttribute('aria-pressed', String(state.muted));
    els.muteButton.setAttribute('aria-label', state.muted ? 'Unmute sound effects' : 'Mute sound effects');
    els.muteIcon.textContent = state.muted ? '🔇' : '🔊';
  }

  function buildBoard() {
    els.board.innerHTML = '';
    for (let row = 0; row < MAX_GUESSES; row++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'row';
      rowEl.setAttribute('role', 'row');
      for (let col = 0; col < WORD_LENGTH; col++) {
        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.setAttribute('role', 'gridcell');
        tile.setAttribute('aria-label', `Row ${row + 1}, letter ${col + 1}`);
        rowEl.appendChild(tile);
      }
      els.board.appendChild(rowEl);
    }
  }

  function buildKeyboard(container, onLetter) {
    container.innerHTML = '';
    KEY_ROWS.forEach(letters => {
      const row = document.createElement('div');
      row.className = 'key-row';
      [...letters].forEach(letter => row.appendChild(makeKey(letter, onLetter)));
      container.appendChild(row);
    });
  }

  function triggerHapticFeedback() {
    if (typeof navigator.vibrate !== 'function') return;
    try {
      navigator.vibrate(8);
    } catch (error) {
      // Vibration is best-effort and may be blocked by the browser or device.
    }
  }

  function showKeyFeedback(button) {
    triggerHapticFeedback();

    if (typeof button.animate === 'function') {
      if (button.keyFeedbackAnimation) button.keyFeedbackAnimation.cancel();
      button.keyFeedbackAnimation = button.animate([
        {
          transform: 'scale(1)',
          filter: 'brightness(1)',
          borderColor: 'rgba(255,255,255,.12)',
          boxShadow: 'inset 0 -2px 0 rgba(0,0,0,.18), 0 0 0 rgba(56,220,255,0)',
        },
        {
          transform: 'scale(.91)',
          filter: 'brightness(1.5)',
          borderColor: 'rgba(135,238,255,.95)',
          boxShadow: 'inset 0 0 12px rgba(255,255,255,.3), 0 0 0 2px rgba(56,220,255,.65), 0 0 18px rgba(56,220,255,.95), 0 0 34px rgba(93,117,255,.8), 0 0 46px rgba(255,73,215,.48)',
          offset: .34,
        },
        {
          transform: 'scale(1)',
          filter: 'brightness(1)',
          borderColor: 'rgba(255,255,255,.12)',
          boxShadow: 'inset 0 -2px 0 rgba(0,0,0,.18), 0 0 16px rgba(56,220,255,0)',
        },
      ], {
        duration: 190,
        easing: 'cubic-bezier(.2,.8,.2,1)',
      });
      return;
    }

    button.classList.remove('key-pressed');
    // Restart the fallback animation when the same key is tapped repeatedly.
    void button.offsetWidth;
    button.classList.add('key-pressed');
  }

  function makeKey(label, onLetter) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'key';
    button.textContent = label;
    button.dataset.key = label;
    button.setAttribute('aria-label', `Letter ${label}`);
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      showKeyFeedback(button);
      onLetter(label);
    });
    button.addEventListener('click', event => {
      // Keyboard and assistive-technology activation does not have a pointer
      // click count, so keep that path without duplicating pointer presses.
      if (event.detail === 0) {
        showKeyFeedback(button);
        onLetter(label);
      }
    });
    button.addEventListener('animationend', () => button.classList.remove('key-pressed'));
    return button;
  }

  function getTiles(rowIndex) {
    return [...els.board.children[rowIndex].children];
  }

  function updateBoardTyping() {
    for (let row = 0; row < MAX_GUESSES; row++) {
      const tiles = getTiles(row);
      const word = state.guesses[row]?.word || (row === state.guesses.length && !state.gameOver ? state.current : '');
      tiles.forEach((tile, index) => {
        if (!state.guesses[row]) {
          tile.textContent = word[index] || '';
          tile.className = `tile ${word[index] ? 'filled' : ''}`.trim();
        }
      });
    }
    els.guessInput.textContent = state.current;
    els.guessInput.setAttribute('aria-label', state.current ? `Current guess: ${state.current}` : 'Current guess is empty');
    syncSubmitButton();
  }

  function syncSubmitButton() {
    const disabled = state.gameOver || state.isSubmitting || state.current.length !== WORD_LENGTH;
    els.submitGuess.disabled = disabled;
    els.backspaceButton.disabled = state.gameOver || state.isSubmitting || state.current.length === 0;
  }

  function renderSecretDraft() {
    els.secretInput.textContent = state.secretVisible ? state.secretDraft : '•'.repeat(state.secretDraft.length);
    els.secretInput.setAttribute('aria-label', state.secretDraft ? `Secret word: ${state.secretDraft.length} letters entered` : 'Secret word is empty');
    els.secretBackspaceButton.disabled = state.secretDraft.length === 0;
    els.peekButton.disabled = state.secretDraft.length === 0;
    els.submitSecret.disabled = state.secretDraft.length !== WORD_LENGTH;
    els.peekButton.textContent = state.secretVisible ? 'Hide' : 'Peek';
    els.peekButton.setAttribute('aria-pressed', String(state.secretVisible));
  }

  function setSecretDraft(value) {
    state.secretDraft = normalizeWord(value).slice(0, WORD_LENGTH);
    if (!state.secretDraft) state.secretVisible = false;
    renderSecretDraft();
    setMessage(els.setupMessage, 'Use a real five-letter English word.');
  }

  function addSecretLetter(letter) {
    if (state.secretDraft.length >= WORD_LENGTH) return;
    setSecretDraft(state.secretDraft + letter);
    scheduleTapSound();
  }

  function scheduleTapSound() {
    if (scheduleTapSound.frame) return;
    scheduleTapSound.frame = requestAnimationFrame(() => {
      scheduleTapSound.frame = null;
      playSound('tap');
    });
  }

  function setCurrent(value) {
    if (state.gameOver || state.isSubmitting) return;
    state.current = normalizeWord(value).slice(0, WORD_LENGTH);
    updateBoardTyping();
  }

  function addLetter(letter) {
    if (state.current.length >= WORD_LENGTH || state.gameOver || state.isSubmitting) return;
    setCurrent(state.current + letter);
    scheduleTapSound();
  }

  function updateKeyboard() {
    [...els.keyboard.querySelectorAll('.key')].forEach(key => {
      const letter = key.dataset.key;
      key.classList.remove('correct', 'present', 'absent');
      if (state.keyStatuses[letter]) key.classList.add(state.keyStatuses[letter]);
    });
  }

  function setKeyStatus(letter, status) {
    const existing = state.keyStatuses[letter];
    if (!existing || STATUS_RANK[status] > STATUS_RANK[existing]) state.keyStatuses[letter] = status;
  }

  async function revealRow(rowIndex, statuses) {
    const tiles = getTiles(rowIndex);
    for (let i = 0; i < WORD_LENGTH; i++) {
      await new Promise(resolve => setTimeout(resolve, 120));
      tiles[i].classList.add('reveal', statuses[i]);
      tiles[i].setAttribute('aria-label', `${tiles[i].textContent}: ${statuses[i]}`);
      playSound('flip');
    }
  }

  async function submitGuess() {
    if (state.gameOver || state.isSubmitting) return;
    const guess = normalizeWord(state.current);
    if (guess.length !== WORD_LENGTH) {
      setMessage(els.gameMessage, 'The vault needs exactly 5 letters.', 'error');
      showToast('Enter 5 letters');
      playSound('error');
      return;
    }
    if (!isValidWord(guess)) {
      setMessage(els.gameMessage, 'That is not in the real-word list. Try another word.', 'error');
      showToast('Not a valid word');
      playSound('error');
      return;
    }
    if (state.guesses.some(previous => previous.word === guess)) {
      setCurrent('');
      setMessage(els.gameMessage, 'You already guessed that word. Try a different one.', 'error');
      showToast('Already guessed');
      playSound('error');
      return;
    }

    hideToast();
    state.isSubmitting = true;
    syncSubmitButton();
    const rowIndex = state.guesses.length;
    const statuses = scoreGuess(state.secret, guess);
    state.guesses.push({ word: guess, statuses });
    state.current = '';
    els.guessInput.textContent = '';
    els.guessInput.setAttribute('aria-label', 'Current guess is empty');
    getTiles(rowIndex).forEach((tile, i) => { tile.textContent = guess[i]; tile.classList.add('filled'); });
    await revealRow(rowIndex, statuses);

    statuses.forEach((status, i) => setKeyStatus(guess[i], status));
    updateKeyboard();

    if (guess === state.secret) {
      const reward = getVictoryReward(state.guesses.length);
      state.gameOver = true;
      els.gameScreen.classList.add('round-over');
      setMessage(els.gameMessage, `You solved it! The secret word was ${state.secret}.`, 'success');
      playSound('win', reward.stars);
      launchConfetti(reward);
      showVictory(state.secret, state.guesses.length, reward);
    } else if (state.guesses.length >= MAX_GUESSES) {
      state.gameOver = true;
      els.gameScreen.classList.add('round-over');
      els.gameScreen.classList.remove('won');
      setMessage(els.gameMessage, `Out of guesses. The secret word was ${state.secret}.`, 'error');
      showToast('The vault opens...');
      playSound('lose');
    } else {
      setMessage(els.gameMessage, 'Good intel. Talk it out and make the next guess.');
    }
    state.isSubmitting = false;
    syncSubmitButton();
  }

  function lockSecret(word) {
    hideToast();
    hideVictory();
    state.secret = normalizeWord(word);
    state.secretDraft = '';
    state.secretVisible = false;
    state.guesses = [];
    state.current = '';
    state.keyStatuses = {};
    state.gameOver = false;
    state.isSubmitting = false;
    els.guessInput.textContent = '';
    els.guessInput.setAttribute('aria-label', 'Current guess is empty');
    buildBoard();
    updateKeyboard();
    setMessage(els.gameMessage, 'Make your first guess.');
    els.newRoundButton.classList.remove('hidden');
    syncSubmitButton();
    els.setupScreen.classList.add('hidden');
    els.gameScreen.classList.remove('hidden');
    els.gameScreen.classList.remove('round-over');
    renderSecretDraft();
    playSound('lock');
  }

  function getVictoryReward(guessCount) {
    return VICTORY_REWARDS[Math.min(Math.max(guessCount, 1), MAX_GUESSES) - 1];
  }

  function showVictory(word, guessCount, reward = getVictoryReward(guessCount)) {
    clearTimeout(showVictory.focusTimer);
    els.victoryCelebration.classList.remove(...REWARD_TIER_CLASSES);
    els.victoryCelebration.classList.add(reward.className);
    els.victoryTitle.textContent = reward.name;
    els.victoryWord.innerHTML = '';
    [...word].forEach((letter, index) => {
      const tile = document.createElement('span');
      tile.className = 'victory-letter';
      tile.textContent = letter;
      tile.style.setProperty('--i', index);
      tile.setAttribute('aria-hidden', 'true');
      els.victoryWord.appendChild(tile);
    });
    els.victoryWord.setAttribute('aria-label', `Winning word: ${word}`);
    const guessLabel = `${guessCount} ${guessCount === 1 ? 'guess' : 'guesses'}`;
    const starLabel = `${reward.stars} ${reward.stars === 1 ? 'star' : 'stars'}`;
    els.victoryStats.textContent = `${guessLabel} · ${starLabel}`;
    [...els.victoryStars.children].forEach((star, index) => star.classList.toggle('filled', index < reward.stars));
    els.victoryStars.setAttribute('aria-label', `${reward.name}: solved in ${guessLabel}, awarded ${starLabel}`);
    els.victoryCelebration.classList.remove('hidden');
    els.victoryCelebration.setAttribute('aria-hidden', 'false');
    els.gameScreen.classList.add('won');
    els.newRoundButton.classList.add('hidden');

    if (typeof navigator.vibrate === 'function') {
      try {
        const pattern = [];
        for (let i = 0; i < reward.stars; i++) pattern.push(28 + i * 4, 34);
        pattern.push(120);
        navigator.vibrate(pattern);
      } catch (error) {
        // Victory vibration is best-effort and may be blocked by the browser.
      }
    }

    showVictory.focusTimer = setTimeout(() => els.victoryNewGame.focus({ preventScroll: true }), 1300);
  }

  function hideVictory() {
    clearTimeout(showVictory.focusTimer);
    els.victoryCelebration.classList.add('hidden');
    els.victoryCelebration.setAttribute('aria-hidden', 'true');
    els.victoryCelebration.classList.remove(...REWARD_TIER_CLASSES);
    els.victoryWord.innerHTML = '';
    [...els.victoryStars.children].forEach(star => star.classList.remove('filled'));
    els.gameScreen.classList.remove('won');
  }

  function launchConfetti(reward = getVictoryReward(3)) {
    const colors = [reward.color, '#38dcff', '#ff49d7', '#ffcc4d', '#39f79b', '#ffffff'];
    const pieceCount = 75 + reward.stars * 18;
    clearTimeout(launchConfetti.timer);
    els.confetti.innerHTML = '';
    for (let i = 0; i < pieceCount; i++) {
      const piece = document.createElement('i');
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.top = `${-10 - Math.random() * 20}%`;
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.width = `${5 + Math.random() * 7}px`;
      piece.style.height = `${8 + Math.random() * 13}px`;
      piece.style.animationDelay = `${Math.random() * 0.8}s`;
      piece.style.animationDuration = `${2.5 + Math.random() * 1.8}s`;
      piece.style.setProperty('--confetti-drift', `${-18 + Math.random() * 36}vw`);
      piece.style.setProperty('--confetti-spin', `${540 + Math.random() * 900}deg`);
      els.confetti.appendChild(piece);
    }
    launchConfetti.timer = setTimeout(() => { els.confetti.innerHTML = ''; }, 3600 + reward.stars * 260);
  }

  function resetToSetup() {
    hideToast();
    hideVictory();
    clearTimeout(launchConfetti.timer);
    els.confetti.innerHTML = '';
    state.secret = '';
    state.secretDraft = '';
    state.secretVisible = false;
    state.current = '';
    state.guesses = [];
    state.gameOver = false;
    state.isSubmitting = false;
    state.keyStatuses = {};
    els.gameScreen.classList.add('hidden');
    els.gameScreen.classList.remove('round-over');
    els.newRoundButton.classList.add('hidden');
    els.setupScreen.classList.remove('hidden');
    setMessage(els.setupMessage, 'Use a real five-letter English word.');
    renderSecretDraft();
  }

  function wireEvents() {
    document.addEventListener('pointerdown', initAudio, { once: true });
    document.addEventListener('dblclick', event => event.preventDefault(), { passive: false });
    document.addEventListener('gesturestart', event => event.preventDefault(), { passive: false });
    els.muteButton.addEventListener('click', () => {
      state.muted = !state.muted;
      localStorage.setItem('wordleMuted', String(state.muted));
      syncMuteButton();
      if (!state.muted) playSound('tap');
    });

    els.peekButton.addEventListener('click', () => {
      state.secretVisible = !state.secretVisible;
      renderSecretDraft();
    });

    els.secretBackspaceButton.addEventListener('click', () => setSecretDraft(state.secretDraft.slice(0, -1)));

    els.secretForm.addEventListener('submit', event => {
      event.preventDefault();
      const word = normalizeWord(state.secretDraft);
      if (word.length !== WORD_LENGTH) {
        setMessage(els.setupMessage, 'The secret word must be exactly 5 letters.', 'error');
        playSound('error');
        return;
      }
      if (!isValidWord(word)) {
        setMessage(els.setupMessage, 'That secret word is not in the real-word list.', 'error');
        playSound('error');
        return;
      }
      lockSecret(word);
    });

    els.guessForm.addEventListener('submit', event => {
      event.preventDefault();
      submitGuess();
    });
    els.backspaceButton.addEventListener('click', () => setCurrent(state.current.slice(0, -1)));
    els.newRoundButton.addEventListener('click', () => {
      if (!state.gameOver && !window.confirm('Start a new game? The current round will be lost.')) return;
      resetToSetup();
    });
    els.victoryNewGame.addEventListener('click', () => {
      playSound('tap');
      resetToSetup();
    });

    document.addEventListener('keydown', event => {
      if (els.setupScreen.classList.contains('hidden') && !state.gameOver) {
        if (/^[a-z]$/i.test(event.key)) {
          addLetter(event.key);
        } else if (event.key === 'Backspace') {
          event.preventDefault();
          setCurrent(state.current.slice(0, -1));
        } else if (event.key === 'Enter' && !els.submitGuess.disabled) {
          event.preventDefault();
          submitGuess();
        }
      } else if (!els.setupScreen.classList.contains('hidden')) {
        if (/^[a-z]$/i.test(event.key)) {
          addSecretLetter(event.key);
        } else if (event.key === 'Backspace') {
          event.preventDefault();
          setSecretDraft(state.secretDraft.slice(0, -1));
        } else if (event.key === 'Enter' && !els.submitSecret.disabled) {
          event.preventDefault();
          els.secretForm.requestSubmit();
        }
      }
    });
  }

  buildBoard();
  buildKeyboard(els.keyboard, addLetter);
  buildKeyboard(els.secretKeyboard, addSecretLetter);
  renderSecretDraft();
  syncSubmitButton();
  syncMuteButton();
  wireEvents();
  loadWordList();
})();
