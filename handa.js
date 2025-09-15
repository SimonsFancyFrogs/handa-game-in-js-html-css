// Handa Card Game - "Play Set" variant

const SUITS = ['♠', '♥', '♦', '♣'];
const VALUES = [
    'A', '2', '3', '4', '5', '6',
    '7', '8', '9', '10', 'J', 'Q', 'K'
];

// For value comparisons
function valueRank(val) {
    return VALUES.indexOf(val);
}

let deck = [];
let playerHand = [];
let enemyHand = [];
let tableCards = [];
let currentTurn = 'player';
let gameOver = false;
let selectedIndices = [];
let isFirstMove = true;

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function createDeck() {
    let d = [];
    for (let suit of SUITS) {
        for (let value of VALUES) {
            d.push({ suit, value });
        }
    }
    return shuffle(d);
}

function renderHand(hand, containerId, selectable = false) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    hand.forEach((card, idx) => {
        let div = document.createElement('div');
        div.className = 'card';
        div.innerText = `${card.value}${card.suit}`;
        if (selectable && canSelect(card, idx)) {
            div.classList.add('selectable');
            div.onclick = () => selectCard(idx);
        } else if (selectable) {
            div.style.opacity = '0.5';
        }
        if (selectedIndices.includes(idx)) {
            div.classList.add('selected');
        }
        container.appendChild(div);
    });
}

function canSelect(card, idx) {
    if (gameOver) return false;
    if (currentTurn !== 'player') return false;
    if (isFirstMove) {
        if (selectedIndices.length === 0) {
            return true; // Any card can be selected first
        } else {
            let firstVal = playerHand[selectedIndices[0]].value;
            return card.value === firstVal;
        }
    } else {
        let tableVal = tableCards[tableCards.length - 1].value;
        let hasSameOrHigher = playerHand.some(c => valueRank(c.value) >= valueRank(tableVal));
        if (hasSameOrHigher) {
            // Only allow cards with value >= table value and same as first selected
            if (selectedIndices.length === 0) {
                return valueRank(card.value) >= valueRank(tableVal);
            } else {
                let firstVal = playerHand[selectedIndices[0]].value;
                return card.value === firstVal && valueRank(card.value) >= valueRank(tableVal);
            }
        } else {
            // Only lowest card(s) allowed
            let minRank = Math.min(...playerHand.map(c => valueRank(c.value)));
            let minValue = VALUES[minRank];
            if (selectedIndices.length === 0) {
                return card.value === minValue;
            } else {
                let firstVal = playerHand[selectedIndices[0]].value;
                return card.value === firstVal && card.value === minValue;
            }
        }
    }
}

function renderTable() {
    const container = document.getElementById('table-cards');
    container.innerHTML = '';
    if (tableCards.length > 0) {
        let div = document.createElement('div');
        div.className = 'card';
        div.innerText = `${tableCards[tableCards.length - 1].value}`;
        container.appendChild(div);
    }
}

function renderEnemyHand() {
    const container = document.getElementById('enemy-hand');
    container.innerHTML = '';
    enemyHand.forEach(() => {
        let div = document.createElement('div');
        div.className = 'card';
        div.innerText = '🂠';
        container.appendChild(div);
    });
}

function setMessage(msg) {
    document.getElementById('message').innerText = msg;
}

function selectCard(idx) {
    if (selectedIndices.includes(idx)) {
        selectedIndices = selectedIndices.filter(i => i !== idx);
    } else {
        selectedIndices.push(idx);
    }
    updateUI();
}

function playSelectedCards() {
    if (gameOver || currentTurn !== 'player') return;
    if (selectedIndices.length === 0) {
        setMessage("Select cards to play.");
        return;
    }
    let selectedCards = selectedIndices.map(i => playerHand[i]);
    let valid = false;
    if (isFirstMove) {
        valid = selectedCards.every(card => card.value === selectedCards[0].value);
    } else {
        let tableVal = tableCards[tableCards.length - 1].value;
        let hasSameOrHigher = playerHand.some(c => valueRank(c.value) >= valueRank(tableVal));
        if (hasSameOrHigher) {
            valid = selectedCards.every(card => valueRank(card.value) >= valueRank(tableVal));
            // Also must be same value
            valid = valid && selectedCards.every(card => card.value === selectedCards[0].value);
        } else {
            // Only lowest card(s) allowed
            let minRank = Math.min(...playerHand.map(c => valueRank(c.value)));
            valid = selectedCards.every(card => valueRank(card.value) === minRank);
            // All must be same value
            valid = valid && selectedCards.every(card => card.value === selectedCards[0].value);
        }
    }
    if (!valid) {
        setMessage("Invalid set of cards selected.");
        return;
    }
    let playedValue = selectedCards[0].value;
    tableCards.push({ suit: '', value: playedValue }); // Show value only
    playerHand = playerHand.filter((_, i) => !selectedIndices.includes(i));
    selectedIndices = [];
    setMessage(`You played ${selectedCards.length} x ${playedValue}`);
    isFirstMove = false;
    checkWin();
    if (!gameOver) {
        currentTurn = 'enemy';
        updateUI();
        setTimeout(enemyMove, 900);
    } else {
        updateUI();
    }
}

