// Main entry and game router for SigalGames
import './style.css';

// Import game initializers
import { initConnections } from './games/connections.js';
import { initWordle } from './games/wordle.js';
import { initCryptic } from './games/cryptic.js';
import { initHeardle } from './games/heardle.js';

// DOM elements
const appContainer = document.getElementById('app');
const dashboardBtn = document.getElementById('dashboard-btn');
const logoBtn = document.getElementById('logo-btn');

// State
let currentGame = null;

// Initialize app
function init() {
  setupNavigation();
  loadDashboard();
}

// Setup header navigation clicks
function setupNavigation() {
  logoBtn.addEventListener('click', () => {
    navigateHome();
  });
  
  dashboardBtn.addEventListener('click', () => {
    navigateHome();
  });
}

function navigateHome() {
  if (currentGame && typeof currentGame.destroy === 'function') {
    currentGame.destroy();
  }
  currentGame = null;
  dashboardBtn.classList.add('hidden');
  loadDashboard();
}

// Render the dashboard with game selection cards
function loadDashboard() {
  appContainer.innerHTML = `
    <div class="dashboard">
      <div class="dashboard-hero">
        <h2>פורטל המשחקים של סיגל</h2>
        <p>בחרו משחק והתחילו לאמן את המוח!</p>
      </div>
      
      <div class="games-grid">
        <!-- Game 1: Connections -->
        <div class="game-card" data-game="connections">
          <div class="game-icon-container">
            <span class="material-symbols-outlined">grid_view</span>
          </div>
          <h3>מה הקשר</h3>
          <p>מצאו קשרים בין מילים וחלקו רשת של 16 מילים לארבע קבוצות של ארבע. בדיוק כמו המשחק הפופולרי!</p>
          <button class="play-btn">שחק עכשיו</button>
        </div>
        
        <!-- Game 2: Wordle -->
        <div class="game-card" data-game="wordle">
          <div class="game-icon-container">
            <span class="material-symbols-outlined">spellcheck</span>
          </div>
          <h3>5 אותיות</h3>
          <p>ורדל בעברית! נסו לנחש את המילה הסודית בת 5 האותיות בתוך 6 ניסיונות בלבד. משוב צבעוני ינחה אתכם.</p>
          <button class="play-btn">שחק עכשיו</button>
        </div>
        
        <!-- Game 3: Cryptic Riddle -->
        <div class="game-card" data-game="cryptic">
          <div class="game-icon-container">
            <span class="material-symbols-outlined">psychology</span>
          </div>
          <h3>הגיונית</h3>
          <p>הגדרה הגיונית ומאתגרת! נסו לגלות את המילה המסתתרת מאחורי חידת מילים חכמה ומקורית.</p>
          <button class="play-btn">שחק עכשיו</button>
        </div>
        
        <!-- Game 4: Heardle -->
        <div class="game-card" data-game="heardle">
          <div class="game-icon-container">
            <span class="material-symbols-outlined">music_note</span>
          </div>
          <h3>מה השיר</h3>
          <p>משחק ניחוש שירים! תרגמנו שירים עבריים מוכרים לאנגלית שורה אחר שורה. נסו לנחש את שם השיר בכמה שפחות ניסיונות.</p>
          <button class="play-btn">שחק עכשיו</button>
        </div>
      </div>
    </div>
  `;

  // Attach card event listeners
  const cards = appContainer.querySelectorAll('.game-card');
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const gameKey = card.getAttribute('data-game');
      launchGame(gameKey);
    });
  });
}

// Router to launch the chosen game
function launchGame(gameKey) {
  appContainer.innerHTML = '';
  dashboardBtn.classList.remove('hidden');
  
  // Create game wrapper inside #app
  const gameWrapper = document.createElement('div');
  gameWrapper.className = 'game-container';
  appContainer.appendChild(gameWrapper);
  
  switch(gameKey) {
    case 'connections':
      currentGame = initConnections(gameWrapper);
      break;
    case 'wordle':
      currentGame = initWordle(gameWrapper);
      break;
    case 'cryptic':
      currentGame = initCryptic(gameWrapper);
      break;
    case 'heardle':
      currentGame = initHeardle(gameWrapper);
      break;
    default:
      loadDashboard();
      dashboardBtn.classList.add('hidden');
  }
}

// Toast notification helper
export function showToast(message, duration = 3000) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  } else {
    // Clear any existing toasts so they replace each other instantly
    container.innerHTML = '';
  }
  
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerText = message;
  container.appendChild(toast);
  
  // Remove toast after duration
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s forwards';
    toast.addEventListener('animationend', () => {
      toast.remove();
      if (container.children.length === 0) {
        container.remove();
      }
    });
  }, duration);
}

// Global modal builder for game completion
export function showGameOverModal(isWin, title, description, onRestart) {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-emoji">${isWin ? '🏆' : '😔'}</div>
      <h3>${title}</h3>
      <p>${description}</p>
      <button class="game-btn primary-btn" id="modal-restart-btn">שחק שוב</button>
    </div>
  `;
  document.body.appendChild(modal);
  
  modal.querySelector('#modal-restart-btn').addEventListener('click', () => {
    modal.remove();
    if (onRestart) onRestart();
  });
}

// Start app
document.addEventListener('DOMContentLoaded', init);
init();
