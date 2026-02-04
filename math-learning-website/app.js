/* ============================================
   MathQuest - Interactive Math Learning App
   ============================================ */

// ============================================
// State Management
// ============================================
let currentProblem = null;
let correctCount = 0;
let totalCount = 0;
let streakCount = 0;
let maxStreak = 0;
let speedGameTimer = null;
let speedGameScore = 0;
let speedGameActive = false;
let topicsExplored = new Set();

// Load saved progress
function loadProgress() {
    const saved = localStorage.getItem('mathquest-progress');
    if (saved) {
        const data = JSON.parse(saved);
        correctCount = data.correctCount || 0;
        totalCount = data.totalCount || 0;
        maxStreak = data.maxStreak || 0;
        topicsExplored = new Set(data.topicsExplored || []);

        updateStats();
        updateProgressDisplay();
        checkAchievements();
    }
}

// Save progress
function saveProgress() {
    const data = {
        correctCount,
        totalCount,
        maxStreak,
        topicsExplored: Array.from(topicsExplored),
        timestamp: new Date().toISOString()
    };
    localStorage.setItem('mathquest-progress', JSON.stringify(data));
    updateProgressDisplay();
}

// ============================================
// Problem Generation
// ============================================
const problemGenerators = {
    arithmetic: {
        easy: () => {
            const ops = ['+', '-'];
            const op = ops[Math.floor(Math.random() * ops.length)];
            let a = Math.floor(Math.random() * 20) + 1;
            let b = Math.floor(Math.random() * 20) + 1;
            if (op === '-' && b > a) [a, b] = [b, a];
            return {
                question: `${a} ${op} ${b} = ?`,
                answer: op === '+' ? a + b : a - b,
                hint: op === '+' ? 'Add the two numbers together' : 'Subtract the second number from the first'
            };
        },
        medium: () => {
            const ops = ['+', '-', '×'];
            const op = ops[Math.floor(Math.random() * ops.length)];
            let a = Math.floor(Math.random() * 50) + 10;
            let b = Math.floor(Math.random() * 20) + 1;
            if (op === '-' && b > a) [a, b] = [b, a];
            if (op === '×') b = Math.floor(Math.random() * 12) + 1;
            const answer = op === '+' ? a + b : op === '-' ? a - b : a * b;
            return {
                question: `${a} ${op} ${b} = ?`,
                answer,
                hint: `Break down the problem: ${op === '×' ? `${a} × ${b} is ${a} added ${b} times` : 'Try working step by step'}`
            };
        },
        hard: () => {
            const ops = ['×', '÷'];
            const op = ops[Math.floor(Math.random() * ops.length)];
            let a, b, answer;
            if (op === '÷') {
                b = Math.floor(Math.random() * 12) + 2;
                answer = Math.floor(Math.random() * 20) + 1;
                a = b * answer;
            } else {
                a = Math.floor(Math.random() * 50) + 20;
                b = Math.floor(Math.random() * 15) + 5;
                answer = a * b;
            }
            return {
                question: `${a} ${op} ${b} = ?`,
                answer,
                hint: op === '÷' ? 'Think: what number times the divisor equals the dividend?' : 'Break into smaller multiplications'
            };
        }
    },
    algebra: {
        easy: () => {
            const x = Math.floor(Math.random() * 10) + 1;
            const b = Math.floor(Math.random() * 20) + 1;
            const result = x + b;
            return {
                question: `x + ${b} = ${result}, x = ?`,
                answer: x,
                hint: `Subtract ${b} from both sides of the equation`
            };
        },
        medium: () => {
            const x = Math.floor(Math.random() * 10) + 1;
            const a = Math.floor(Math.random() * 5) + 2;
            const b = Math.floor(Math.random() * 10);
            const result = a * x + b;
            return {
                question: `${a}x + ${b} = ${result}, x = ?`,
                answer: x,
                hint: `First subtract ${b}, then divide by ${a}`
            };
        },
        hard: () => {
            const x = Math.floor(Math.random() * 8) + 2;
            const a = Math.floor(Math.random() * 3) + 2;
            const b = Math.floor(Math.random() * 10) + 1;
            const c = Math.floor(Math.random() * 3) + 1;
            const d = a * x + b - c * x;
            return {
                question: `${a}x + ${b} = ${c}x + ${d + c * x}, x = ?`,
                answer: x,
                hint: 'Move all x terms to one side and numbers to the other'
            };
        }
    },
    geometry: {
        easy: () => {
            const type = Math.random() > 0.5 ? 'rectangle' : 'square';
            if (type === 'square') {
                const side = Math.floor(Math.random() * 10) + 2;
                return {
                    question: `Area of square with side ${side}?`,
                    answer: side * side,
                    hint: 'Area of square = side × side'
                };
            } else {
                const w = Math.floor(Math.random() * 10) + 2;
                const h = Math.floor(Math.random() * 10) + 2;
                return {
                    question: `Area of rectangle: ${w} × ${h}?`,
                    answer: w * h,
                    hint: 'Area = width × height'
                };
            }
        },
        medium: () => {
            const type = Math.random() > 0.5 ? 'triangle' : 'perimeter';
            if (type === 'triangle') {
                const base = Math.floor(Math.random() * 10) + 2;
                const height = Math.floor(Math.random() * 10) + 2;
                return {
                    question: `Triangle area: base=${base}, height=${height}?`,
                    answer: (base * height) / 2,
                    hint: 'Area of triangle = ½ × base × height'
                };
            } else {
                const w = Math.floor(Math.random() * 10) + 3;
                const h = Math.floor(Math.random() * 10) + 3;
                return {
                    question: `Perimeter of rectangle: ${w} × ${h}?`,
                    answer: 2 * (w + h),
                    hint: 'Perimeter = 2 × (width + height)'
                };
            }
        },
        hard: () => {
            const a = Math.floor(Math.random() * 8) + 3;
            const b = Math.floor(Math.random() * 8) + 3;
            const c = Math.sqrt(a * a + b * b);
            if (Number.isInteger(c)) {
                return {
                    question: `Pythagorean: a=${a}, b=${b}, c=?`,
                    answer: c,
                    hint: 'c² = a² + b², so c = √(a² + b²)'
                };
            } else {
                // Use Pythagorean triples
                const triples = [[3,4,5], [5,12,13], [8,15,17], [7,24,25]];
                const [tA, tB, tC] = triples[Math.floor(Math.random() * triples.length)];
                return {
                    question: `Pythagorean: a=${tA}, b=${tB}, c=?`,
                    answer: tC,
                    hint: 'c² = a² + b², so c = √(a² + b²)'
                };
            }
        }
    },
    fractions: {
        easy: () => {
            const num = Math.floor(Math.random() * 5) + 1;
            const den = Math.floor(Math.random() * 4) + 2;
            const whole = Math.floor(Math.random() * 5) + 1;
            const result = num + whole * den;
            return {
                question: `${num}/${den} + ${whole} = ?/${den}`,
                answer: result,
                hint: `Convert ${whole} to ${whole * den}/${den} first`
            };
        },
        medium: () => {
            const num1 = Math.floor(Math.random() * 5) + 1;
            const num2 = Math.floor(Math.random() * 5) + 1;
            const den = Math.floor(Math.random() * 6) + 2;
            return {
                question: `${num1}/${den} + ${num2}/${den} = ?/${den}`,
                answer: num1 + num2,
                hint: 'When denominators are the same, just add the numerators'
            };
        },
        hard: () => {
            const percent = [10, 20, 25, 50, 75][Math.floor(Math.random() * 5)];
            const number = Math.floor(Math.random() * 10) * 20 + 20;
            return {
                question: `${percent}% of ${number} = ?`,
                answer: (percent / 100) * number,
                hint: `${percent}% means ${percent}/100, so multiply ${number} by ${percent/100}`
            };
        }
    }
};