function enemyMove() {
    if (gameOver || currentTurn !== 'enemy') return;
    let played = false;

    function playCards(cardsToPlay) {
        let playedValue = cardsToPlay[0].value;
        tableCards.push({ suit: '', value: playedValue });
        enemyHand = enemyHand.filter(card => card.value !== playedValue);
        setMessage(`Enemy played ${cardsToPlay.length} x ${playedValue}`);
        played = true;
    }

    if (isFirstMove) {
        // Play largest set of same value
        let valueCounts = {};
        for (let card of enemyHand) {
            valueCounts[card.value] = (valueCounts[card.value] || 0) + 1;
        }
        let maxCount = 0, maxVal = null;
        for (let val in valueCounts) {
            if (valueCounts[val] > maxCount) {
                maxCount = valueCounts[val];
                maxVal = val;
            }
        }
        if (maxVal) {
            playCards(enemyHand.filter(card => card.value === maxVal));
            isFirstMove = false;
        }
    } else {
        let tableVal = tableCards[tableCards.length - 1].value;
        // Find all cards with value >= tableVal
        let sameOrHigher = enemyHand.filter(card => valueRank(card.value) >= valueRank(tableVal));
        if (sameOrHigher.length) {
            // Play largest group of same value among those
            let valueCounts = {};
            for (let card of sameOrHigher) {
                valueCounts[card.value] = (valueCounts[card.value] || 0) + 1;
            }
            let maxCount = 0, maxVal = null;
            for (let val in valueCounts) {
                if (valueCounts[val] > maxCount) {
                    maxCount = valueCounts[val];
                    maxVal = val;
                }
            }
            playCards(enemyHand.filter(card => card.value === maxVal));
        } else {
            // Play lowest card(s)
            let minRank = Math.min(...enemyHand.map(c => valueRank(c.value)));
            let minValue = VALUES[minRank];
            playCards(enemyHand.filter(card => card.value === minValue));
        }
    }
    if (!played) {
        setMessage('Enemy cannot play!');
    }
    checkWin();
    if (!gameOver) {
        currentTurn = 'player';
        updateUI();
        if (!canPlayerPlay() && !canEnemyPlay()) {
            setMessage('Stalemate! Table cleared.');
            tableCards = [];
            isFirstMove = true;
            currentTurn = 'player'; // Or enemy, as preferred
            updateUI();
            return;
        }
    }
}

function canPlayerPlay() {
    if (gameOver) return false;
    if (isFirstMove) return true;
    let tableVal = tableCards[tableCards.length - 1].value;
    let hasSameOrHigher = playerHand.some(c => valueRank(c.value) >= valueRank(tableVal));
    if (hasSameOrHigher) {
        return true;
    } else {
        // Only lowest card(s) allowed, so must have at least one card left
        return playerHand.length > 0;
    }
}

function canEnemyPlay() {
    if (gameOver) return false;
    if (isFirstMove) return true;
    let tableVal = tableCards[tableCards.length - 1].value;
    let hasSameOrHigher = enemyHand.some(c => valueRank(c.value) >= valueRank(tableVal));
    if (hasSameOrHigher) {
        return true;
    } else {
        return enemyHand.length > 0;
    }
}

function checkWin() {
    // Stop game when both have only one card left
    if (playerHand.length === 1 && enemyHand.length === 1) {
        let playerRank = valueRank(playerHand[0].value);
        let enemyRank = valueRank(enemyHand[0].value);
        if (playerRank < enemyRank) {
            setMessage('You win! 🎉');
        } else if (playerRank > enemyRank) {
            setMessage('Enemy wins!');
        } else {
            setMessage('It\'s a draw!');
        }
        gameOver = true;
        updateUI();
        return;
    }
    // If both hands empty
    if (playerHand.length === 0 && enemyHand.length === 0) {
        setMessage('Game over! (No cards left)');
        gameOver = true;
        updateUI();
        return;
    }
}

function updateUI() {
    renderHand(playerHand, 'player-hand', !gameOver && currentTurn === 'player');
    renderEnemyHand();
    renderTable();
    document.getElementById('play-btn').style.display =
        (!gameOver && currentTurn === 'player' ? 'inline-block' : 'none');
}

function startGame() {
    deck = createDeck();
    playerHand = deck.splice(0, 7);
    enemyHand = deck.splice(0, 7);
    tableCards = [];
    currentTurn = 'player';
    gameOver = false;
    selectedIndices = [];
    isFirstMove = true;
    setMessage('Start by playing one or more cards of the same value.');
    updateUI();
}

document.getElementById('restart-btn').onclick = startGame;
document.getElementById('play-btn').onclick = playSelectedCards;

window.onload = startGame;