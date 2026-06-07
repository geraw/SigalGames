// Cryptic Riddle (הגיונית) implementation
import { crypticRiddles } from '../data/crypticData.js';
import { showToast, showGameOverModal } from '../main.js';

export function initCryptic(container) {
  let activeRiddleIndex = 0;
  let userChars = []; // Array of letters entered by user
  let isSolved = false;
  let hintShown = false;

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

  function loadRiddle(index) {
    activeRiddleIndex = index;
    const riddle = crypticRiddles[activeRiddleIndex];
    userChars = Array(riddle.length).fill("");
    isSolved = false;
    hintShown = false;
    render();
    focusFirstInput();
  }

  function focusFirstInput() {
    setTimeout(() => {
      const inputs = container.querySelectorAll('.cryptic-char-input');
      if (inputs.length > 0) {
        inputs[inputs.length - 1].focus(); // In RTL, the first letter is the right-most, which is the last in LTR index order if not styled.
        // Actually, let's make the inputs list ordered. In HTML we'll write inputs from right to left or left to right.
        // Let's lay them out in standard LTR reading order (1st letter to last letter) and focus index 0.
        // To support Hebrew RTL typing, we lay them out from right to left in RTL direction, which means index 0 is on the right.
        // If we list them in DOM as 0, 1, 2... and direction: rtl, the browser naturally places index 0 on the right!
        // So inputs[0] is indeed the first letter!
        inputs[0].focus();
      }
    }, 100);
  }

  function handleInput(index, val, e) {
    // Only accept Hebrew characters
    const char = val.trim();
    if (char && !/^[\u0590-\u05fe]$/.test(char)) {
      userChars[index] = "";
      e.target.value = "";
      return;
    }
    
    userChars[index] = char;
    
    // Auto-focus next input (to the left in RTL, which is next index in DOM order)
    if (char && index < userChars.length - 1) {
      const inputs = container.querySelectorAll('.cryptic-char-input');
      inputs[index + 1].focus();
    }
    
    checkButtonsState();
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !userChars[index]) {
      // Focus previous input if empty
      if (index > 0) {
        const inputs = container.querySelectorAll('.cryptic-char-input');
        inputs[index - 1].focus();
        inputs[index - 1].value = "";
        userChars[index - 1] = "";
      }
    }
  }

  function checkButtonsState() {
    const checkBtn = container.querySelector('#cryptic-check');
    if (checkBtn) {
      checkBtn.disabled = userChars.some(c => !c);
    }
  }

  function verifyAnswer() {
    if (userChars.some(c => !c)) return;
    
    const riddle = crypticRiddles[activeRiddleIndex];
    const typedAnswer = userChars.join('');
    
    // Normalize both typed answer and correct answer for base letters comparison
    const normTyped = typedAnswer.split('').map(baseLetter).join('');
    const normCorrect = riddle.answer.split('').map(baseLetter).join('');
    
    if (normTyped === normCorrect) {
      isSolved = true;
      
      // Color all inputs green
      const inputs = container.querySelectorAll('.cryptic-char-input');
      inputs.forEach(input => input.classList.add('correct'));
      
      setTimeout(() => {
        showGameOverModal(
          true,
          "נכון מאוד!",
          `פתרת את הגדרת ההיגיון! התשובה הנכונה היא אכן "${riddle.answer}".`,
          () => loadRiddle((activeRiddleIndex + 1) % crypticRiddles.length)
        );
      }, 500);
    } else {
      // Shake inputs
      const inputsRow = container.querySelector('.cryptic-inputs-row');
      if (inputsRow) {
        inputsRow.classList.add('shake');
        inputsRow.addEventListener('animationend', () => inputsRow.classList.remove('shake'));
      }
      showToast("תשובה לא נכונה, נסו שוב!");
    }
  }

  function render() {
    const riddle = crypticRiddles[activeRiddleIndex];
    
    container.innerHTML = `
      <div class="game-title-header">
        <h2>הגיונית</h2>
        <p>פתרו את הגדרת ההיגיון היומית. היעזרו ברמז במידת הצורך!</p>
      </div>
      
      <div class="cryptic-wrapper">
        <div style="width: 100%; display: flex; justify-content: space-between; align-items: center;">
          <span>חידה:</span>
          <select id="riddle-selector" class="game-btn" style="padding: 0.3rem 1rem; border-radius: 10px; font-size: 0.9rem;">
            ${crypticRiddles.map((r, idx) => `
              <option value="${idx}" ${idx === activeRiddleIndex ? 'selected' : ''}>חידה מספר ${r.id}</option>
            `).join('')}
          </select>
        </div>
        
        <div class="cryptic-clue-card">
          <strong>הגדרה:</strong><br>
          <div style="font-size: 1.5rem; margin-top: 0.8rem; font-family: var(--font-header);">
            ${riddle.clue} (${riddle.length})
          </div>
        </div>
        
        <div class="cryptic-inputs-row" style="direction: rtl;">
          ${Array.from({ length: riddle.length }).map((_, index) => `
            <input 
              type="text" 
              class="cryptic-char-input" 
              maxlength="1" 
              data-index="${index}" 
              value="${userChars[index] || ''}"
              autocomplete="off"
            />
          `).join('')}
        </div>
        
        ${hintShown ? `
          <div class="hint-box">
            <strong>רמז:</strong> ${riddle.hint}
          </div>
        ` : ''}
        
        <div class="connections-controls">
          <button id="cryptic-check" class="game-btn primary-btn" disabled>בדוק תשובה</button>
          <button id="cryptic-hint" class="game-btn">רמז</button>
        </div>
      </div>
    `;

    // Dropdown change listener
    container.querySelector('#riddle-selector').addEventListener('change', (e) => {
      loadRiddle(parseInt(e.target.value));
    });

    // Inputs listeners
    const inputs = container.querySelectorAll('.cryptic-char-input');
    inputs.forEach(input => {
      const index = parseInt(input.getAttribute('data-index'));
      
      input.addEventListener('input', (e) => {
        handleInput(index, e.target.value, e);
      });
      
      input.addEventListener('keydown', (e) => {
        handleKeyDown(index, e);
      });
    });

    // Buttons listener
    container.querySelector('#cryptic-check').addEventListener('click', () => {
      verifyAnswer();
    });

    const hintBtn = container.querySelector('#cryptic-hint');
    hintBtn.addEventListener('click', () => {
      hintShown = true;
      render();
      focusFirstInput();
    });
    
    checkButtonsState();
  }

  // Initial load
  loadRiddle(activeRiddleIndex);

  // Return destructor
  return {
    destroy: () => {
      container.innerHTML = '';
    }
  };
}