// Generate a new problem
function generateProblem() {
    const topic = document.getElementById('practice-topic').value;
    const difficulty = document.getElementById('practice-difficulty').value;

    topicsExplored.add(topic);

    const generator = problemGenerators[topic]?.[difficulty];
    if (!generator) {
        currentProblem = problemGenerators.arithmetic.easy();
    } else {
        currentProblem = generator();
    }

    document.getElementById('problem-text').textContent = currentProblem.question;
    document.getElementById('answer-input').value = '';
    document.getElementById('feedback').textContent = '';
    document.getElementById('feedback').className = 'feedback';
    document.getElementById('hint-text').className = 'hint-text';
    document.getElementById('hint-text').textContent = '';
    document.getElementById('answer-input').focus();
}

// Check the user's answer
function checkAnswer() {
    if (!currentProblem) {
        generateProblem();
        return;
    }

    const userAnswer = parseFloat(document.getElementById('answer-input').value);
    const feedbackEl = document.getElementById('feedback');

    if (isNaN(userAnswer)) {
        feedbackEl.textContent = 'Please enter a number';
        feedbackEl.className = 'feedback incorrect';
        return;
    }

    totalCount++;

    // Check if answer is correct (with small tolerance for decimals)
    const isCorrect = Math.abs(userAnswer - currentProblem.answer) < 0.001;

    if (isCorrect) {
        correctCount++;
        streakCount++;
        if (streakCount > maxStreak) maxStreak = streakCount;

        feedbackEl.textContent = getPositiveFeedback();
        feedbackEl.className = 'feedback correct';

        // Auto-generate new problem after short delay
        setTimeout(generateProblem, 1000);
    } else {
        streakCount = 0;
        feedbackEl.textContent = `Not quite. The answer is ${currentProblem.answer}`;
        feedbackEl.className = 'feedback incorrect';
    }

    updateStats();
    saveProgress();
    checkAchievements();
}

