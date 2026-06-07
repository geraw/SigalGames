// Connections Game (מה הקשר) implementation
import { connectionsPuzzles } from '../data/connectionsData.js';
import { showToast, showGameOverModal } from '../main.js';

export function initConnections(container) {
  let activePuzzleIndex = 0;
  let selectedWords = [];
  let solvedGroups = []; // Indices of groups solved (0, 1, 2, 3)
  let mistakesRemaining = 4;
  let wordsGrid = []; // Flat list of active words {text, groupIndex}

  // Load the puzzle
  function loadPuzzle(index) {
    activePuzzleIndex = index;
    const puzzle = connectionsPuzzles[activePuzzleIndex];
    selectedWords = [];
    solvedGroups = [];
    mistakesRemaining = 4;
    
    // Prepare words
    wordsGrid = [];
    puzzle.groups.forEach((group, gIndex) => {
      group.words.forEach(word => {
        wordsGrid.push({ text: word, groupIndex: gIndex });
      });
    });
    
    shuffleGrid();
    render();
  }

  function shuffleGrid() {
    // Only shuffle unsolved words
    const unsolvedWords = wordsGrid.filter(w => !solvedGroups.includes(w.groupIndex));
    for (let i = unsolvedWords.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [unsolvedWords[i], unsolvedWords[j]] = [unsolvedWords[j], unsolvedWords[i]];
    }
    
    // Reconstruct grid putting solved groups at the top, followed by shuffled unsolved words
    let newGrid = [];
    // Solved groups are represented directly as solved rows in render, but let's sync grid list
    wordsGrid = [...unsolvedWords];
  }

  function toggleSelectWord(wordObj, tileEl) {
    const idx = selectedWords.indexOf(wordObj);
    if (idx > -1) {
      selectedWords.splice(idx, 1);
      tileEl.classList.remove('selected');
    } else {
      if (selectedWords.length >= 4) {
        showToast("ניתן לבחור עד 4 מילים בלבד");
        return;
      }
      selectedWords.push(wordObj);
      tileEl.classList.add('selected');
    }
    
    // Update submit button disabled status
    const submitBtn = container.querySelector('#connections-submit');
    if (submitBtn) {
      submitBtn.disabled = selectedWords.length !== 4;
    }
  }

  function clearSelection() {
    selectedWords = [];
    const tiles = container.querySelectorAll('.connection-tile');
    tiles.forEach(t => t.classList.remove('selected'));
    
    const submitBtn = container.querySelector('#connections-submit');
    if (submitBtn) submitBtn.disabled = true;
  }

  function checkSelection() {
    if (selectedWords.length !== 4) return;
    
    const puzzle = connectionsPuzzles[activePuzzleIndex];
    const groupCounts = {};
    selectedWords.forEach(w => {
      groupCounts[w.groupIndex] = (groupCounts[w.groupIndex] || 0) + 1;
    });
    
    // Check if all 4 are from the same group
    const matchedGroupIdx = Object.keys(groupCounts).find(gIdx => groupCounts[gIdx] === 4);
    
    if (matchedGroupIdx !== undefined) {
      // Correct!
      const groupIdx = parseInt(matchedGroupIdx);
      solvedGroups.push(groupIdx);
      showToast(`מצאת: ${puzzle.groups[groupIdx].category}! ✨`);
      
      // Remove solved words from the active grid
      wordsGrid = wordsGrid.filter(w => w.groupIndex !== groupIdx);
      selectedWords = [];
      
      // Check win
      if (solvedGroups.length === 4) {
        setTimeout(() => {
          showGameOverModal(
            true, 
            "כל הכבוד!", 
            `פתרת את החידה "${puzzle.title}" בהצלחה עם ${mistakesRemaining} ניסיונות שנשארו!`, 
            () => loadPuzzle((activePuzzleIndex + 1) % connectionsPuzzles.length)
          );
        }, 800);
      }
      
      render();
    } else {
      // Incorrect. Check if "one away" (3 out of 4 correct for some group)
      const closeGroupIdx = Object.keys(groupCounts).find(gIdx => groupCounts[gIdx] === 3);
      
      // Trigger shake animation on selected cards
      const tiles = container.querySelectorAll('.connection-tile.selected');
      tiles.forEach(t => {
        t.classList.add('shake');
        t.addEventListener('animationend', () => t.classList.remove('shake'));
      });
      
      mistakesRemaining--;
      
      if (closeGroupIdx !== undefined) {
        showToast("כמעט! מילה אחת מפרידה מהקשר הנכון");
      } else {
        showToast("קשר לא נכון");
      }
      
      // Update mistake dots
      updateMistakeDots();
      
      if (mistakesRemaining === 0) {
        // Lose! Reveal all answers
        setTimeout(() => {
          revealAllAnswers();
        }, 1000);
      }
    }
  }

  function updateMistakeDots() {
    const dots = container.querySelectorAll('.mistake-dot');
    dots.forEach((dot, idx) => {
      if (idx < mistakesRemaining) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
  }

  function revealAllAnswers() {
    const puzzle = connectionsPuzzles[activePuzzleIndex];
    // Mark all groups as solved to show them
    solvedGroups = [0, 1, 2, 3];
    wordsGrid = [];
    selectedWords = [];
    render();
    
    showGameOverModal(
      false, 
      "המשחק נגמר!", 
      `התשובות נחשפו. אל דאגה, תמיד יש פעם הבאה!`, 
      () => loadPuzzle((activePuzzleIndex + 1) % connectionsPuzzles.length)
    );
  }

  function render() {
    const puzzle = connectionsPuzzles[activePuzzleIndex];
    
    container.innerHTML = `
      <div class="game-title-header">
        <h2>מה הקשר</h2>
        <p>מצאו קשרים של ארבע מילים! מצאו 4 קבוצות של 4 מילים</p>
      </div>
      
      <div class="connections-wrapper">
        <div class="connections-status">
          <div>
            <span>חידה: </span>
            <select id="puzzle-selector" class="game-btn" style="padding: 0.3rem 1rem; border-radius: 10px; font-size: 0.9rem;">
              ${connectionsPuzzles.map((p, idx) => `
                <option value="${idx}" ${idx === activePuzzleIndex ? 'selected' : ''}>${p.title}</option>
              `).join('')}
            </select>
          </div>
          <div style="display: flex; align-items: center; gap: 0.8rem;">
            <span>פסילות:</span>
            <div class="mistakes-dots">
              <div class="mistake-dot active"></div>
              <div class="mistake-dot active"></div>
              <div class="mistake-dot active"></div>
              <div class="mistake-dot active"></div>
            </div>
          </div>
        </div>
        
        <div class="connections-grid">
          <!-- Render Solved Rows First -->
          ${solvedGroups.map(gIdx => {
            const group = puzzle.groups[gIdx];
            return `
              <div class="connections-solved-row solved-diff-${group.difficulty}">
                <div class="solved-row-category">${group.category}</div>
                <div class="solved-row-words">${group.words.join(', ')}</div>
              </div>
            `;
          }).join('')}
          
          <!-- Render Unsolved Word Tiles -->
          ${wordsGrid.map((wordObj, index) => {
            const isSelected = selectedWords.includes(wordObj);
            return `
              <div class="connection-tile ${isSelected ? 'selected' : ''}" data-index="${index}">
                ${wordObj.text}
              </div>
            `;
          }).join('')}
        </div>
        
        <div class="connections-controls">
          <button id="connections-submit" class="game-btn primary-btn" disabled>שלח</button>
          <button id="connections-shuffle" class="game-btn">ערבב</button>
          <button id="connections-clear" class="game-btn">בטל הכל</button>
        </div>
      </div>
    `;

    // Re-sync mistake dots representation
    updateMistakeDots();

    // Event listeners
    container.querySelector('#puzzle-selector').addEventListener('change', (e) => {
      loadPuzzle(parseInt(e.target.value));
    });
    
    container.querySelector('#connections-shuffle').addEventListener('click', () => {
      shuffleGrid();
      render();
    });
    
    container.querySelector('#connections-clear').addEventListener('click', () => {
      clearSelection();
    });
    
    const submitBtn = container.querySelector('#connections-submit');
    submitBtn.addEventListener('click', () => {
      checkSelection();
    });
    
    // Add tile listeners
    const tiles = container.querySelectorAll('.connection-tile');
    tiles.forEach(tile => {
      tile.addEventListener('click', () => {
        const gridIndex = parseInt(tile.getAttribute('data-index'));
        const wordObj = wordsGrid[gridIndex];
        toggleSelectWord(wordObj, tile);
      });
    });
  }

  // Initial load
  loadPuzzle(activePuzzleIndex);

  // Return destructor for clean routing teardown
  return {
    destroy: () => {
      container.innerHTML = '';
    }
  };
}
