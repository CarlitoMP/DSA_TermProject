/* MINDMATCH - CC104 Data Structures and Algorithms Project
   DSA: Arrays, Fisher-Yates Shuffle, Array Traversal,
   and Equality Comparison.
*/


"use strict";


// CARD DATA
const CARD_SYMBOLS = [
  "🎀",
  "🐰",
  "💜",
  "☁️",
  "🍮",
  "🐸"
];

// ADVENTURE LEVELS
const LEVELS = [
  {
    name: "Enchanted Forest",
    emoji: "🌳",
    description: "A peaceful forest full of hidden pairs.",
    theme: "FOREST"
  },
  {
    name: "Crystal Cave",
    emoji: "💎",
    description: "Discover sparkling pairs inside the cave.",
    theme: "CRYSTAL CAVE"
  },
  {
    name: "Lost Kingdom",
    emoji: "🏰",
    description: "Explore an ancient kingdom of memories.",
    theme: "LOST KINGDOM"
  },
  {
    name: "Dragon Valley",
    emoji: "🐉",
    description: "A fiery challenge awaits brave explorers.",
    theme: "DRAGON VALLEY"
  },
  {
    name: "Treasure Castle",
    emoji: "👑",
    description: "Find every pair and claim the treasure.",
    theme: "TREASURE CASTLE"
  }
];

// GAME SCREENS
const screens = {
  home: document.getElementById("home-screen"),
  adventure: document.getElementById("adventure-screen"),
  game: document.getElementById("game-screen"),
  about: document.getElementById("about-screen")
};

// GAME VARIABLES
let currentMode = "classic";
let currentLevel = 0;
let deck = [];
let firstCard = null;
let secondCard = null;
let lockBoard = false;
let attempts = 0;
let matchedPairs = 0;
let score = 0;
let seconds = 0;
let timerInterval = null;
let mismatchTimeout = null;
let gameStarted = false;
let completedLevels = loadProgress();

// LOAD SAVED ADVENTURE PROGRESS
function loadProgress() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("mindmatchCompletedLevels") || "[]"
    );

    return Array.isArray(saved)
      ? saved.filter(
          n => Number.isInteger(n) &&
          n >= 0 &&
          n < LEVELS.length
        )
      : [];
  } catch (error) {
    return [];
  }
}

// SAVE ADVENTURE PROGRESS
function saveProgress() {
  try {
    localStorage.setItem(
      "mindmatchCompletedLevels",
      JSON.stringify(completedLevels)
    );
  } catch (error) {
    // Game remains playable if storage is unavailable.
  }
}

// CHANGE SCREEN
function showScreen(name) {
  Object.values(screens).forEach(screen => {
    screen.classList.remove("active");
  });

  screens[name].classList.add("active");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// FISHER-YATES SHUFFLE ALGORITHM
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(
      Math.random() * (i + 1)
    );

    [array[i], array[randomIndex]] =
      [array[randomIndex], array[i]];
  }

  return array;
}

// CREATE 12 CARDS
function createDeck() {
  const cards = [];

  CARD_SYMBOLS.forEach((symbol, pairId) => {
    cards.push({
      id: `${pairId}-a`,
      pairId: pairId,
      symbol: symbol,
      matched: false
    });

    cards.push({
      id: `${pairId}-b`,
      pairId: pairId,
      symbol: symbol,
      matched: false
    });
  });

  return shuffleArray(cards);
}

// START GAME
function startGame(mode, levelIndex = 0) {
  currentMode = mode;
  currentLevel = levelIndex;

  resetGameState();
  deck = createDeck();

  document.getElementById("game-mode-label").textContent =
    mode === "classic"
      ? "CLASSIC MODE"
      : `ADVENTURE MODE · WORLD ${levelIndex + 1}`;

  document.getElementById("game-title").textContent =
    mode === "classic"
      ? "Memory Challenge"
      : LEVELS[levelIndex].name;

  document.getElementById("game-message").textContent =
    mode === "classic"
      ? "Find all six matching pairs. Choose two cards to begin!"
      : `${LEVELS[levelIndex].emoji} ${LEVELS[levelIndex].description}`;

  renderCards();
  updateStats();
  showScreen("game");
}

// RESET GAME VARIABLES
function resetGameState() {
  stopTimer();

  if (mismatchTimeout !== null) {
    window.clearTimeout(mismatchTimeout);
    mismatchTimeout = null;
  }

  firstCard = null;
  secondCard = null;
  lockBoard = false;
  attempts = 0;
  matchedPairs = 0;
  score = 0;
  seconds = 0;
  gameStarted = false;

  updateTimerDisplay();
}