// Positive feedback messages
function getPositiveFeedback() {
    const messages = [
        'Correct! 🎉',
        'Great job! ✨',
        'Excellent! 🌟',
        'Perfect! 💯',
        'Amazing! 🚀',
        'You got it! 👏',
        'Brilliant! 💡',
        'Well done! 🎯'
    ];
    return messages[Math.floor(Math.random() * messages.length)];
}

// Show hint
function showHint() {
    if (!currentProblem) return;

    const hintEl = document.getElementById('hint-text');
    hintEl.textContent = currentProblem.hint;
    hintEl.className = 'hint-text visible';
}

// Handle Enter key
function handleKeyPress(event) {
    if (event.key === 'Enter') {
        checkAnswer();
    }
}

// Update statistics display
function updateStats() {
    document.getElementById('correct-count').textContent = correctCount;
    document.getElementById('total-count').textContent = totalCount;
    document.getElementById('streak-count').textContent = streakCount;
    const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
    document.getElementById('accuracy').textContent = accuracy + '%';
}

// ============================================
// Progress & Achievements
// ============================================
function updateProgressDisplay() {
    document.getElementById('lessons-completed').textContent = topicsExplored.size;
    document.getElementById('problems-solved').textContent = totalCount;
    document.getElementById('total-points').textContent = correctCount * 10;

    // Update skill bars
    const topics = ['arithmetic', 'algebra', 'geometry', 'fractions'];
    topics.forEach(topic => {
        const progress = topicsExplored.has(topic) ? Math.min(100, Math.round((correctCount / 10) * 20)) : 0;
        const bar = document.getElementById(`${topic}-bar`);
        const text = document.getElementById(`${topic}-progress`);
        if (bar) bar.style.width = `${progress}%`;
        if (text) text.textContent = `${progress}%`;
    });
}

