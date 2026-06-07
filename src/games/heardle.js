// Heardle (מה השיר) implementation
import { heardleSongs, autocompleteSongs } from '../data/songsData.js';
import { showToast, showGameOverModal } from '../main.js';

export function initHeardle(container) {
  let activeSongIndex = 0;
  let player = null;
  let playTimer = null;
  let isPlaying = false;
  let guesses = []; // Array of { text: "Guess Name", state: "correct"/"incorrect"/"skipped" }
  let isGameOver = false;
  
  const durations = [1, 2, 4, 7, 11, 16]; // Seconds unlocked in each step

  function loadSong(index) {
    activeSongIndex = index;
    guesses = [];
    isGameOver = false;
    isPlaying = false;
    
    if (playTimer) clearTimeout(playTimer);
    
    render();
    initYouTubePlayer();
  }

  // Load YouTube Player API and initialize player
  function initYouTubePlayer() {
    const song = heardleSongs[activeSongIndex];
    
    // Check if YouTube API script is already added
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      
      // Callback for YT API
      window.onYouTubeIframeAPIReady = () => {
        createPlayer(song);
      };
    } else {
      createPlayer(song);
    }
  }

  function createPlayer(song) {
    // If player already exists, load new video
    if (player && player.loadVideoById) {
      player.loadVideoById({
        videoId: song.youtubeId,
        startSeconds: song.startSeconds
      });
      player.mute(); // Start muted/paused until play is clicked
      player.pauseVideo();
      return;
    }

    try {
      player = new YT.Player('yt-player', {
        height: '200',
        width: '320',
        videoId: song.youtubeId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          showinfo: 0,
          modestbranding: 1,
          start: song.startSeconds
        },
        events: {
          onReady: (e) => {
            e.target.setVolume(100);
          },
          onStateChange: (e) => {
            // Ensure video sync
          }
        }
      });
    } catch (err) {
      console.error("YouTube Player init failed:", err);
    }
  }

  // Play audio segment
  function togglePlay() {
    if (!player || isPlaying || isGameOver) return;
    
    const song = heardleSongs[activeSongIndex];
    const maxDuration = durations[guesses.length]; // e.g. 1s, 2s, 4s...
    
    isPlaying = true;
    updateVisualizerState(true);
    
    // Seek to start position and play
    player.seekTo(song.startSeconds, true);
    player.unMute();
    player.playVideo();
    
    // Animate progress timeline bar
    animateTimeline(maxDuration);

    // Stop playing after maxDuration seconds
    playTimer = setTimeout(() => {
      stopAudio();
    }, maxDuration * 1000);
  }

  function stopAudio() {
    if (player && player.pauseVideo) {
      player.pauseVideo();
    }
    isPlaying = false;
    updateVisualizerState(false);
    resetTimeline();
  }

  function updateVisualizerState(playing) {
    const visualizer = container.querySelector('.heardle-visualizer');
    const icon = container.querySelector('.visualizer-disc span');
    
    if (visualizer && icon) {
      if (playing) {
        visualizer.classList.add('playing');
        icon.innerText = 'pause';
      } else {
        visualizer.classList.remove('playing');
        icon.innerText = 'play_arrow';
      }
    }
  }

  function animateTimeline(duration) {
    const progressEl = container.querySelector('.timeline-progress');
    if (!progressEl) return;
    
    progressEl.style.transition = 'none';
    progressEl.style.width = '0%';
    
    // Force layout reflow
    progressEl.offsetHeight;
    
    progressEl.style.transition = `width ${duration}s linear`;
    progressEl.style.width = '100%';
  }

  function resetTimeline() {
    const progressEl = container.querySelector('.timeline-progress');
    if (progressEl) {
      progressEl.style.transition = 'none';
      progressEl.style.width = '0%';
    }
  }

  // Handle autocomplete dropdown search
  function handleSearchInput(value) {
    const dropdown = container.querySelector('#autocomplete-dropdown');
    if (!dropdown) return;
    
    const term = value.trim().toLowerCase();
    if (!term) {
      dropdown.innerHTML = '';
      dropdown.classList.add('hidden');
      return;
    }
    
    // Filter suggestions
    const matches = autocompleteSongs.filter(song => 
      song.toLowerCase().includes(term)
    );
    
    if (matches.length > 0) {
      dropdown.innerHTML = matches.map(match => `
        <div class="dropdown-item" data-value="${match}">${match}</div>
      `).join('');
      dropdown.classList.remove('hidden');
      
      // Add item click listeners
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

  function submitGuess(isSkip = false) {
    if (isGameOver) return;
    
    const searchInput = container.querySelector('#song-search-input');
    const guessText = isSkip ? "דילוג" : searchInput.value.trim();
    
    if (!isSkip && !guessText) return;
    
    const currentSong = heardleSongs[activeSongIndex];
    const correctFullTitle = `${currentSong.title} - ${currentSong.artist}`;
    
    let state = "incorrect";
    if (isSkip) {
      state = "skipped";
    } else if (guessText.toLowerCase() === correctFullTitle.toLowerCase() || 
               guessText.includes(currentSong.title)) {
      state = "correct";
    }
    
    guesses.push({ text: guessText, state });
    
    if (state === "correct") {
      isGameOver = true;
      revealYouTubeVideo();
      setTimeout(() => {
        showGameOverModal(
          true,
          "כל הכבוד!",
          `זיהית את השיר "${currentSong.title}" של ${currentSong.artist} בהצלחה! 🎵`,
          () => loadSong((activeSongIndex + 1) % heardleSongs.length)
        );
      }, 1000);
      return;
    }
    
    // Clear search bar
    if (searchInput) searchInput.value = "";
    
    if (guesses.length === 6) {
      isGameOver = true;
      revealYouTubeVideo();
      setTimeout(() => {
        showGameOverModal(
          false,
          "לא נורא!",
          `לא הצלחת לגלות את השיר. השיר היה: "${currentSong.title}" של ${currentSong.artist}.`,
          () => loadSong((activeSongIndex + 1) % heardleSongs.length)
        );
      }, 1000);
    } else {
      render();
    }
  }

  // Once completed, we unhide the YouTube Player so the player can watch the video!
  function revealYouTubeVideo() {
    const ytPlaceholder = container.querySelector('.heardle-visualizer');
    const playerWrapper = container.querySelector('#player-wrapper');
    
    if (ytPlaceholder) ytPlaceholder.classList.add('hidden');
    if (playerWrapper) {
      playerWrapper.classList.remove('yt-hidden-player');
      playerWrapper.style.position = 'relative';
      playerWrapper.style.width = '100%';
      playerWrapper.style.height = '240px';
      playerWrapper.style.margin = '1rem 0';
      playerWrapper.style.opacity = '1';
      playerWrapper.style.pointerEvents = 'auto';
    }
    
    // Play full video
    if (player && player.unMute) {
      player.unMute();
      player.seekTo(0, true);
      player.playVideo();
    }
  }

  function render() {
    const currentSong = heardleSongs[activeSongIndex];
    const unlockedDuration = durations[guesses.length] || 16;
    
    container.innerHTML = `
      <div class="game-title-header">
        <h2>מה השיר</h2>
        <p>האזינו לצלילי ההתחלה של השיר וזהו אותו בכמה שפחות ניסיונות!</p>
      </div>
      
      <div class="heardle-wrapper">
        <div style="width: 100%; display: flex; justify-content: space-between; align-items: center;">
          <span>שיר מספר:</span>
          <select id="song-selector" class="game-btn" style="padding: 0.3rem 1rem; border-radius: 10px; font-size: 0.9rem;">
            ${heardleSongs.map((s, idx) => `
              <option value="${idx}" ${idx === activeSongIndex ? 'selected' : ''}>שיר ${idx + 1}</option>
            `).join('')}
          </select>
        </div>

        <!-- YouTube Player Container (Hidden/revealed at end) -->
        <div id="player-wrapper" class="yt-hidden-player">
          <div id="yt-player"></div>
        </div>

        <!-- Disk visualizer trigger -->
        <div class="heardle-visualizer">
          <div class="visualizer-waves"></div>
          <div class="visualizer-disc" id="visualizer-btn">
            <span class="material-symbols-outlined">play_arrow</span>
          </div>
        </div>
        
        <!-- Progress bar and markers -->
        <div class="progress-timeline">
          <div class="timeline-bar">
            <div class="timeline-progress"></div>
            <div class="timeline-markers">
              ${durations.map(d => `
                <div class="timeline-marker" style="left: ${(d / 16) * 100}%;"></div>
              `).join('')}
            </div>
          </div>
          <div class="duration-labels">
            <span>0 שניות</span>
            <span>האזנה ל-${unlockedDuration} שנ'</span>
            <span>16 שניות</span>
          </div>
        </div>
        
        <!-- Guess logs (6 rows) -->
        <div class="guesses-list">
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
                <div class="heardle-guess-row" style="opacity: 0.3;">
                  <span>-</span>
                </div>
              `;
            }
          }).join('')}
        </div>
        
        <!-- Search, Autocomplete & Submit -->
        ${!isGameOver ? `
          <div class="heardle-search-box">
            <div class="search-input-wrapper">
              <input type="text" id="song-search-input" placeholder="חפשו שם שיר או זמר..." autocomplete="off">
              <span class="material-symbols-outlined">search</span>
            </div>
            <div id="autocomplete-dropdown" class="autocomplete-dropdown hidden"></div>
          </div>
          
          <div class="connections-controls">
            <button id="heardle-submit" class="game-btn primary-btn" disabled>שלח</button>
            <button id="heardle-skip" class="game-btn">דילוג (+${durations[guesses.length + 1] - durations[guesses.length] || 0} ש')</button>
          </div>
        ` : `
          <button id="next-song-btn" class="game-btn primary-btn">לשיר הבא</button>
        `}
      </div>
    `;

    // Dropdown change listener
    container.querySelector('#song-selector').addEventListener('change', (e) => {
      loadSong(parseInt(e.target.value));
    });

    // Play button click
    const visBtn = container.querySelector('#visualizer-btn');
    if (visBtn) {
      visBtn.addEventListener('click', () => {
        if (isPlaying) {
          stopAudio();
        } else {
          togglePlay();
        }
      });
    }

    // Input autocomplete logic
    const searchInput = container.querySelector('#song-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        handleSearchInput(e.target.value);
      });
      
      // Prevent submit button enabled unless they select a song from dropdown
      searchInput.addEventListener('change', () => {
        const submitBtn = container.querySelector('#heardle-submit');
        if (submitBtn) {
          submitBtn.disabled = !searchInput.value.trim();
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
        loadSong((activeSongIndex + 1) % heardleSongs.length);
      });
    }
  }

  // Initial load
  loadSong(activeSongIndex);

  // Return destructor
  return {
    destroy: () => {
      if (playTimer) clearTimeout(playTimer);
      if (player && player.destroy) {
        try {
          player.destroy();
        } catch (e) {
          console.warn("Could not destroy player:", e);
        }
      }
      container.innerHTML = '';
    }
  };
}
