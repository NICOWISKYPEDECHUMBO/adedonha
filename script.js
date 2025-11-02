document.addEventListener('DOMContentLoaded', () => {
    
    // TEMAS E ESTADO DO JOGO
    const THEMES = [
        'Carro', 'Cor', 'Fruta', 'Animal', 'Cidade', 'País', 'Objeto',
        'Profissão', 'Comida', 'Parte do Corpo', 'Nome de Pessoa'
    ];
    const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const TIME_LIMIT = 10;
    const POINTS_TO_WIN = 12;
    const POINTS_PER_ROUND = 3;

    let players = []; // Array de { name: '...', score: 0, inRound: true }
    let currentPlayerIndex = 0;
    let currentLetter = '';
    let currentTheme = '';
    let timer;
    let timeLeft = TIME_LIMIT;

    // ELEMENTOS DA DOM
    const setupScreen = document.getElementById('setup-screen');
    const gameScreen = document.getElementById('game-screen');
    
    const playerNameInput = document.getElementById('player-name-input');
    const addPlayerBtn = document.getElementById('add-player-btn');
    const playerList = document.getElementById('player-list');
    const startGameBtn = document.getElementById('start-game-btn');
    
    const scoreboard = document.getElementById('scoreboard');
    const currentLetterEl = document.getElementById('current-letter');
    const currentThemeEl = document.getElementById('current-theme');
    const spinBtn = document.getElementById('spin-btn');
    const currentPlayerTurnEl = document.getElementById('current-player-turn');
    const timerDisplay = document.getElementById('timer-display');
    const answerInput = document.getElementById('answer-input');
    const submitAnswerBtn = document.getElementById('submit-answer-btn');
    const messageDisplay = document.getElementById('message-display');

    // NOVOS ELEMENTOS DOM (VOTAÇÃO)
    const voteArea = document.getElementById('vote-area');
    const answerToValidate = document.getElementById('answer-to-validate');
    const voteAcceptBtn = document.getElementById('vote-accept-btn');
    const voteRejectBtn = document.getElementById('vote-reject-btn');


    // --- CONFIGURAÇÃO DO JOGO ---

    addPlayerBtn.addEventListener('click', addPlayer);
    playerNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addPlayer();
    });
    startGameBtn.addEventListener('click', startGame);

    function addPlayer() {
        const name = playerNameInput.value.trim();
        if (name && players.length < 10) {
            players.push({ name: name, score: 0, inRound: true });
            playerNameInput.value = '';
            updatePlayerList();
            if (players.length >= 2) {
                startGameBtn.disabled = false;
            }
        } else if (players.length >= 10) {
            alert('Máximo de 10 jogadores atingido!');
        }
    }

    function updatePlayerList() {
        playerList.innerHTML = '';
        players.forEach(player => {
            const li = document.createElement('li');
            li.textContent = player.name;
            playerList.appendChild(li);
        });
    }

    function startGame() {
        setupScreen.classList.remove('active');
        gameScreen.classList.add('active');
        updateScoreboard();
    }

    function updateScoreboard() {
        scoreboard.innerHTML = '';
        players.forEach(player => {
            const scoreEl = document.createElement('div');
            scoreEl.classList.add('player-score');
            scoreEl.id = `score-${player.name}`;
            scoreEl.textContent = `${player.name}: ${player.score} pts`;
            if (!player.inRound) {
                scoreEl.classList.add('eliminated');
            }
            scoreboard.appendChild(scoreEl);
        });
    }

    // --- LÓGICA DO JOGO ---

    spinBtn.addEventListener('click', startRound);
    submitAnswerBtn.addEventListener('click', submitAnswerForVoting);
    answerInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') submitAnswerForVoting();
    });
    // Eventos dos botões de votação
    voteAcceptBtn.addEventListener('click', acceptAnswer);
    voteRejectBtn.addEventListener('click', rejectAnswer);

    function startRound() {
        players.forEach(p => p.inRound = true);
        currentLetter = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
        currentTheme = THEMES[Math.floor(Math.random() * THEMES.length)];
        
        currentLetterEl.textContent = currentLetter;
        currentThemeEl.textContent = currentTheme;
        messageDisplay.textContent = '';
        
        currentPlayerIndex = 0; 
        
        spinBtn.disabled = true;
        voteArea.classList.add('hidden'); // Garante que votação está escondida
        
        updateScoreboard(); 
        nextTurn();
    }

    function nextTurn() {
        clearInterval(timer);
        timerDisplay.classList.remove('danger');
        answerInput.value = '';

        const activePlayers = players.filter(p => p.inRound);
        
        if (activePlayers.length === 1) {
            endRound(activePlayers[0]);
            return;
        }
        
        if (activePlayers.length === 0) {
            endRound(null); 
            return;
        }

        do {
            currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
        } while (!players[currentPlayerIndex].inRound);

        const currentPlayer = players[currentPlayerIndex];
        currentPlayerTurnEl.textContent = `Vez de: ${currentPlayer.name}`;
        
        // Ativa os controles de resposta e esconde votação
        answerInput.disabled = false;
        submitAnswerBtn.disabled = false;
        voteArea.classList.add('hidden');
        
        answerInput.focus();
        startTimer();
    }

    function startTimer() {
        timeLeft = TIME_LIMIT;
        timerDisplay.textContent = timeLeft;
        
        timer = setInterval(() => {
            timeLeft--;
            timerDisplay.textContent = timeLeft;
            
            if (timeLeft <= 3) {
                timerDisplay.classList.add('danger');
            }
            
            if (timeLeft <= 0) {
                clearInterval(timer);
                eliminatePlayer('BOOM! 💥 Tempo esgotado!');
            }
        }, 1000);
    }

    // FUNÇÃO ATUALIZADA (Antiga checkAnswer)
    function submitAnswerForVoting() {
        const answer = answerInput.value.trim().toUpperCase();

        if (answer.length < 1) {
            messageDisplay.textContent = 'Você precisa digitar algo!';
            messageDisplay.style.color = 'red';
            return;
        }

        // 1. Para o timer e o input
        clearInterval(timer);
        answerInput.disabled = true;
        submitAnswerBtn.disabled = true;
        messageDisplay.textContent = '';
        
        // 2. Mostra a área de votação
        const currentPlayer = players[currentPlayerIndex];
        // Mostra a resposta, o tema e a letra para validação
        answerToValidate.textContent = `"${answer}" (Tema: ${currentTheme}, Letra: ${currentLetter})`;
        voteArea.classList.remove('hidden');
        
        currentPlayerTurnEl.textContent = `Validando resposta de: ${currentPlayer.name}`;
    }

    // NOVA FUNÇÃO (Chamada pelo botão "Aceitar")
    function acceptAnswer() {
        voteArea.classList.add('hidden');
        messageDisplay.textContent = `Resposta aceita! Próximo...`;
        messageDisplay.style.color = 'green';
        
        // Passa o turno
        setTimeout(nextTurn, 1000); // Pequena pausa
    }

    // NOVA FUNÇÃO (Chamada pelo botão "Recusar")
    function rejectAnswer() {
        voteArea.classList.add('hidden');
        
        // Elimina o jogador
        eliminatePlayer('Resposta recusada pelos jogadores! 💥');
    }

    function eliminatePlayer(message) {
        const player = players[currentPlayerIndex];
        player.inRound = false;
        messageDisplay.textContent = `${player.name} está fora da rodada! (${message})`;
        messageDisplay.style.color = 'red';
        
        document.getElementById(`score-${player.name}`).classList.add('eliminated');

        // Garante que os controles estão desativados
        answerInput.disabled = true;
        submitAnswerBtn.disabled = true;
        voteArea.classList.add('hidden');

        // Pausa por um momento antes de passar o turno
        setTimeout(nextTurn, 1500);
    }

    function endRound(winner) {
        answerInput.disabled = true;
        submitAnswerBtn.disabled = true;
        spinBtn.disabled = false; 
        currentPlayerTurnEl.textContent = 'Rodada Encerrada!';
        timerDisplay.textContent = '-';
        voteArea.classList.add('hidden'); // Esconde votação

        if (winner) {
            winner.score += POINTS_PER_ROUND;
            messageDisplay.textContent = `${winner.name} venceu a rodada e ganhou ${POINTS_PER_ROUND} pontos!`;
            updateScoreboard();

            if (winner.score >= POINTS_TO_WIN) {
                setTimeout(() => { // Atraso para que possam ler a pontuação
                    alert(`FIM DE JOGO! ${winner.name} venceu com ${winner.score} pontos!`);
                    resetGame();
                }, 1000);
            }
        } else {
            messageDisplay.textContent = 'Ninguém venceu esta rodada!';
        }
    }
    
    function resetGame() {
        players = [];
        setupScreen.classList.add('active');
        gameScreen.classList.remove('active');
        playerList.innerHTML = '';
        startGameBtn.disabled = true;
        spinBtn.disabled = false;
        answerInput.disabled = true;
        submitAnswerBtn.disabled = true;
        currentLetterEl.textContent = '?';
        currentThemeEl.textContent = 'TEMA';
        voteArea.classList.add('hidden');
    }
});