// Check and unlock achievements
function checkAchievements() {
    const achievements = [
        { id: 'first-problem', condition: totalCount >= 1 },
        { id: 'streak-5', condition: maxStreak >= 5 },
        { id: 'perfect-10', condition: maxStreak >= 10 },
        { id: 'math-master', condition: totalCount >= 100 },
        { id: 'explorer', condition: topicsExplored.size >= 4 }
    ];

    let newUnlocks = 0;

    achievements.forEach(({ id, condition }) => {
        const el = document.querySelector(`[data-achievement="${id}"]`);
        if (el && condition && el.classList.contains('locked')) {
            el.classList.remove('locked');
            el.classList.add('unlocked', 'just-unlocked');
            newUnlocks++;
            setTimeout(() => el.classList.remove('just-unlocked'), 1500);
        }
    });

    document.getElementById('achievements-earned').textContent =
        document.querySelectorAll('.achievement.unlocked').length;
}

// ============================================
// Topics & Lessons
// ============================================
const lessons = {
    arithmetic: {
        title: 'Arithmetic Fundamentals',
        content: `
            <div class="lesson-content">
                <p>Arithmetic is the foundation of all mathematics. It involves four basic operations:</p>

                <h3>Addition (+)</h3>
                <p>Combining numbers to get a sum.</p>
                <div class="lesson-example">5 + 3 = 8</div>

                <h3>Subtraction (-)</h3>
                <p>Finding the difference between numbers.</p>
                <div class="lesson-example">10 - 4 = 6</div>

                <h3>Multiplication (×)</h3>
                <p>Repeated addition of a number.</p>
                <div class="lesson-example">4 × 3 = 12 (same as 4 + 4 + 4)</div>

                <h3>Division (÷)</h3>
                <p>Splitting a number into equal parts.</p>
                <div class="lesson-example">12 ÷ 3 = 4</div>

                <div class="lesson-tip">
                    <strong>Tip:</strong> Practice mental math daily! Start with small numbers and work your way up.
                </div>
            </div>
        `
    },
    algebra: {
        title: 'Introduction to Algebra',
        content: `
            <div class="lesson-content">
                <p>Algebra uses letters (variables) to represent unknown numbers.</p>

                <h3>Variables</h3>
                <p>Letters like x, y, or n that stand for numbers we don't know yet.</p>
                <div class="lesson-example">If x = 5, then x + 3 = 8</div>

                <h3>Solving Equations</h3>
                <p>Finding the value of the variable that makes the equation true.</p>
                <div class="lesson-example">
                    x + 4 = 10<br>
                    x = 10 - 4<br>
                    x = 6
                </div>

                <h3>Key Principle</h3>
                <p>Whatever you do to one side, do to the other!</p>
                <div class="lesson-example">
                    2x = 14<br>
                    2x ÷ 2 = 14 ÷ 2<br>
                    x = 7
                </div>

                <div class="lesson-tip">
                    <strong>Tip:</strong> Always check your answer by plugging it back into the original equation!
                </div>
            </div>
        `
    },
    geometry: {
        title: 'Geometry Basics',
        content: `
            <div class="lesson-content">
                <p>Geometry deals with shapes, sizes, and properties of space.</p>

                <h3>Area Formulas</h3>
                <div class="lesson-example">
                    Square: A = s² (side squared)<br>
                    Rectangle: A = l × w (length × width)<br>
                    Triangle: A = ½ × b × h (half base × height)<br>
                    Circle: A = πr² (pi × radius squared)
                </div>

                <h3>Perimeter Formulas</h3>
                <div class="lesson-example">
                    Square: P = 4s<br>
                    Rectangle: P = 2(l + w)<br>
                    Circle (Circumference): C = 2πr
                </div>

                <h3>Pythagorean Theorem</h3>
                <p>For right triangles: a² + b² = c²</p>
                <div class="lesson-example">
                    If a = 3 and b = 4<br>
                    c² = 9 + 16 = 25<br>
                    c = 5
                </div>

                <div class="lesson-tip">
                    <strong>Tip:</strong> Draw pictures! Visualizing problems makes geometry much easier.
                </div>
            </div>
        `
    },
    fractions: {
        title: 'Fractions & Decimals',
        content: `
            <div class="lesson-content">
                <p>Fractions represent parts of a whole.</p>

                <h3>Fraction Basics</h3>
                <div class="lesson-example">
                    ½ means 1 part out of 2 equal parts<br>
                    ¾ means 3 parts out of 4 equal parts
                </div>

                <h3>Adding Fractions</h3>
                <p>Same denominator: just add numerators</p>
                <div class="lesson-example">
                    ¼ + ²⁄₄ = ¾
                </div>

                <h3>Converting to Decimals</h3>
                <p>Divide the numerator by the denominator</p>
                <div class="lesson-example">
                    ½ = 1 ÷ 2 = 0.5<br>
                    ¾ = 3 ÷ 4 = 0.75
                </div>

                <h3>Percentages</h3>
                <p>Percentages are fractions out of 100</p>
                <div class="lesson-example">
                    50% = 50/100 = ½<br>
                    25% of 80 = 0.25 × 80 = 20
                </div>

                <div class="lesson-tip">
                    <strong>Tip:</strong> Remember: percent means "per hundred"!
                </div>
            </div>
        `
    },
    statistics: {
        title: 'Statistics Basics',
        content: `
            <div class="lesson-content">
                <p>Statistics helps us understand and analyze data.</p>

                <h3>Mean (Average)</h3>
                <p>Add all numbers, divide by count</p>
                <div class="lesson-example">
                    Data: 4, 8, 6, 2, 10<br>
                    Mean = (4+8+6+2+10) ÷ 5 = 6
                </div>

                <h3>Median</h3>
                <p>The middle number when sorted</p>
                <div class="lesson-example">
                    Sorted: 2, 4, 6, 8, 10<br>
                    Median = 6 (middle value)
                </div>

                <h3>Mode</h3>
                <p>The most frequent number</p>
                <div class="lesson-example">
                    Data: 3, 5, 5, 7, 5, 9<br>
                    Mode = 5 (appears 3 times)
                </div>

                <div class="lesson-tip">
                    <strong>Tip:</strong> Mean is affected by outliers, median is not!
                </div>
            </div>
        `
    },
    calculus: {
        title: 'Introduction to Calculus',
        content: `
            <div class="lesson-content">
                <p>Calculus studies continuous change - the mathematics of motion and growth.</p>

                <h3>Limits</h3>
                <p>What value does a function approach?</p>
                <div class="lesson-example">
                    lim(x→2) x² = 4<br>
                    As x gets closer to 2, x² gets closer to 4
                </div>

                <h3>Derivatives</h3>
                <p>The rate of change at any point</p>
                <div class="lesson-example">
                    If f(x) = x²<br>
                    Then f'(x) = 2x<br>
                    At x=3, rate of change = 6
                </div>

                <h3>Integrals</h3>
                <p>Finding area under curves</p>
                <div class="lesson-example">
                    ∫x dx = ½x² + C
                </div>

                <div class="lesson-tip">
                    <strong>Tip:</strong> Derivatives and integrals are inverses of each other!
                </div>
            </div>
        `
    }
};

