(() => {
  const MAX_GUESSES = 6;
  const WORD_LENGTH = 5;
  const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const STATUS_RANK = { absent: 1, present: 2, correct: 3 };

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
    peekButton: document.getElementById('peekButton'),
    setupMessage: document.getElementById('setupMessage'),
    board: document.getElementById('board'),
    guessForm: document.getElementById('guessForm'),
    guessInput: document.getElementById('guessInput'),
    submitGuess: document.getElementById('submitGuess'),
    keyboard: document.getElementById('keyboard'),
    gameMessage: document.getElementById('gameMessage'),
    attemptText: document.getElementById('attemptText'),
    muteButton: document.getElementById('muteButton'),
    muteIcon: document.getElementById('muteIcon'),
    endActions: document.getElementById('endActions'),
    newRoundButton: document.getElementById('newRoundButton'),
    toast: document.getElementById('toast'),
    confetti: document.getElementById('confetti'),
  };

  const state = {
    secret: '',
    guesses: [],
    current: '',
    gameOver: false,
    muted: localStorage.getItem('wordleMuted') === 'true',
    keyStatuses: {},
    audioContext: null,
  };

  function setMessage(element, text, kind = '') {
    element.textContent = text;
    element.className = `message ${kind}`.trim();
  }

  function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.remove('hidden');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => els.toast.classList.add('hidden'), 1900);
  }

  function initAudio() {
    if (state.audioContext || state.muted) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    state.audioContext = new AudioContext();
  }

  function playSound(type) {
    if (state.muted) return;
    initAudio();
    const ctx = state.audioContext;
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.exponentialRampToValueAtTime(type === 'win' ? 0.18 : 0.12, now + 0.02);
    master.gain.exponentialRampToValueAtTime(0.001, now + (type === 'win' ? 0.75 : 0.28));
    master.connect(ctx.destination);

    const patterns = {
      lock: [196, 246, 392],
      tap: [520],
      error: [180, 118],
      flip: [330, 415],
      win: [392, 494, 659, 880],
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

  function buildKeyboard() {
    els.keyboard.innerHTML = '';
    KEY_ROWS.forEach((letters, rowIndex) => {
      const row = document.createElement('div');
      row.className = 'key-row';
      if (rowIndex === 2) row.appendChild(makeKey('ENTER', 'wide'));
      [...letters].forEach(letter => row.appendChild(makeKey(letter)));
      if (rowIndex === 2) row.appendChild(makeKey('⌫', 'wide'));
      els.keyboard.appendChild(row);
    });
  }

  function makeKey(label, extra = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `key ${extra}`.trim();
    button.textContent = label;
    button.dataset.key = label;
    button.setAttribute('aria-label', label === '⌫' ? 'Backspace' : label === 'ENTER' ? 'Submit guess' : `Letter ${label}`);
    button.addEventListener('click', () => {
      if (label === 'ENTER') submitGuess();
      else if (label === '⌫') setCurrent(state.current.slice(0, -1));
      else addLetter(label);
    });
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
    els.guessInput.value = state.current;
  }

  function setCurrent(value) {
    if (state.gameOver) return;
    state.current = normalizeWord(value).slice(0, WORD_LENGTH);
    updateBoardTyping();
  }

  function addLetter(letter) {
    if (state.current.length >= WORD_LENGTH || state.gameOver) return;
    setCurrent(state.current + letter);
    playSound('tap');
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

  function updateAttemptText() {
    const next = Math.min(state.guesses.length + 1, MAX_GUESSES);
    els.attemptText.textContent = state.gameOver ? 'Round complete' : `Guess ${next} of ${MAX_GUESSES}`;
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
    if (state.gameOver) return;
    const guess = normalizeWord(state.current || els.guessInput.value);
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

    els.submitGuess.disabled = true;
    els.guessInput.disabled = true;
    const rowIndex = state.guesses.length;
    const statuses = scoreGuess(state.secret, guess);
    state.guesses.push({ word: guess, statuses });
    state.current = '';
    getTiles(rowIndex).forEach((tile, i) => { tile.textContent = guess[i]; tile.classList.add('filled'); });
    await revealRow(rowIndex, statuses);

    statuses.forEach((status, i) => setKeyStatus(guess[i], status));
    updateKeyboard();

    if (guess === state.secret) {
      state.gameOver = true;
      els.gameScreen.classList.add('round-over');
      setMessage(els.gameMessage, `Vault cracked! The secret word was ${state.secret}.`, 'success');
      showToast('🎉 Vault cracked!');
      playSound('win');
      launchConfetti();
      els.endActions.classList.remove('hidden');
    } else if (state.guesses.length >= MAX_GUESSES) {
      state.gameOver = true;
      els.gameScreen.classList.add('round-over');
      setMessage(els.gameMessage, `Out of guesses. The secret word was ${state.secret}.`, 'error');
      showToast('The vault opens...');
      playSound('lose');
      els.endActions.classList.remove('hidden');
    } else {
      setMessage(els.gameMessage, 'Good intel. Talk it out and make the next guess.');
      els.guessInput.disabled = false;
      els.submitGuess.disabled = false;
      els.guessInput.blur();
    }
    updateAttemptText();
  }

  function lockSecret(word) {
    state.secret = normalizeWord(word);
    state.guesses = [];
    state.current = '';
    state.keyStatuses = {};
    state.gameOver = false;
    els.guessInput.value = '';
    buildBoard();
    updateKeyboard();
    updateAttemptText();
    setMessage(els.gameMessage, 'Make your first guess. The secret word cannot be revealed early.');
    els.endActions.classList.add('hidden');
    els.guessInput.disabled = false;
    els.submitGuess.disabled = false;
    els.setupScreen.classList.add('hidden');
    els.gameScreen.classList.remove('hidden');
    els.gameScreen.classList.remove('round-over');
    els.secretInput.value = '';
    els.secretInput.type = 'password';
    els.peekButton.textContent = 'Peek';
    els.peekButton.setAttribute('aria-pressed', 'false');
    showToast('Secret word locked. Pass the phone!');
    playSound('lock');
    setTimeout(() => els.guessInput.blur(), 120);
  }

  function launchConfetti() {
    const colors = ['#38dcff', '#ff49d7', '#ffcc4d', '#39f79b', '#ffffff'];
    els.confetti.innerHTML = '';
    for (let i = 0; i < 90; i++) {
      const piece = document.createElement('i');
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.top = `${-10 - Math.random() * 20}%`;
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDelay = `${Math.random() * 0.45}s`;
      piece.style.transform = `rotate(${Math.random() * 360}deg)`;
      els.confetti.appendChild(piece);
    }
    setTimeout(() => { els.confetti.innerHTML = ''; }, 2600);
  }

  function resetToSetup() {
    state.secret = '';
    state.current = '';
    state.guesses = [];
    state.gameOver = false;
    state.keyStatuses = {};
    els.gameScreen.classList.add('hidden');
    els.gameScreen.classList.remove('round-over');
    els.setupScreen.classList.remove('hidden');
    setMessage(els.setupMessage, 'Use a real five-letter English word.');
    els.secretInput.focus();
  }

  function wireEvents() {
    document.addEventListener('pointerdown', initAudio, { once: true });
    els.muteButton.addEventListener('click', () => {
      state.muted = !state.muted;
      localStorage.setItem('wordleMuted', String(state.muted));
      syncMuteButton();
      if (!state.muted) playSound('tap');
    });

    els.peekButton.addEventListener('click', () => {
      const visible = els.secretInput.type === 'text';
      els.secretInput.type = visible ? 'password' : 'text';
      els.peekButton.textContent = visible ? 'Peek' : 'Hide';
      els.peekButton.setAttribute('aria-pressed', String(!visible));
      els.secretInput.focus();
    });

    els.secretInput.addEventListener('input', () => {
      els.secretInput.value = normalizeWord(els.secretInput.value).slice(0, WORD_LENGTH);
      setMessage(els.setupMessage, 'Use a real five-letter English word.');
    });

    els.secretForm.addEventListener('submit', event => {
      event.preventDefault();
      const word = normalizeWord(els.secretInput.value);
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

    els.guessInput.addEventListener('focus', () => els.guessInput.blur());
    els.guessInput.addEventListener('pointerdown', event => {
      event.preventDefault();
      els.guessInput.blur();
    });
    els.guessInput.addEventListener('input', () => {
      // The guessing field is display-only on touch devices so iOS never opens
      // the native keyboard. Guesses are entered through the app keyboard.
      els.guessInput.value = state.current;
    });
    els.guessForm.addEventListener('submit', event => {
      event.preventDefault();
      submitGuess();
    });
    els.newRoundButton.addEventListener('click', resetToSetup);

    document.addEventListener('keydown', event => {
      if (els.setupScreen.classList.contains('hidden') && !state.gameOver) {
        if (/^[a-z]$/i.test(event.key)) addLetter(event.key);
        else if (event.key === 'Backspace') setCurrent(state.current.slice(0, -1));
        else if (event.key === 'Enter') submitGuess();
      }
    });
  }

  buildBoard();
  buildKeyboard();
  syncMuteButton();
  wireEvents();
  loadWordList();
})();
