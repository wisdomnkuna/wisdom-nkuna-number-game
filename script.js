/* 
   2048 game 
   - Window resize handler repositions tiles so the board remains responsive */

   let game = null;
   let bestScore = 0;
   const scoreDiv = document.getElementById('score');
   const bestScoreDiv = document.getElementById('bestScore');
   const addDiv = document.getElementById('add');
   const endDiv = document.getElementById('end');
   const size = 4;
   let nextId = 1;
   let score = 0;
   
   /* --- Utility: get reference to tile container and compute cellSize --- */
   /* We compute cellSize based on the current tile-container clientWidth / size.
      This makes placements pixel-perfect and responsive on resize. */
   function getTileContainer() {
     return document.getElementById('tile-container');
   }
   function getCellSize() {
     const tileContainer = getTileContainer();
     // Use the width (should be square), integer pixels
     return Math.floor(tileContainer.clientWidth / size);
   }
   
   /* --- Initialize game array and best score (load from localStorage) --- */
   function initGame() {
     game = Array(size * size).fill(null); // 4 x 4 grid, represented as an array
     initBestScore();
   }
   
   /* --- Initialize best score from localStorage (display it) --- */
   function initBestScore() {
     // convert stored value to number, default 0
     bestScore = Number(localStorage.getItem('bestScore')) || 0;
     bestScoreDiv.innerHTML = bestScore;
   }
   
   /* --- Update DOM helper
      - Accepts before/after states (arrays of tiles)
      - Detects new elements, existing elements and merged tiles
      - Removes shrinking merged bits, draws new tiles and repositions existing tiles
   */
   function updateDOM(before, after) {
     const newElements = getNewElementsDOM(before, after);
     const existingElements = getExistingElementsDOM(before, after);
     const mergedTiles = getMergedTiles(after);
     removeElements(mergedTiles);
     drawGame(newElements, true);
     drawGame(existingElements);
   }
   
   /* --- Remove elements that were merged
      - For merged tiles, animate shrink on their previous elements, then remove them
   */
   function removeElements(mergedTiles) {
     for (let tile of mergedTiles) {
       for (let id of tile.mergedIds) {
         const currentElm = document.getElementById(id);
         if (!currentElm) continue;
         positionTile(tile, currentElm);
         currentElm.classList.add('tile--shrink');
         setTimeout(() => {
           currentElm.remove();
         }, 150);
       }
     }
   }
   
   /* --- Get tiles that include mergedIds (these need removal animations) --- */
   function getMergedTiles(after) {
     return after.filter(tile => tile && tile.mergedIds);
   }
   
   /* --- Get new tile elements that didn't exist before --- */
   function getNewElementsDOM(before, after) {
     const beforeIds = before.filter(tile => tile).map(tile => tile.id);
     const newElements = after.filter(tile => {
       return tile && beforeIds.indexOf(tile.id) === -1;
     });
     return newElements;
   }
   
   /* --- Get existing tiles that were present before and after --- */
   function getExistingElementsDOM(before, after) {
     const beforeIds = before.filter(tile => tile).map(tile => tile.id);
     const existingElements = after.filter(tile => {
       return tile && beforeIds.indexOf(tile.id) !== -1;
     });
     return existingElements;
   }
   
   
   /* --- Position a tile element (existing DOM element)
      - Sets width, height, top and left based on dynamic cellSize
      - Also updates font-size proportional to cell size
   */
   function positionTile(tile, elm) {
     if (!elm || !tile) return;
     const cellSize = getCellSize();
     const x = tile.index % size;
     const y = Math.floor(tile.index / size);
   
     elm.style.width = `${cellSize}px`;
     elm.style.height = `${cellSize}px`;
     elm.style.top = `${y * cellSize}px`;
     elm.style.left = `${x * cellSize}px`;
   
     // Make value font scale with tile size
     const inner = elm.querySelector && elm.querySelector('p');
     if (inner) {
       inner.style.fontSize = `${Math.floor(cellSize * 0.45)}px`;
     }
   }
   
   /* --- Draw tiles:
      - If isNew is true: create new DOM tiles with pop animation
      - Otherwise: reposition existing elements
   */
   function drawGame(tiles, isNew) {
     const tileContainer = getTileContainer();
     const cellSize = getCellSize();
   
     for (let i = 0; i < tiles.length; i++) {
       const tile = tiles[i];
       if (tile) {
         if (isNew) {
           const tileDiv = document.createElement('div');
           positionTile(tile, tileDiv); // set size + position
           tileDiv.classList.add('tile', `tile--${tile.value}`);
           tileDiv.id = tile.id;
           // small timeout to allow initial render then pop animation
           setTimeout(() => {
             tileDiv.classList.add("tile--pop");
             tileDiv.style.opacity = 1;
           }, tile.mergedIds ? 1 : 150);
           tileDiv.innerHTML = `<p>${tile.value}</p>`;
           tileContainer.appendChild(tileDiv);
         } else {
           const currentElement = document.getElementById(tile.id);
           if (currentElement) {
             positionTile(tile, currentElement);
             currentElement.style.opacity = 1;
             // ensure tile class reflects value class
             // remove previous value classes (if any) - simple approach:
             // keep it as is (since id is new for merges). This only ensures positioning.
           }
         }
       }
     }
   }
   
   /* --- Check for game over:
      - If there are no nulls and there are no possible merges, it's game over
   */
   function gameOver() {
     if (game.filter(number => number === null).length === 0) {
       const sameNeighbors = game.find((tile, i) => {
         // Guard tile may be null (but at this point none are)
         if (!tile) return false;
         const isRightSame = game[i + 1] && (i + 1) % size !== 0 ? tile.value === game[i + 1].value : false;
         const isDownSame = game[i + size] ? tile.value === game[i + size].value : false;
         return isRightSame || isDownSame;
       });
       return !sameNeighbors;
     }
     return false;
   }
   
   /* --- Random number generation:
      - 90% chance of 2, 10% chance of 4
   */
   function generateNewNumber() {
     const p = Math.random() * 100;
     return p <= 90 ? 2 : 4;
   }
   
   /* --- Add a random number (2 or 4) to an empty cell in game array --- */
   function addRandomNumber() {
     const emptyCells = game.map((_, index) => index).filter(index => game[index] === null);
     if (emptyCells.length === 0) { return; }
     const newPos = emptyCells[Math.floor(Math.random() * emptyCells.length)];
     const newObj = {
       id: nextId++,
       index: newPos,
       value: generateNewNumber()
     };
     game.splice(newPos, 1, newObj);
   }
   
   /* --- Helpers to compute grid math (index conversions) --- */
   function getIndexForPoint(x, y) {
     return y * size + x;
   }
   
   /* --- Reflect grid horizontally (mirror on vertical axis) --- */
   function reflectGrid(grid) {
     let reflectedGame = Array(size * size).fill(0);
     for (let row = 0; row < size; row++) {
       for (let col = 0; col < size; col++) {
         const index1 = getIndexForPoint(col, row);
         const index2 = getIndexForPoint(size - col - 1, row);
         reflectedGame[index1] = grid[index2];
       }
     }
     return reflectedGame;
   }
   
   /* --- Rotate left 90 deg (used to transform moves) --- */
   function rotateLeft90Deg(grid) {
     let rotatedGame = Array(size * size).fill(0);
     for (let row = 0; row < size; row++) {
       for (let col = 0; col < size; col++) {
         const index1 = getIndexForPoint(col, row);
         const index2 = getIndexForPoint(size - 1 - row, col);
         rotatedGame[index1] = grid[index2];
       }
     }
     return rotatedGame;
   }
   
   /* --- Rotate right 90 deg --- */
   function rotateRight90Deg(grid) {
     let rotatedGame = Array(size * size).fill(0);
     for (let row = 0; row < size; row++) {
       for (let col = 0; col < size; col++) {
         const index1 = getIndexForPoint(col, row);
         const index2 = getIndexForPoint(row, size - 1 - col);
         rotatedGame[index1] = grid[index2];
       }
     }
     return rotatedGame;
   }
   
   /* --- Move right: we reflect, use left-shift logic, reflect back --- */
   function shiftGameRight(gameGrid) {
     let reflectedGame = reflectGrid(gameGrid);
     reflectedGame = shiftGameLeft(reflectedGame);
     return reflectGrid(reflectedGame);
   }
   
   /* --- Shift left logic:
      - compress each row, merge equal neighbors (create new merged tile object)
      - keep track of total added score and animate + display it
   */
   function shiftGameLeft(gameGrid) {
     let newGameState = [];
     let totalAdd = 0;
     for (let i = 0; i < size; i++) {
       const firstPos = size * i;
       const lastPos = size + size * i;
       const currentRow = gameGrid.slice(firstPos, lastPos);
       const filteredRow = currentRow.filter(row => row);
       for (let row of filteredRow) {
         delete row.mergedIds;
       }
   
       for (let j = 0; j < filteredRow.length - 1; j++) {
         if (filteredRow[j].value === filteredRow[j + 1].value) {
           const sum = filteredRow[j].value * 2;
           filteredRow[j] = {
             id: nextId++,
             mergedIds: [filteredRow[j].id, filteredRow[j + 1].id],
             value: sum
           };
           filteredRow.splice(j + 1, 1);
           score += sum;
           totalAdd += sum;
         }
       }
       while (filteredRow.length < size) {
         filteredRow.push(null);
       }
       newGameState = [...newGameState, ...filteredRow];
     }
   
     if (totalAdd > 0) {
       scoreDiv.innerHTML = score;
       addDiv.innerHTML = `+${totalAdd}`;
       addDiv.classList.add('active');
       setTimeout(function () {
         addDiv.classList.remove("active");
       }, 800);
       if (score > bestScore) {
         localStorage.setItem('bestScore', score);
         initBestScore();
       }
     }
     return newGameState;
   }
   
   /* --- Shift up: rotate left, shift left, rotate right --- */
   function shiftGameUp(gameGrid) {
     let rotatedGame = rotateLeft90Deg(gameGrid);
     rotatedGame = shiftGameLeft(rotatedGame);
     return rotateRight90Deg(rotatedGame);
   }
   
   /* --- Shift down: rotate right, shift left, rotate left --- */
   function shiftGameDown(gameGrid) {
     let rotatedGame = rotateRight90Deg(gameGrid);
     rotatedGame = shiftGameLeft(rotatedGame);
     return rotateLeft90Deg(rotatedGame);
   }
   
   /* --- Attach restart buttons' handlers (works cross-browser) --- */
   const buttons = document.querySelectorAll(".js-restart-btn");
   for (let i = 0; i < buttons.length; i++) {
     if (document.addEventListener) {
       buttons[i].addEventListener("click", function () {
         newGameStart();
       });
     } else {
       buttons[i].attachEvent("onclick", function () {
         newGameStart();
       });
     }
   }
   
   /* --- Touch events: handle swipe start / move for mobile --- */
   document.addEventListener("keydown", handleKeypress);
   document.addEventListener('touchstart', handleTouchStart, false);
   document.addEventListener('touchmove', handleTouchMove, false);
   
   let xDown = null;
   let yDown = null;
   
   /* --- Handle touch start: store initial touch coordinates --- */
   function handleTouchStart(evt) {
     xDown = evt.touches[0].clientX;
     yDown = evt.touches[0].clientY;
   }
   
   /* --- Handle touch move: calculate swipe direction and perform a move ---
      - After moving, add random number, update DOM and check game over
   */
   function handleTouchMove(evt) {
     const prevGame = [...game];
     if (!xDown || !yDown) {
       return;
     }
     const xUp = evt.touches[0].clientX;
     const yUp = evt.touches[0].clientY;
   
     const xDiff = xDown - xUp;
     const yDiff = yDown - yUp;
   
     if (Math.abs(xDiff) > Math.abs(yDiff)) {
       if (xDiff > 0) {
         game = shiftGameLeft(game);
       } else {
         game = shiftGameRight(game);
       }
     } else {
       if (yDiff > 0) {
         game = shiftGameUp(game);
       } else {
         game = shiftGameDown(game);
       }
     }
   
     game = game.map((tile, index) => {
       if (tile) {
         return { ...tile, index };
       } else {
         return null;
       }
     });
   
     if (_.isEqual(prevGame, game)) return;
     addRandomNumber();
     updateDOM(prevGame, game);
     if (gameOver()) {
       setTimeout(() => {
         endDiv.classList.add('active');
       }, 800);
       return;
     }
     xDown = null;
     yDown = null;
   }
   
   /* --- Keyboard input handler
      - Uses event properties to determine which arrow key was pressed
      - Moves tiles accordingly and updates DOM
   */
   function handleKeypress(evt) {
     // use evt rather than global event to avoid cross-browser issues
     var modifiers = evt.altKey || evt.ctrlKey || evt.metaKey || evt.shiftKey;
     var whichKey = evt.which || evt.keyCode;
   
     const prevGame = [...game];
   
     if (!modifiers) {
       evt.preventDefault();
       switch (whichKey) {
         case 37: // left
           game = shiftGameLeft(game);
           break;
         case 38: // up
           game = shiftGameUp(game);
           break;
         case 39: // right
           game = shiftGameRight(game);
           break;
         case 40: // down
           game = shiftGameDown(game);
           break;
         default:
           return;
       }
   
       game = game.map((tile, index) => {
         if (tile) {
           return { ...tile, index };
         } else {
           return null;
         }
       });
       if (_.isEqual(prevGame, game)) return;
       addRandomNumber();
       updateDOM(prevGame, game);
       if (gameOver()) {
         setTimeout(() => {
           endDiv.classList.add('active');
         }, 800);
         return;
       }
     }
   }
   
   /* --- Start a new game:
      - clear tiles, reset score, draw background and add two random tiles
   */
   function newGameStart() {
     document.getElementById('tile-container').innerHTML = '';
     endDiv.classList.remove('active');
     score = 0;
     scoreDiv.innerHTML = score;
     initGame();
     drawBackground();
     const previousGame = [...game];
     addRandomNumber();
     addRandomNumber();
     updateDOM(previousGame, game);
   }
   
   /* --- On window resize we must:
      - redraw background to match new tile-container size
      - reposition all existing tile DOM elements to the new layout
   */
   function refreshBoardOnResize() {
     // redraw the background squares
     drawBackground();
     // reposition existing tile elements to match new cell size
     game.forEach(tile => {
       if (tile) {
         const elm = document.getElementById(tile.id);
         if (elm) positionTile(tile, elm);
       }
     });
   }
   
   // Add a resize listener with a small debounce to avoid thrashing
   let resizeTimeout;
   window.addEventListener('resize', function () {
     clearTimeout(resizeTimeout);
     resizeTimeout = setTimeout(refreshBoardOnResize, 120);
   });
   
   /* --- Immediately start the game when script loads --- */
   newGameStart();
   