// DISPLAY CARDS
function renderCards() {
  const grid = document.getElementById("card-grid");
  grid.innerHTML = "";

  deck.forEach((card, index) => {
    const button = document.createElement("button");

    button.className = "memory-card";
    button.type = "button";
    button.dataset.index = String(index);

    button.setAttribute(
      "aria-label",
      `Card ${index + 1}, face down`
    );

    button.innerHTML = `
      <span class="card-inner">
        <span class="card-face card-back-face">?</span>
        <span class="card-face card-front-face">
          ${card.symbol}
        </span>
      </span>
    `;

    button.addEventListener("click", () => {
      handleCardClick(index);
    });

    grid.appendChild(button);
  });
}

// HANDLE CARD CLICK
function handleCardClick(index) {
  if (lockBoard) return;

  const selectedCard = deck[index];

  if (!selectedCard || selectedCard.matched) {
    return;
  }

  if (firstCard && firstCard.index === index) {
    return;
  }

  if (!gameStarted) {
    gameStarted = true;
    startTimer();
  }

  revealCard(index);

  if (!firstCard) {
    firstCard = {
      index: index,
      pairId: selectedCard.pairId
    };

    document.getElementById("game-message").textContent =
      "Good! Now choose one more card.";

    return;
  }

  secondCard = {
    index: index,
    pairId: selectedCard.pairId
  };

  attempts++;
  updateStats();
  compareSelectedCards();
}

// REVEAL CARD
function revealCard(index) {
  const button = document.querySelector(
    `.memory-card[data-index="${index}"]`
  );

  if (!button) return;

  button.classList.add("flipped");
  button.disabled = true;

  button.setAttribute(
    "aria-label",
    `Card ${index + 1}, revealed`
  );
}

// COMPARE TWO SELECTED CARDS
function compareSelectedCards() {
  if (firstCard.pairId === secondCard.pairId) {
    deck[firstCard.index].matched = true;
    deck[secondCard.index].matched = true;

    const firstButton = document.querySelector(
      `.memory-card[data-index="${firstCard.index}"]`
    );

    const secondButton = document.querySelector(
      `.memory-card[data-index="${secondCard.index}"]`
    );

    firstButton.classList.add("matched");
    secondButton.classList.add("matched");

    matchedPairs++;
    score += 100;

    document.getElementById("game-message").textContent =
      "Perfect match! Keep going.";

    clearSelections();
    updateStats();

    if (matchedPairs === CARD_SYMBOLS.length) {
      finishGame();
    }
  } else {
    lockBoard = true;
    score = Math.max(0, score - 10);

    document.getElementById("game-message").textContent =
      "Not a match. Remember their positions!";

    updateStats();

    mismatchTimeout = window.setTimeout(() => {
      hideCard(firstCard.index);
      hideCard(secondCard.index);

      clearSelections();
      lockBoard = false;
      mismatchTimeout = null;
    }, 850);
  }
}

// HIDE CARD
function hideCard(index) {
  const button = document.querySelector(
    `.memory-card[data-index="${index}"]`
  );

  if (!button) return;

  button.classList.remove("flipped");
  button.disabled = false;

  button.setAttribute(
    "aria-label",
    `Card ${index + 1}, face down`
  );
}

// CLEAR SELECTED CARDS
function clearSelections() {
  firstCard = null;
  secondCard = null;
}

// UPDATE GAME STATISTICS
function updateStats() {
  document.getElementById("attempts").textContent =
    String(attempts);

  document.getElementById("pairs-found").textContent =
    `${matchedPairs} / ${CARD_SYMBOLS.length}`;

  document.getElementById("score").textContent =
    String(score);
}

// START TIMER
function startTimer() {
  stopTimer();

  timerInterval = window.setInterval(() => {
    seconds++;
    updateTimerDisplay();
  }, 1000);
}