function startTopic(topic) {
    const lesson = lessons[topic];
    if (!lesson) return;

    topicsExplored.add(topic);
    saveProgress();

    const container = document.getElementById('lesson-container');
    container.innerHTML = `
        <h2>${lesson.title}</h2>
        ${lesson.content}
        <div style="margin-top: 2rem; text-align: center;">
            <button class="btn btn-primary" onclick="closeModal(); document.getElementById('practice-topic').value='${topic}'; document.getElementById('practice').scrollIntoView({behavior: 'smooth'}); generateProblem();">
                Practice ${topic.charAt(0).toUpperCase() + topic.slice(1)}
            </button>
        </div>
    `;

    document.getElementById('lesson-modal').classList.add('active');
}

function closeModal() {
    document.getElementById('lesson-modal').classList.remove('active');
}

// ============================================
// Resources: Formulas
// ============================================
function showFormulas() {
    document.getElementById('formula-modal').classList.add('active');
}

function closeFormulaModal() {
    document.getElementById('formula-modal').classList.remove('active');
}

// ============================================
// Resources: Calculator
// ============================================
let calcExpression = '';

function openCalculator() {
    document.getElementById('calculator-modal').classList.add('active');
    calcExpression = '';
    document.getElementById('calc-display').value = '';
}

function closeCalculatorModal() {
    document.getElementById('calculator-modal').classList.remove('active');
}

