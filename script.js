/**
 * Apple iOS Calculator - High Precision Engine & Interactive Controller
 * Replicates complete iOS Portrait & Landscape Scientific Calculator functionality.
 */

(function () {
    'use strict';

    // --- State Variables ---
    let displayValue = '0';
    let storedOperand = null;
    let pendingOperator = null;
    let waitingForOperand = false;
    let lastOperator = null;
    let lastOperand = null;
    let memoryValue = 0;
    let isRadMode = true; // iOS scientific default is Radians
    let is2ndActive = false;
    let soundEnabled = true;
    let history = [];
    let parenStack = [];

    // --- DOM Elements ---
    const displayEl = document.getElementById('display');
    const displaySection = document.getElementById('displaySection');
    const btnClear = document.getElementById('btnClear');
    const radDegIndicator = document.getElementById('radDegIndicator');
    const memoryIndicator = document.getElementById('memoryIndicator');
    const historyExpressionEl = document.getElementById('historyExpression');
    const copyToast = document.getElementById('copyToast');
    const statusTimeEl = document.getElementById('statusTime');
    const modeToggle = document.getElementById('modeToggle');
    const modeText = document.getElementById('modeText');
    const themeToggle = document.getElementById('themeToggle');
    const themeIconSun = document.getElementById('themeIconSun');
    const themeIconMoon = document.getElementById('themeIconMoon');
    const soundToggle = document.getElementById('soundToggle');
    const soundIconOn = document.getElementById('soundIconOn');
    const soundIconOff = document.getElementById('soundIconOff');
    const historyToggle = document.getElementById('historyToggle');
    const historyDrawer = document.getElementById('historyDrawer');
    const historyList = document.getElementById('historyList');
    const closeHistoryBtn = document.getElementById('closeHistoryBtn');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    const deviceChassis = document.getElementById('deviceChassis');
    const btn2nd = document.getElementById('btn2nd');
    const btnExp = document.getElementById('btnExp');
    const btn10pow = document.getElementById('btn10pow');
    const btnLn = document.getElementById('btnLn');
    const btnLog10 = document.getElementById('btnLog10');
    const btnSin = document.getElementById('btnSin');
    const btnCos = document.getElementById('btnCos');
    const btnTan = document.getElementById('btnTan');
    const btnSinh = document.getElementById('btnSinh');
    const btnCosh = document.getElementById('btnCosh');
    const btnTanh = document.getElementById('btnTanh');
    const btnRadDeg = document.getElementById('btnRadDeg');
    const operatorButtons = document.querySelectorAll('.btn-operator');

    // --- Web Audio iOS Keyclick Synthesizer ---
    let audioCtx = null;
    function playIosClickSound() {
        if (!soundEnabled) return;
        try {
            if (!audioCtx) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (AudioContextClass) audioCtx = new AudioContextClass();
            }
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            if (!audioCtx) return;

            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(1400, now);
            osc.frequency.exponentialRampToValueAtTime(180, now + 0.015);

            gain.gain.setValueAtTime(0.3, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.start(now);
            osc.stop(now + 0.016);
        } catch (e) {
            // Audio context silently ignores any error
        }
    }

    // --- Status Bar Clock ---
    function updateClock() {
        const now = new Date();
        let hours = now.getHours();
        let minutes = now.getMinutes();
        minutes = minutes < 10 ? '0' + minutes : minutes;
        if (statusTimeEl) statusTimeEl.textContent = `${hours}:${minutes}`;
    }
    updateClock();
    setInterval(updateClock, 10000);

    // --- Display Formatting & Dynamic Font Scaling ---
    function formatNumberString(str) {
        if (str === 'Error' || str === 'NaN' || str === 'Infinity' || str === '-Infinity') {
            return 'Error';
        }

        // If scientific notation string
        if (str.includes('e') || str.includes('E')) {
            const parts = str.split(/[eE]/);
            const coeff = parseFloat(parts[0]);
            const exp = parts[1];
            return `${coeff.toPrecision(6)}e${exp}`;
        }

        const [integerPart, decimalPart] = str.split('.');
        const isNegative = integerPart.startsWith('-');
        const absInt = isNegative ? integerPart.slice(1) : integerPart;

        // Add commas to integer part
        const formattedInt = absInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        const sign = isNegative ? '-' : '';

        if (decimalPart !== undefined) {
            return `${sign}${formattedInt}.${decimalPart}`;
        }
        return `${sign}${formattedInt}`;
    }

    function updateDisplay() {
        displayEl.textContent = formatNumberString(displayValue);

        // Adjust font size based on length
        const charCount = displayValue.length;
        if (charCount > 12) {
            displayEl.style.fontSize = '2.4rem';
        } else if (charCount > 9) {
            displayEl.style.fontSize = '3.1rem';
        } else if (charCount > 7) {
            displayEl.style.fontSize = '3.8rem';
        } else if (charCount > 5) {
            displayEl.style.fontSize = '4.4rem';
        } else {
            displayEl.style.fontSize = '5rem';
        }

        // Update Clear button text (AC vs C)
        if (displayValue !== '0' || waitingForOperand) {
            btnClear.textContent = 'C';
        } else {
            btnClear.textContent = 'AC';
        }

        // Indicators
        if (memoryIndicator) {
            memoryIndicator.classList.toggle('hidden', memoryValue === 0);
        }
        if (radDegIndicator) {
            radDegIndicator.textContent = isRadMode ? 'Rad' : 'Deg';
            radDegIndicator.classList.remove('hidden');
        }
    }

    function clearSelectedOperators() {
        operatorButtons.forEach(btn => btn.classList.remove('selected'));
    }

    function highlightOperator(op) {
        clearSelectedOperators();
        const activeBtn = Array.from(operatorButtons).find(btn => btn.dataset.op === op);
        if (activeBtn) {
            activeBtn.classList.add('selected');
        }
    }

    // --- Input Digit & Decimal ---
    function inputDigit(digit) {
        clearSelectedOperators();
        if (waitingForOperand) {
            displayValue = digit;
            waitingForOperand = false;
        } else {
            if (displayValue === '0') {
                displayValue = digit;
            } else if (displayValue === '-0') {
                displayValue = '-' + digit;
            } else {
                if (displayValue.replace(/[-.]/g, '').length < 15) {
                    displayValue += digit;
                }
            }
        }
        updateDisplay();
    }

    function inputDecimal() {
        clearSelectedOperators();
        if (waitingForOperand) {
            displayValue = '0.';
            waitingForOperand = false;
        } else if (!displayValue.includes('.')) {
            displayValue += '.';
        }
        updateDisplay();
    }

    // --- Basic Binary Math Calculations ---
    function performCalculation(op, a, b) {
        const precision = 12;
        let res;
        switch (op) {
            case '+':
            case 'add':
                res = a + b;
                break;
            case '−':
            case '-':
            case 'subtract':
                res = a - b;
                break;
            case '×':
            case '*':
            case 'multiply':
                res = a * b;
                break;
            case '÷':
            case '/':
            case 'divide':
                if (b === 0) return 'Error';
                res = a / b;
                break;
            case 'power':
                res = Math.pow(a, b);
                break;
            case 'yroot':
                if (b === 0) return 'Error';
                res = Math.pow(a, 1 / b);
                break;
            case 'ee':
                res = a * Math.pow(10, b);
                break;
            default:
                res = b;
        }

        // Clean precision rounding for floating point issues (e.g. 0.1 + 0.2 = 0.3)
        if (typeof res === 'number') {
            if (!isFinite(res)) return 'Error';
            const fixedStr = parseFloat(res.toPrecision(precision)).toString();
            return fixedStr;
        }
        return res;
    }

    function handleOperator(nextOperator, symbol) {
        const inputValue = parseFloat(displayValue);

        if (pendingOperator && waitingForOperand) {
            // User changed their mind about the operator
            pendingOperator = nextOperator;
            highlightOperator(symbol);
            return;
        }

        if (storedOperand === null) {
            storedOperand = inputValue;
        } else if (pendingOperator) {
            const result = performCalculation(pendingOperator, storedOperand, inputValue);
            if (result === 'Error') {
                displayValue = 'Error';
                storedOperand = null;
                pendingOperator = null;
                updateDisplay();
                return;
            }
            displayValue = String(result);
            storedOperand = parseFloat(result);
        }

        waitingForOperand = true;
        pendingOperator = nextOperator;
        highlightOperator(symbol);
        historyExpressionEl.textContent = `${storedOperand} ${symbol}`;
        updateDisplay();
    }

    // --- Equal Button Evaluation ---
    function handleEquals() {
        clearSelectedOperators();
        const inputValue = parseFloat(displayValue);

        if (pendingOperator) {
            lastOperator = pendingOperator;
            lastOperand = inputValue;

            const expr = `${storedOperand} ${getOpSymbol(pendingOperator)} ${inputValue}`;
            const result = performCalculation(pendingOperator, storedOperand, inputValue);

            if (result === 'Error') {
                displayValue = 'Error';
            } else {
                displayValue = String(result);
                saveHistory(expr, displayValue);
            }

            storedOperand = null;
            pendingOperator = null;
            waitingForOperand = true;
            historyExpressionEl.textContent = '';
        } else if (lastOperator !== null && lastOperand !== null) {
            // Repeated equals press (e.g. 2 + 3 = 5 = 8 = 11)
            const prev = parseFloat(displayValue);
            const expr = `${prev} ${getOpSymbol(lastOperator)} ${lastOperand}`;
            const result = performCalculation(lastOperator, prev, lastOperand);

            if (result === 'Error') {
                displayValue = 'Error';
            } else {
                displayValue = String(result);
                saveHistory(expr, displayValue);
            }
            waitingForOperand = true;
        }

        updateDisplay();
    }

    function getOpSymbol(op) {
        switch (op) {
            case 'add': return '+';
            case 'subtract': return '−';
            case 'multiply': return '×';
            case 'divide': return '÷';
            case 'power': return '^';
            case 'yroot': return 'y√';
            case 'ee': return 'EE';
            default: return '=';
        }
    }

    // --- Clear & Negate & Percent ---
    function handleClear() {
        clearSelectedOperators();
        if (displayValue !== '0') {
            displayValue = '0';
        } else {
            storedOperand = null;
            pendingOperator = null;
            waitingForOperand = false;
            lastOperator = null;
            lastOperand = null;
            historyExpressionEl.textContent = '';
        }
        updateDisplay();
    }

    function handleNegate() {
        if (displayValue === '0' || displayValue === 'Error') return;
        if (displayValue.startsWith('-')) {
            displayValue = displayValue.slice(1);
        } else {
            displayValue = '-' + displayValue;
        }
        updateDisplay();
    }

    function handlePercent() {
        const current = parseFloat(displayValue);
        if (isNaN(current)) return;

        let result;
        if (storedOperand !== null && (pendingOperator === 'add' || pendingOperator === 'subtract')) {
            // iPhone calculation behavior: 100 + 10% = 100 + (100 * 0.10)
            result = storedOperand * (current / 100);
        } else {
            result = current / 100;
        }

        displayValue = parseFloat(result.toPrecision(12)).toString();
        updateDisplay();
    }

    // --- Scientific Functions ---
    function factorial(n) {
        if (n < 0 || !Number.isInteger(n)) return NaN;
        if (n === 0 || n === 1) return 1;
        if (n > 170) return Infinity;
        let res = 1;
        for (let i = 2; i <= n; i++) res *= i;
        return res;
    }

    function handleScientificAction(action) {
        clearSelectedOperators();
        const current = parseFloat(displayValue);

        switch (action) {
            // Memory operations
            case 'mc':
                memoryValue = 0;
                break;
            case 'm-plus':
                memoryValue += current;
                break;
            case 'm-minus':
                memoryValue -= current;
                break;
            case 'mr':
                displayValue = String(memoryValue);
                waitingForOperand = true;
                break;

            // Constants
            case 'constant-pi':
                displayValue = String(Math.PI);
                waitingForOperand = true;
                break;
            case 'constant-e':
                displayValue = String(Math.E);
                waitingForOperand = true;
                break;
            case 'rand':
                displayValue = parseFloat(Math.random().toFixed(8)).toString();
                waitingForOperand = true;
                break;

            // Angle mode
            case 'rad-deg':
                isRadMode = !isRadMode;
                btnRadDeg.textContent = isRadMode ? 'Rad' : 'Deg';
                break;

            // 2nd Mode Toggle
            case '2nd':
                is2ndActive = !is2ndActive;
                btn2nd.classList.toggle('active-toggle', is2ndActive);
                updateSecondModeLabels();
                return;

            // Powers & Roots
            case 'square':
                displayValue = parseFloat(Math.pow(current, 2).toPrecision(12)).toString();
                waitingForOperand = true;
                break;
            case 'cube':
                displayValue = parseFloat(Math.pow(current, 3).toPrecision(12)).toString();
                waitingForOperand = true;
                break;
            case 'power':
                handleOperator('power', '^');
                return;
            case 'exp':
                if (is2ndActive) {
                    handleOperator('power', 'y^x');
                } else {
                    displayValue = parseFloat(Math.exp(current).toPrecision(12)).toString();
                    waitingForOperand = true;
                }
                break;
            case '10pow':
                if (is2ndActive) {
                    displayValue = parseFloat(Math.pow(2, current).toPrecision(12)).toString();
                } else {
                    displayValue = parseFloat(Math.pow(10, current).toPrecision(12)).toString();
                }
                waitingForOperand = true;
                break;
            case 'reciprocal':
                if (current === 0) {
                    displayValue = 'Error';
                } else {
                    displayValue = parseFloat((1 / current).toPrecision(12)).toString();
                }
                waitingForOperand = true;
                break;
            case 'sqrt':
                if (current < 0) {
                    displayValue = 'Error';
                } else {
                    displayValue = parseFloat(Math.sqrt(current).toPrecision(12)).toString();
                }
                waitingForOperand = true;
                break;
            case 'cbrt':
                displayValue = parseFloat(Math.cbrt(current).toPrecision(12)).toString();
                waitingForOperand = true;
                break;
            case 'yroot':
                handleOperator('yroot', 'y√');
                return;

            // Logarithms
            case 'ln':
                if (current <= 0) {
                    displayValue = 'Error';
                } else if (is2ndActive) {
                    displayValue = parseFloat(Math.log2(current).toPrecision(12)).toString();
                } else {
                    displayValue = parseFloat(Math.log(current).toPrecision(12)).toString();
                }
                waitingForOperand = true;
                break;
            case 'log10':
                if (current <= 0) {
                    displayValue = 'Error';
                } else if (is2ndActive) {
                    displayValue = parseFloat(Math.log2(current).toPrecision(12)).toString();
                } else {
                    displayValue = parseFloat(Math.log10(current).toPrecision(12)).toString();
                }
                waitingForOperand = true;
                break;

            // Factorial & Exponential notation
            case 'factorial':
                const fact = factorial(current);
                displayValue = isNaN(fact) ? 'Error' : String(fact);
                waitingForOperand = true;
                break;
            case 'ee':
                handleOperator('ee', 'EE');
                return;

            // Trigonometry
            case 'sin':
                applyTrig(Math.sin, Math.asin, current);
                break;
            case 'cos':
                applyTrig(Math.cos, Math.acos, current);
                break;
            case 'tan':
                applyTrig(Math.tan, Math.atan, current);
                break;

            // Hyperbolic
            case 'sinh':
                applyHyp(Math.sinh, Math.asinh, current);
                break;
            case 'cosh':
                applyHyp(Math.cosh, Math.acosh, current);
                break;
            case 'tanh':
                applyHyp(Math.tanh, Math.atanh, current);
                break;

            // Parentheses
            case 'paren-open':
                parenStack.push({ storedOperand, pendingOperator });
                storedOperand = null;
                pendingOperator = null;
                waitingForOperand = true;
                historyExpressionEl.textContent += ' (';
                return;
            case 'paren-close':
                if (parenStack.length > 0) {
                    handleEquals();
                    const restored = parenStack.pop();
                    storedOperand = restored.storedOperand;
                    pendingOperator = restored.pendingOperator;
                }
                return;
        }

        updateDisplay();
    }

    function applyTrig(standardFn, arcFn, val) {
        let angle = val;
        let res;
        if (!is2ndActive) {
            if (!isRadMode) {
                angle = (angle * Math.PI) / 180;
            }
            res = standardFn(angle);
        } else {
            res = arcFn(val);
            if (!isRadMode) {
                res = (res * 180) / Math.PI;
            }
        }
        displayValue = isNaN(res) ? 'Error' : parseFloat(res.toPrecision(12)).toString();
        waitingForOperand = true;
    }

    function applyHyp(standardFn, arcFn, val) {
        let res = is2ndActive ? arcFn(val) : standardFn(val);
        displayValue = isNaN(res) ? 'Error' : parseFloat(res.toPrecision(12)).toString();
        waitingForOperand = true;
    }

    function updateSecondModeLabels() {
        if (is2ndActive) {
            btnSin.innerHTML = 'sin<sup>−1</sup>';
            btnCos.innerHTML = 'cos<sup>−1</sup>';
            btnTan.innerHTML = 'tan<sup>−1</sup>';
            btnSinh.innerHTML = 'sinh<sup>−1</sup>';
            btnCosh.innerHTML = 'cosh<sup>−1</sup>';
            btnTanh.innerHTML = 'tanh<sup>−1</sup>';
            if (btnExp) btnExp.innerHTML = 'y<sup>x</sup>';
            if (btn10pow) btn10pow.innerHTML = '2<sup>x</sup>';
            if (btnLn) btnLn.innerHTML = 'log<sub>2</sub>';
            if (btnLog10) btnLog10.innerHTML = 'log<sub>y</sub>';
        } else {
            btnSin.textContent = 'sin';
            btnCos.textContent = 'cos';
            btnTan.textContent = 'tan';
            btnSinh.textContent = 'sinh';
            btnCosh.textContent = 'cosh';
            btnTanh.textContent = 'tanh';
            if (btnExp) btnExp.innerHTML = 'e<sup>x</sup>';
            if (btn10pow) btn10pow.innerHTML = '10<sup>x</sup>';
            if (btnLn) btnLn.textContent = 'ln';
            if (btnLog10) btnLog10.innerHTML = 'log<sub>10</sub>';
        }
    }

    // --- Backspace / Gesture Swipe to Delete ---
    function deleteLastDigit() {
        if (waitingForOperand || displayValue === 'Error' || displayValue.length <= 1) {
            displayValue = '0';
        } else {
            displayValue = displayValue.slice(0, -1);
            if (displayValue === '-' || displayValue === '') {
                displayValue = '0';
            }
        }
        updateDisplay();
    }

    // Swipe gesture detection on display
    let touchStartX = 0;
    let touchStartY = 0;

    displaySection.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    displaySection.addEventListener('touchend', (e) => {
        const touchEndX = e.changedTouches[0].screenX;
        const touchEndY = e.changedTouches[0].screenY;
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;

        // Horizontal swipe gesture
        if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
            playIosClickSound();
            deleteLastDigit();
        }
    });

    // Copy to clipboard on display click
    displaySection.addEventListener('click', () => {
        if (displayValue === 'Error') return;
        navigator.clipboard.writeText(displayValue).then(() => {
            copyToast.classList.add('show');
            setTimeout(() => {
                copyToast.classList.remove('show');
            }, 1400);
        }).catch(() => {});
    });

    // --- Calculation History System ---
    function saveHistory(expr, result) {
        history.unshift({ expr, result, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
        if (history.length > 50) history.pop();
        renderHistory();
    }

    function renderHistory() {
        if (history.length === 0) {
            historyList.innerHTML = '<div class="empty-history">No calculations yet</div>';
            return;
        }

        historyList.innerHTML = history.map((item, idx) => `
            <div class="history-item" data-index="${idx}">
                <div class="history-item-expr">${item.expr} =</div>
                <div class="history-item-result">${formatNumberString(item.result)}</div>
            </div>
        `).join('');

        // Clicking a history item restores its result
        historyList.querySelectorAll('.history-item').forEach(el => {
            el.addEventListener('click', () => {
                const item = history[el.dataset.index];
                if (item) {
                    displayValue = item.result;
                    waitingForOperand = true;
                    updateDisplay();
                    historyDrawer.classList.add('hidden');
                }
            });
        });
    }

    // --- Key Click Ripple Feedback ---
    function createRipple(button, event) {
        const circle = document.createElement('span');
        circle.classList.add('key-ripple');
        const diameter = Math.max(button.clientWidth, button.clientHeight);
        const radius = diameter / 2;

        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${button.clientWidth / 2 - radius}px`;
        circle.style.top = `${button.clientHeight / 2 - radius}px`;

        const ripple = button.getElementsByClassName('key-ripple')[0];
        if (ripple) ripple.remove();

        button.appendChild(circle);
        setTimeout(() => circle.remove(), 400);
    }

    // --- Keypad Click Event Dispatcher ---
    const keypad = document.getElementById('keypad');
    keypad.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (!button) return;

        playIosClickSound();
        createRipple(button, e);

        // Digit clicked
        if (button.dataset.digit !== undefined) {
            const digit = button.dataset.digit;
            if (digit === '.') {
                inputDecimal();
            } else {
                inputDigit(digit);
            }
            return;
        }

        // Operator clicked
        if (button.dataset.op !== undefined) {
            handleOperator(button.dataset.action, button.dataset.op);
            return;
        }

        // Special actions
        const action = button.dataset.action;
        switch (action) {
            case 'clear':
                handleClear();
                break;
            case 'negate':
                handleNegate();
                break;
            case 'percent':
                handlePercent();
                break;
            case 'equals':
                handleEquals();
                break;
            default:
                handleScientificAction(action);
                break;
        }
    });

    function flashButton(btn) {
        if (!btn) return;
        btn.classList.add('key-active-flash');
        setTimeout(() => btn.classList.remove('key-active-flash'), 120);
    }

    // --- Physical Keyboard Support ---
    window.addEventListener('keydown', (e) => {
        // Prevent default browser scrolling or quick-find for calculator keys
        if (['+', '-', '*', '/', 'Enter', '=', 'Backspace', 'Escape', '(', ')', '^'].includes(e.key)) {
            e.preventDefault();
        }

        playIosClickSound();

        let targetBtn = null;
        if (e.key >= '0' && e.key <= '9') {
            targetBtn = document.querySelector(`.standard-keys button[data-digit="${e.key}"]`);
            inputDigit(e.key);
        } else if (e.key === '.') {
            targetBtn = document.querySelector('.standard-keys button[data-digit="."]');
            inputDecimal();
        } else if (e.key === '+') {
            targetBtn = document.querySelector('.standard-keys button[data-op="+"]');
            handleOperator('add', '+');
        } else if (e.key === '-') {
            targetBtn = document.querySelector('.standard-keys button[data-op="−"]');
            handleOperator('subtract', '−');
        } else if (e.key === '*') {
            targetBtn = document.querySelector('.standard-keys button[data-op="×"]');
            handleOperator('multiply', '×');
        } else if (e.key === '/') {
            targetBtn = document.querySelector('.standard-keys button[data-op="÷"]');
            handleOperator('divide', '÷');
        } else if (e.key === 'Enter' || e.key === '=') {
            targetBtn = document.querySelector('.standard-keys button[data-action="equals"]');
            handleEquals();
        } else if (e.key === 'Backspace') {
            deleteLastDigit();
        } else if (e.key === 'Escape') {
            targetBtn = btnClear;
            handleClear();
        } else if (e.key === '%') {
            targetBtn = document.querySelector('.standard-keys button[data-action="percent"]');
            handlePercent();
        } else if (e.key === '(') {
            targetBtn = document.querySelector('button[data-action="paren-open"]');
            handleScientificAction('paren-open');
        } else if (e.key === ')') {
            targetBtn = document.querySelector('button[data-action="paren-close"]');
            handleScientificAction('paren-close');
        } else if (e.key === '^') {
            targetBtn = document.querySelector('button[data-action="power"]');
            handleScientificAction('power');
        } else if (e.key.toLowerCase() === 'p') {
            targetBtn = document.querySelector('button[data-action="constant-pi"]');
            handleScientificAction('constant-pi');
        } else if (e.key.toLowerCase() === 'e') {
            targetBtn = document.querySelector('button[data-action="constant-e"]');
            handleScientificAction('constant-e');
        }

        if (targetBtn) {
            flashButton(targetBtn);
        }
    });

    // --- Top Toolbar Actions ---
    // Theme toggle: Light <-> Dark Mode
    function setTheme(isLight) {
        document.body.classList.toggle('theme-light', isLight);
        if (themeIconSun) themeIconSun.classList.toggle('hidden', isLight);
        if (themeIconMoon) themeIconMoon.classList.toggle('hidden', !isLight);
        if (themeToggle) themeToggle.classList.toggle('active', isLight);
        try {
            localStorage.setItem('calc-theme', isLight ? 'light' : 'dark');
        } catch (err) {}
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            playIosClickSound();
            const isLight = !document.body.classList.contains('theme-light');
            setTheme(isLight);
        });
        try {
            if (localStorage.getItem('calc-theme') === 'light') {
                setTheme(true);
            }
        } catch (err) {}
    }

    // Mode toggle: Portrait <-> Scientific
    modeToggle.addEventListener('click', () => {
        playIosClickSound();
        const isScientific = document.body.classList.toggle('scientific-mode');
        modeText.textContent = isScientific ? 'Portrait' : 'Scientific';
        modeToggle.classList.toggle('active', isScientific);
    });

    // Sound toggle
    soundToggle.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        soundIconOn.classList.toggle('hidden', !soundEnabled);
        soundIconOff.classList.toggle('hidden', soundEnabled);
        soundToggle.classList.toggle('active', soundEnabled);
        if (soundEnabled) playIosClickSound();
    });

    // History drawer toggle
    historyToggle.addEventListener('click', () => {
        playIosClickSound();
        historyDrawer.classList.toggle('hidden');
    });

    closeHistoryBtn.addEventListener('click', () => {
        historyDrawer.classList.add('hidden');
    });

    clearHistoryBtn.addEventListener('click', () => {
        history = [];
        renderHistory();
    });

    // Initial display sync
    updateDisplay();
})();