// STOP TIMER
function stopTimer() {
  if (timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
}

// UPDATE TIMER DISPLAY
function updateTimerDisplay() {
  const minutes = String(
    Math.floor(seconds / 60)
  ).padStart(2, "0");

  const remainingSeconds = String(
    seconds % 60
  ).padStart(2, "0");

  document.getElementById("timer").textContent =
    `${minutes}:${remainingSeconds}`;
}

// FINISH GAME
function finishGame() {
  stopTimer();

  const timeBonus = Math.max(0, 300 - seconds);
  score += timeBonus;

  updateStats();

  if (
    currentMode === "adventure" &&
    !completedLevels.includes(currentLevel)
  ) {
    completedLevels.push(currentLevel);
    completedLevels.sort((a, b) => a - b);
    saveProgress();
  }

  document.getElementById("final-time").textContent =
    document.getElementById("timer").textContent;

  document.getElementById("final-attempts").textContent =
    String(attempts);

  document.getElementById("final-score").textContent =
    String(score);

  document.getElementById("win-description").textContent =
    currentMode === "classic"
      ? "You found every pair. Great memory!"
      : `${LEVELS[currentLevel].name} completed! Your next world is waiting.`;

  document.getElementById("win-continue").textContent =
    currentMode === "adventure" &&
    currentLevel < LEVELS.length - 1
      ? "Continue Adventure"
      : "Back to Menu";

  document.getElementById("win-modal").classList.add("show");
}

// RENDER ADVENTURE MAP
function renderAdventureMap() {
  const grid = document.getElementById("level-grid");
  grid.innerHTML = "";

  const completedCount = completedLevels.length;

  document.getElementById("adventure-progress").textContent =
    `${completedCount} / ${LEVELS.length} worlds completed`;

  document.getElementById("adventure-progress-fill").style.width =
    `${(completedCount / LEVELS.length) * 100}%`;

  LEVELS.forEach((level, index) => {
    const isCompleted = completedLevels.includes(index);

    const isUnlocked =
      index === 0 ||
      completedLevels.includes(index - 1);

    const article = document.createElement("article");

    article.className =
      `level-card${isUnlocked ? "" : " locked"}`;

    article.innerHTML = `
      ${
        isCompleted
          ? '<span class="completed-mark">✓ COMPLETED</span>'
          : ""
      }

      <span class="level-number">
        WORLD 0${index + 1}
      </span>

      <div class="level-emoji">${level.emoji}</div>

      <h3>${level.name}</h3>

      <p>
        ${
          isUnlocked
            ? level.description
            : "Complete the previous world to unlock."
        }
      </p>

      <button class="btn btn-secondary" ${isUnlocked ? "" : "disabled"}>
        ${
          isCompleted
            ? "Play again"
            : isUnlocked
              ? "Enter world →"
              : "🔒 Locked"
        }
      </button>
    `;

    const button = article.querySelector("button");

    if (isUnlocked) {
      button.addEventListener("click", () => {
        startGame("adventure", index);
      });
    }

    grid.appendChild(article);
  });
}

// CONTINUE AFTER WINNING
function continueAfterWin() {
  document.getElementById("win-modal").classList.remove("show");

  if (
    currentMode === "adventure" &&
    currentLevel < LEVELS.length - 1
  ) {
    const nextLevel = currentLevel + 1;

    renderAdventureMap();
    showScreen("adventure");

    const nextCard =
      document.querySelectorAll(".level-card")[nextLevel];

    if (nextCard) {
      nextCard.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
    }
  } else {
    renderAdventureMap();
    showScreen("home");
  }
}

// NAVIGATION BUTTONS
document.getElementById("start-classic")
  .addEventListener("click", () => {
    startGame("classic");
  });

document.getElementById("classic-link")
  .addEventListener("click", () => {
    startGame("classic");
  });

document.getElementById("open-adventure")
  .addEventListener("click", () => {
    renderAdventureMap();
    showScreen("adventure");
  });

document.getElementById("adventure-link")
  .addEventListener("click", () => {
    renderAdventureMap();
    showScreen("adventure");
  });

document.getElementById("restart-game")
  .addEventListener("click", () => {
    startGame(currentMode, currentLevel);
  });

document.getElementById("leave-game")
  .addEventListener("click", () => {
    stopTimer();

    if (currentMode === "adventure") {
      renderAdventureMap();
      showScreen("adventure");
    } else {
      showScreen("home");
    }
  });

document.getElementById("win-continue")
  .addEventListener("click", continueAfterWin);

document.getElementById("footer-about")
  .addEventListener("click", () => {
    showScreen("about");
  });

document.querySelectorAll("[data-home]")
  .forEach(button => {
    button.addEventListener("click", () => {
      showScreen("home");
    });
  });

// INITIALIZE GAME
renderAdventureMap();