function appendCalc(value) {
    calcExpression += value;
    document.getElementById('calc-display').value = calcExpression;
}

function clearCalc() {
    calcExpression = '';
    document.getElementById('calc-display').value = '';
}

function calculateResult() {
    try {
        const result = eval(calcExpression);
        document.getElementById('calc-display').value = result;
        calcExpression = String(result);
    } catch (e) {
        document.getElementById('calc-display').value = 'Error';
        calcExpression = '';
    }
}

// ============================================
// Resources: Scratchpad
// ============================================
let scratchpadCanvas, scratchpadCtx;
let isDrawing = false;
let lastX = 0;
let lastY = 0;

function openScratchpad() {
    document.getElementById('scratchpad-modal').classList.add('active');

    setTimeout(() => {
        scratchpadCanvas = document.getElementById('scratchpad-canvas');
        scratchpadCtx = scratchpadCanvas.getContext('2d');

        // Set canvas size
        const container = scratchpadCanvas.parentElement;
        scratchpadCanvas.width = container.clientWidth - 20;
        scratchpadCanvas.height = 400;

        // Fill with white
        scratchpadCtx.fillStyle = 'white';
        scratchpadCtx.fillRect(0, 0, scratchpadCanvas.width, scratchpadCanvas.height);

        // Setup drawing
        scratchpadCanvas.addEventListener('mousedown', startDrawing);
        scratchpadCanvas.addEventListener('mousemove', draw);
        scratchpadCanvas.addEventListener('mouseup', stopDrawing);
        scratchpadCanvas.addEventListener('mouseout', stopDrawing);

        // Touch support
        scratchpadCanvas.addEventListener('touchstart', handleTouchStart);
        scratchpadCanvas.addEventListener('touchmove', handleTouchMove);
        scratchpadCanvas.addEventListener('touchend', stopDrawing);
    }, 100);
}

function closeScratchpadModal() {
    document.getElementById('scratchpad-modal').classList.remove('active');
}

function startDrawing(e) {
    isDrawing = true;
    [lastX, lastY] = [e.offsetX, e.offsetY];
}

function draw(e) {
    if (!isDrawing) return;

    const color = document.getElementById('pen-color').value;
    const size = document.getElementById('pen-size').value;

    scratchpadCtx.beginPath();
    scratchpadCtx.strokeStyle = color;
    scratchpadCtx.lineWidth = size;
    scratchpadCtx.lineCap = 'round';
    scratchpadCtx.lineJoin = 'round';
    scratchpadCtx.moveTo(lastX, lastY);
    scratchpadCtx.lineTo(e.offsetX, e.offsetY);
    scratchpadCtx.stroke();

    [lastX, lastY] = [e.offsetX, e.offsetY];
}

function stopDrawing() {
    isDrawing = false;
}

function handleTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = scratchpadCanvas.getBoundingClientRect();
    isDrawing = true;
    lastX = touch.clientX - rect.left;
    lastY = touch.clientY - rect.top;
}

function handleTouchMove(e) {
    e.preventDefault();
    if (!isDrawing) return;

    const touch = e.touches[0];
    const rect = scratchpadCanvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    const color = document.getElementById('pen-color').value;
    const size = document.getElementById('pen-size').value;

    scratchpadCtx.beginPath();
    scratchpadCtx.strokeStyle = color;
    scratchpadCtx.lineWidth = size;
    scratchpadCtx.lineCap = 'round';
    scratchpadCtx.moveTo(lastX, lastY);
    scratchpadCtx.lineTo(x, y);
    scratchpadCtx.stroke();

    lastX = x;
    lastY = y;
}

