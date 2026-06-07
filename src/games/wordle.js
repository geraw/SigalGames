// Wordle (5 אותיות) implementation
import { targetWords, normalizeHebrewWord } from '../data/words.js';
import { showToast, showGameOverModal } from '../main.js';

export function initWordle(container) {
  let secretWord = "";
  let guesses = []; // Array of strings (guesses)
  let currentGuess = ""; // Active typing guess
  let isGameOver = false;
  
  // Status of letters for keyboard coloring
  let letterStatuses = {}; // { 'א': 'correct'/'present'/'absent' }

  // Virtual keyboard layout (adapted for Hebrew, right-to-left layout)
  const keyboardRows = [
    ["ק", "ר", "א", "ט", "ו", "ן", "ם", "פ"],
    ["ש", "ד", "ג", "כ", "ע", "י", "ח", "ל", "ך", "ף"],
    ["ז", "ס", "ב", "ה", "נ", "מ", "צ", "ת", "ץ"]
  ];

  // Helper to map final letters to standard ones for comparison
  const baseLetter = (char) => {
    const map = {
      'ם': 'מ',
      'ן': 'נ',
      'ץ': 'צ',
      'ף': 'פ',
      'ך': 'כ'
    };
    return map[char] || char;
  };

  function startNewGame() {
    const randomIndex = Math.floor(Math.random() * targetWords.length);
    secretWord = targetWords[randomIndex];
    guesses = [];
    currentGuess = "";
    isGameOver = false;
    letterStatuses = {};
    render();
  }

  function handleKeyPress(key) {
    if (isGameOver) return;

    if (key === 'Enter' || key === 'אישור') {
      submitGuess();
    } else if (key === 'Backspace' || key === 'מחק') {
      deleteLastLetter();
    } else if (/^[\u0590-\u05fe]$/.test(key)) {
      // It's a Hebrew letter
      addLetter(key);
    }
  }

  function addLetter(letter) {
    if (currentGuess.length < 5) {
      currentGuess += letter;
      renderActiveRow();
    }
  }

  function deleteLastLetter() {
    if (currentGuess.length > 0) {
      currentGuess = currentGuess.slice(0, -1);
      renderActiveRow();
    }
  }

  function submitGuess() {
    if (currentGuess.length !== 5) {
      showToast("אנא השלימו 5 אותיות");
      shakeActiveRow();
      return;
    }
    
    // Normalize word ending for the typed guess (e.g. mapping last letter to final letter if applicable)
    const normalizedGuess = normalizeHebrewWord(currentGuess);
    
    // Accept any 5-letter Hebrew input, but give a gentle warning if it is not in our secret pool
    // (This prevents users from getting stuck due to missing words in dictionary)
    guesses.push(normalizedGuess);
    
    // Calculate statuses for keyboard and tiles
    updateLetterStatuses(normalizedGuess);
    
    currentGuess = "";
    render();
    
    // Check win condition
    if (normalizedGuess === secretWord) {
      isGameOver = true;
      setTimeout(() => {
        showGameOverModal(
          true,
          "כל הכבוד!",
          `ניחשת את המילה הסודית "${secretWord}" ב-${guesses.length} ניסיונות! 🌟`,
          startNewGame
        );
      }, 1500);
      return;
    }
    
    // Check lose condition
    if (guesses.length === 6) {
      isGameOver = true;
      setTimeout(() => {
        showGameOverModal(
          false,
          "לא נורא!",
          `לא הצלחת לגלות את המילה. המילה הסודית הייתה: "${secretWord}". נסה שוב!`,
          startNewGame
        );
      }, 1500);
    }
  }

  function updateLetterStatuses(guess) {
    const secretNormalized = secretWord.split('');
    const guessNormalized = guess.split('');
    
    guessNormalized.forEach((char, index) => {
      const gBase = baseLetter(char);
      const sBase = baseLetter(secretNormalized[index]);
      
      let status = 'absent';
      if (gBase === sBase) {
        status = 'correct';
      } else if (secretNormalized.some(sChar => baseLetter(sChar) === gBase)) {
        status = 'present';
      }
      
      // Update key coloring (correct overrides present, present overrides absent)
      const currentStatus = letterStatuses[gBase];
      if (status === 'correct') {
        letterStatuses[gBase] = 'correct';
        letterStatuses[char] = 'correct'; // Also color the specific key typed
      } else if (status === 'present') {
        if (currentStatus !== 'correct') {
          letterStatuses[gBase] = 'present';
          letterStatuses[char] = 'present';
        }
      } else {
        if (currentStatus !== 'correct' && currentStatus !== 'present') {
          letterStatuses[gBase] = 'absent';
          letterStatuses[char] = 'absent';
        }
      }
    });
  }

  // Calculate grid tile colors
  function getTileStatus(guessWord, charIndex) {
    const char = guessWord[charIndex];
    const gBase = baseLetter(char);
    
    // Check if correct spot
    if (gBase === baseLetter(secretWord[charIndex])) {
      return 'correct';
    }
    
    // Handle duplicates carefully.
    // Count how many times this letter appears in secret word
    const secretLetterCount = secretWord.split('').filter(c => baseLetter(c) === gBase).length;
    if (secretLetterCount === 0) return 'absent';
    
    // Count correct positions for this letter in the guess
    let correctCount = 0;
    for (let i = 0; i < 5; i++) {
      if (baseLetter(guessWord[i]) === gBase && baseLetter(secretWord[i]) === gBase) {
        correctCount++;
      }
    }
    
    // Count how many times this letter appears before this position, which are NOT in correct positions
    let appearanceBefore = 0;
    for (let i = 0; i < charIndex; i++) {
      if (baseLetter(guessWord[i]) === gBase) {
        // Only count if it's not a correct position
        if (baseLetter(secretWord[i]) !== gBase) {
          appearanceBefore++;
        }
      }
    }
    
    // If correct spots + appearance before is less than secret letter count, it's present
    if (correctCount + appearanceBefore < secretLetterCount) {
      return 'present';
    }
    
    return 'absent';
  }

  function shakeActiveRow() {
    const activeRowEl = container.querySelector('.wordle-row.active');
    if (activeRowEl) {
      activeRowEl.classList.add('shake');
      activeRowEl.addEventListener('animationend', () => activeRowEl.classList.remove('shake'));
    }
  }

  function renderActiveRow() {
    const activeRowEl = container.querySelector('.wordle-row.active');
    if (!activeRowEl) return;
    
    const tiles = activeRowEl.querySelectorAll('.wordle-tile');
    tiles.forEach((tile, index) => {
      const letter = currentGuess[index] || "";
      tile.innerText = letter;
      if (letter) {
        tile.classList.add('typing');
      } else {
        tile.classList.remove('typing');
      }
    });
  }

  function render() {
    container.innerHTML = `
      <div class="game-title-header">
        <h2>5 אותיות</h2>
        <p>נחשו את המילה הסודית בת 5 האותיות ב-6 ניסיונות!</p>
      </div>
      
      <div class="wordle-wrapper">
        <div class="wordle-grid">
          ${Array.from({ length: 6 }).map((_, rowIndex) => {
            const guess = guesses[rowIndex];
            const isActive = rowIndex === guesses.length;
            const isTyped = rowIndex < guesses.length;
            
            return `
              <div class="wordle-row ${isActive ? 'active' : ''}">
                ${Array.from({ length: 5 }).map((_, charIndex) => {
                  let char = "";
                  let tileClass = "";
                  
                  if (isTyped) {
                    char = guess[charIndex];
                    tileClass = getTileStatus(guess, charIndex);
                  } else if (isActive) {
                    char = currentGuess[charIndex] || "";
                    if (char) tileClass = "typing";
                  }
                  
                  // Add cascading animation delays for tile reveals
                  const delayStyle = isTyped ? `style="animation-delay: ${charIndex * 200}ms;"` : "";
                  
                  return `
                    <div class="wordle-tile ${tileClass}" ${delayStyle}>
                      ${char}
                    </div>
                  `;
                }).join('')}
              </div>
            `;
          }).join('')}
        </div>
        
        <!-- Virtual Keyboard -->
        <div class="keyboard">
          ${keyboardRows.map(row => `
            <div class="keyboard-row">
              ${row.map(key => {
                const baseKey = baseLetter(key);
                const status = letterStatuses[baseKey] || '';
                return `
                  <button class="kb-key ${status}" data-key="${key}">
                    ${key}
                  </button>
                `;
              }).join('')}
            </div>
          `).join('')}
          <div class="keyboard-row">
            <button class="kb-key action-key" data-key="Enter">אישור</button>
            <button class="kb-key action-key" data-key="Backspace">מחק</button>
          </div>
        </div>
      </div>
    `;

    // Keyboard click handlers
    const keys = container.querySelectorAll('.kb-key');
    keys.forEach(k => {
      k.addEventListener('click', () => {
        const key = k.getAttribute('data-key');
        handleKeyPress(key);
      });
    });
  }

  // Physical keyboard listener
  const physicalKeyboardHandler = (e) => {
    if (isGameOver) return;
    
    const key = e.key;
    if (key === 'Enter') {
      handleKeyPress('Enter');
    } else if (key === 'Backspace') {
      handleKeyPress('Backspace');
    } else {
      // Check if it's a Hebrew letter
      // Hebrew letters in unicode are U+05D0 to U+05EA
      const charCode = key.charCodeAt(0);
      if (key.length === 1 && charCode >= 1488 && charCode <= 1514) {
        handleKeyPress(key);
      }
    }
  };

  document.addEventListener('keydown', physicalKeyboardHandler);
  
  // Initial Start
  startNewGame();

  // Return destructor
  return {
    destroy: () => {
      document.removeEventListener('keydown', physicalKeyboardHandler);
      container.innerHTML = '';
    }
  };
}
