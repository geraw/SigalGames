// What's the Song (מה השיר) - English translated lyrics guessing game
import { translatedSongs, autocompleteSongs } from '../data/songsData.js';
import { showToast, showGameOverModal } from '../main.js';

export function initHeardle(container) {
  let activeSongIndex = 0;
  let guesses = []; // Array of { text: "Guess Name", state: "correct"/"incorrect"/"skipped" }
  let isGameOver = false;

  function loadSong(index) {
    activeSongIndex = index;
    guesses = [];
    isGameOver = false;
    render();
  }

  function submitGuess(isSkip = false) {
    if (isGameOver) return;

    const searchInput = container.querySelector('#song-search-input');
    const guessText = isSkip ? "דילוג" : (searchInput ? searchInput.value.trim() : "");

    if (!isSkip && !guessText) {
      showToast("אנא בחרו שיר מהרשימה");
      return;
    }

    const currentSong = translatedSongs[activeSongIndex];
    let state = "incorrect";

    if (isSkip) {
      state = "skipped";
    } else {
      // Normalize comparison (check if guess matches any synonym or contains the title)
      const normGuess = guessText.toLowerCase();
      const isCorrect = currentSong.synonyms.some(syn => 
        normGuess.includes(syn.toLowerCase())
      ) || normGuess.includes(currentSong.title.toLowerCase());
      
      if (isCorrect) {
        state = "correct";
      }
    }

    guesses.push({ text: guessText, state });

    if (state === "correct") {
      isGameOver = true;
      render();
      setTimeout(() => {
        showGameOverModal(
          true,
          "כל הכבוד!",
          `זיהית את השיר "${currentSong.title}" של ${currentSong.artist} בהצלחה! 🥳`,
          () => loadSong((activeSongIndex + 1) % translatedSongs.length)
        );
      }, 800);
      return;
    }

    // Shake the input container if wrong
    if (!isSkip && state === "incorrect") {
      const searchBox = container.querySelector('.heardle-search-box');
      if (searchBox) {
        searchBox.classList.add('shake');
        searchBox.addEventListener('animationend', () => searchBox.classList.remove('shake'));
      }
      showToast("תשובה לא נכונה, נסו שוב!");
    }

    // Clear search bar and disable submit button
    if (searchInput) {
      searchInput.value = "";
      const submitBtn = container.querySelector('#heardle-submit');
      if (submitBtn) {
        submitBtn.disabled = true;
      }
    }

    // Check game over
    if (guesses.length === 6) {
      isGameOver = true;
      render();
      setTimeout(() => {
        showGameOverModal(
          false,
          "המשחק נגמר!",
          `לא הצלחת לגלות את השיר. השיר היה: "${currentSong.title}" של ${currentSong.artist}.`,
          () => loadSong((activeSongIndex + 1) % translatedSongs.length)
        );
      }, 800);
    } else {
      render();
    }
  }

  function handleSearchInput(value) {
    const dropdown = container.querySelector('#autocomplete-dropdown');
    if (!dropdown) return;

    const term = value.trim().toLowerCase();
    if (!term) {
      dropdown.innerHTML = '';
      dropdown.classList.add('hidden');
      return;
    }

    const matches = autocompleteSongs.filter(song => 
      song.toLowerCase().includes(term)
    );

    if (matches.length > 0) {
      dropdown.innerHTML = matches.map(match => `
        <div class="dropdown-item" data-value="${match}">${match}</div>
      `).join('');
      dropdown.classList.remove('hidden');

      // Add click listeners to items
      dropdown.querySelectorAll('.dropdown-item').forEach(item => {
        item.addEventListener('click', () => {
          const val = item.getAttribute('data-value');
          container.querySelector('#song-search-input').value = val;
          dropdown.innerHTML = '';
          dropdown.classList.add('hidden');
          container.querySelector('#heardle-submit').disabled = false;
        });
      });
    } else {
      dropdown.innerHTML = '';
      dropdown.classList.add('hidden');
    }
  }

  function render() {
    const currentSong = translatedSongs[activeSongIndex];
    const unlockedLinesCount = isGameOver ? 6 : guesses.length + 1;

    container.innerHTML = `
      <div class="game-title-header">
        <h2>מה השיר</h2>
        <p>תרגמנו שיר עברי מפורסם לאנגלית שורה אחר שורה. זהו את השיר!</p>
      </div>

      <div class="heardle-wrapper">
        <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <span>שיר מספר:</span>
          <select id="song-selector" class="game-btn" style="padding: 0.3rem 1rem; border-radius: 10px; font-size: 0.9rem;">
            ${translatedSongs.map((s, idx) => `
              <option value="${idx}" ${idx === activeSongIndex ? 'selected' : ''}>שיר ${idx + 1}</option>
            `).join('')}
          </select>
        </div>

        <!-- Lyrics Board (6 rows) -->
        <div class="lyrics-board">
          ${Array.from({ length: 6 }).map((_, idx) => {
            const isUnlocked = idx < unlockedLinesCount;
            if (isUnlocked) {
              return `
                <div class="lyric-line unlocked">
                  <div class="lyric-number">${idx + 1}</div>
                  <div class="lyric-text">${currentSong.englishLines[idx]}</div>
                </div>
              `;
            } else {
              return `
                <div class="lyric-line locked">
                  <div class="lyric-number">${idx + 1}</div>
                  <div class="lyric-text">[שורה נעולה - תתגלה בניחוש הבא]</div>
                </div>
              `;
            }
          }).join('')}
        </div>

        <!-- Previous guesses logs -->
        <div class="guesses-list" style="margin-top: 0.5rem;">
          ${Array.from({ length: 6 }).map((_, idx) => {
            const guess = guesses[idx];
            if (guess) {
              const isCorrect = guess.state === 'correct';
              const isSkipped = guess.state === 'skipped';
              let rowClass = "incorrect";
              let icon = "close";

              if (isCorrect) {
                rowClass = "correct";
                icon = "check_circle";
              } else if (isSkipped) {
                rowClass = "skipped";
                icon = "redo";
              }

              return `
                <div class="heardle-guess-row ${rowClass}">
                  <span class="status-icon material-symbols-outlined">${icon}</span>
                  <span>${guess.text}</span>
                </div>
              `;
            } else {
              return `
                <div class="heardle-guess-row" style="opacity: 0.15; border-style: dashed;">
                  <span>-</span>
                </div>
              `;
            }
          }).join('')}
        </div>

        <!-- Inputs and Controls -->
        ${!isGameOver ? `
          <div class="heardle-search-box">
            <div class="search-input-wrapper">
              <input type="text" id="song-search-input" placeholder="הקלידו שם שיר עברי..." autocomplete="off">
              <span class="material-symbols-outlined">search</span>
            </div>
            <div id="autocomplete-dropdown" class="autocomplete-dropdown hidden"></div>
          </div>

          <div class="connections-controls">
            <button id="heardle-submit" class="game-btn primary-btn" disabled>שלח</button>
            <button id="heardle-skip" class="game-btn">דילוג (חשוף שורה)</button>
          </div>
        ` : `
          <button id="next-song-btn" class="game-btn primary-btn" style="margin-top: 1rem; width: 100%;">לשיר הבא</button>
        `}
      </div>
    `;

    // Dropdown change listener
    container.querySelector('#song-selector').addEventListener('change', (e) => {
      loadSong(parseInt(e.target.value));
    });

    // Autocomplete input logic
    const searchInput = container.querySelector('#song-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        handleSearchInput(e.target.value);
        const submitBtn = container.querySelector('#heardle-submit');
        if (submitBtn) {
          submitBtn.disabled = !e.target.value.trim();
        }
      });

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          submitGuess(false);
        }
      });
    }

    // Submit guess
    const submitBtn = container.querySelector('#heardle-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        submitGuess(false);
      });
    }

    // Skip
    const skipBtn = container.querySelector('#heardle-skip');
    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        submitGuess(true);
      });
    }

    // Next song button (appears after game over)
    const nextSongBtn = container.querySelector('#next-song-btn');
    if (nextSongBtn) {
      nextSongBtn.addEventListener('click', () => {
        loadSong((activeSongIndex + 1) % translatedSongs.length);
      });
    }
  }

  // Initial load
  loadSong(activeSongIndex);

  // Return destructor
  return {
    destroy: () => {
      container.innerHTML = '';
    }
  };
}