function clearScratchpad() {
    scratchpadCtx.fillStyle = 'white';
    scratchpadCtx.fillRect(0, 0, scratchpadCanvas.width, scratchpadCanvas.height);
}

// ============================================
// Resources: Games
// ============================================
function openGames() {
    document.getElementById('games-modal').classList.add('active');
}

function closeGamesModal() {
    document.getElementById('games-modal').classList.remove('active');
}

// Speed Math Game
function startSpeedMath() {
    closeGamesModal();
    document.getElementById('speed-game-modal').classList.add('active');
    document.getElementById('game-timer').textContent = '60';
    document.getElementById('game-problem').textContent = 'Press Start!';
    document.getElementById('game-answer').value = '';
    document.getElementById('game-score').textContent = '0';
    document.getElementById('start-game-btn').style.display = 'inline-block';
    speedGameScore = 0;
    speedGameActive = false;
}

function beginSpeedMath() {
    speedGameActive = true;
    speedGameScore = 0;
    document.getElementById('start-game-btn').style.display = 'none';
    document.getElementById('game-answer').focus();

    let timeLeft = 60;
    document.getElementById('game-timer').textContent = timeLeft;

    generateSpeedProblem();

    speedGameTimer = setInterval(() => {
        timeLeft--;
        document.getElementById('game-timer').textContent = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(speedGameTimer);
            speedGameActive = false;
            document.getElementById('game-problem').textContent = `Time's up! Final score: ${speedGameScore}`;
            document.getElementById('start-game-btn').textContent = 'Play Again';
            document.getElementById('start-game-btn').style.display = 'inline-block';

            // Update main stats
            totalCount += speedGameScore;
            correctCount += speedGameScore;
            saveProgress();
        }
    }, 1000);
}

function generateSpeedProblem() {
    const ops = ['+', '-', '×'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a = Math.floor(Math.random() * 12) + 1;
    let b = Math.floor(Math.random() * 12) + 1;

    if (op === '-' && b > a) [a, b] = [b, a];

    let answer;
    switch(op) {
        case '+': answer = a + b; break;
        case '-': answer = a - b; break;
        case '×': answer = a * b; break;
    }

    currentProblem = { question: `${a} ${op} ${b}`, answer };
    document.getElementById('game-problem').textContent = currentProblem.question;
    document.getElementById('game-answer').value = '';
}

function handleGameKeyPress(event) {
    if (event.key === 'Enter' && speedGameActive) {
        const userAnswer = parseInt(document.getElementById('game-answer').value);
        if (userAnswer === currentProblem.answer) {
            speedGameScore++;
            document.getElementById('game-score').textContent = speedGameScore;
        }
        generateSpeedProblem();
    }
}

function closeSpeedGame() {
    if (speedGameTimer) clearInterval(speedGameTimer);
    speedGameActive = false;
    document.getElementById('speed-game-modal').classList.remove('active');
}

// Number Memory Game
function startNumberMemory() {
    closeGamesModal();
    alert('Number Memory game coming soon! Practice with Speed Math for now.');
}

// Math Puzzle Game
function startMathPuzzle() {
    closeGamesModal();
    alert('Math Puzzle game coming soon! Practice with Speed Math for now.');
}

// ============================================
// Navigation & UI
// ============================================
// Mobile menu toggle
document.querySelector('.mobile-menu-btn')?.addEventListener('click', function() {
    const navLinks = document.querySelector('.nav-links');
    navLinks.classList.toggle('active');
});

// Close modals on outside click
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', function(e) {
        if (e.target === this) {
            this.classList.remove('active');
            if (speedGameTimer) clearInterval(speedGameTimer);
        }
    });
});

// Smooth scroll for nav links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// ============================================
// Initialize
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    loadProgress();
    updateStats();
    updateProgressDisplay();

    // Add intersection observer for animations
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.topic-card, .resource-card, .overview-card').forEach(el => {
        observer.observe(el);
    });
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Escape to close modals
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
        if (speedGameTimer) clearInterval(speedGameTimer);
    }
});
