
const display = document.getElementById("display");
const expressionDisplay = document.getElementById("expression");
const statusDisplay = document.getElementById("status");
const historyList = document.getElementById("historyList");

let currentExpression = "";
let history = [];
let justCalculated = false;
let cursorPosition = 0;

// Update display and keep cursor at the selected position
function updateDisplay() {
    display.value = currentExpression || "0";

    cursorPosition = Math.max(
        0,
        Math.min(cursorPosition, currentExpression.length)
    );

    display.focus();
    display.setSelectionRange(cursorPosition, cursorPosition);
}

function updateStatus(message = "READY") {
    statusDisplay.textContent = message;
}


// Clear calculator
function clearDisplay() {
    currentExpression = "0";
    cursorPosition = currentExpression.length;
    justCalculated = false;

    expressionDisplay.textContent = "";

    display.value = "0";
    display.focus();
    display.setSelectionRange(1, 1);

    updateStatus();
}


// Insert text at cursor position
function insertText(text) {
    // After calculation, start a fresh expression
    if (justCalculated) {
        currentExpression = "";
        cursorPosition = 0;
        justCalculated = false;
    }

    // Replace the starting zero when typing the first number
    if (
        currentExpression === "0" &&
        cursorPosition === 1 &&
        /^[0-9]$/.test(text)
    ) {
        currentExpression = text;
        cursorPosition = 1;
        updateDisplay();
        return;
    }

    currentExpression =
        currentExpression.slice(0, cursorPosition) +
        text +
        currentExpression.slice(cursorPosition);

    cursorPosition += text.length;
    updateDisplay();
}

// Delete previous character
function deleteNumber() {
    if (cursorPosition > 0) {
        currentExpression =
            currentExpression.slice(0, cursorPosition - 1) +
            currentExpression.slice(cursorPosition);

        cursorPosition--;
    }

    updateDisplay();
    updateStatus();
}

// Delete next character
function deleteForward() {
    if (cursorPosition < currentExpression.length) {
        currentExpression =
            currentExpression.slice(0, cursorPosition) +
            currentExpression.slice(cursorPosition + 1);
    }

    updateDisplay();
}

// Add number
function addNumber(number) {
    insertText(number);
}

// Add decimal
function addDecimal() {
    const left = currentExpression.slice(0, cursorPosition);
    const currentNumber = left.split(/[+\-*/^()]/).pop();

    if (!currentNumber.includes(".")) {
        insertText(currentNumber === "" ? "0." : ".");
    }
}

// Add operator
function chooseOperator(operator) {
    justCalculated = false;

    if (!currentExpression && operator === "-") {
        insertText("-");
        return;
    }

    const before = currentExpression[cursorPosition - 1];

    if (/[+\-*/^]/.test(before || "")) {
        currentExpression =
            currentExpression.slice(0, cursorPosition - 1) +
            operator +
            currentExpression.slice(cursorPosition);

        updateDisplay();
    } else if (currentExpression) {
        insertText(operator);
    }
}

// Factorial
function factorial(number) {
    if (number < 0 || !Number.isInteger(number) || number > 170) {
        throw new Error("Invalid factorial");
    }

    let result = 1;

    for (let i = 2; i <= number; i++) {
        result *= i;
    }

    return result;
}

// Tokenize expression
function tokenize(expression) {
    const tokens = expression.match(
        /(?:\d+\.?\d*|\.\d+)|[+\-*/^()!]/g
    );

    if (!tokens || tokens.join("") !== expression) {
        throw new Error("Invalid expression");
    }

    return tokens;
}

// Evaluate expression
function evaluateExpression(expression) {
    const tokens = tokenize(expression);
    let position = 0;

    function parseExpression() {
        let value = parseTerm();

        while (tokens[position] === "+" || tokens[position] === "-") {
            const operator = tokens[position++];
            const right = parseTerm();

            value = operator === "+" ? value + right : value - right;
        }

        return value;
    }

    function parseTerm() {
        let value = parsePower();

        while (tokens[position] === "*" || tokens[position] === "/") {
            const operator = tokens[position++];
            const right = parsePower();

            if (operator === "/" && right === 0) {
                throw new Error("Division by zero");
            }

            value = operator === "*" ? value * right : value / right;
        }

        return value;
    }

    function parsePower() {
        let value = parseUnary();

        if (tokens[position] === "^") {
            position++;
            value = Math.pow(value, parsePower());
        }

        return value;
    }

    function parseUnary() {
        if (tokens[position] === "+") {
            position++;
            return parseUnary();
        }

        if (tokens[position] === "-") {
            position++;
            return -parseUnary();
        }

        return parseFactorial();
    }

    function parseFactorial() {
        let value = parsePrimary();

        while (tokens[position] === "!") {
            position++;
            value = factorial(value);
        }

        return value;
    }

    function parsePrimary() {
        const token = tokens[position++];

        if (token === "(") {
            const value = parseExpression();

            if (tokens[position] !== ")") {
                throw new Error("Missing bracket");
            }

            position++;
            return value;
        }

        const number = Number(token);

        if (!Number.isFinite(number)) {
            throw new Error("Invalid number");
        }

        return number;
    }

    const result = parseExpression();

    if (position !== tokens.length || !Number.isFinite(result)) {
        throw new Error("Invalid calculation");
    }

    return result;
}

// Format result
function formatResult(value) {
    if (!Number.isFinite(value)) {
        throw new Error("Invalid result");
    }

    if (Math.abs(value) < 1e-12) value = 0;

    return Number(value.toPrecision(12)).toString();
}

// Show error
function showError() {
    display.value = "Error";
    updateStatus("ERROR");
}

// History
function addToHistory(expression, result) {
    history.unshift(`${expression} = ${result}`);

    if (history.length > 10) history.pop();

    renderHistory();
}

function renderHistory() {
    historyList.innerHTML = "";

    if (history.length === 0) {
        const item = document.createElement("li");
        item.className = "empty-history";
        item.textContent = "Your calculations will appear here.";
        historyList.appendChild(item);
        return;
    }

    history.forEach(entry => {
        const item = document.createElement("li");
        item.textContent = entry;
        historyList.appendChild(item);
    });
}

// Calculate
function calculate() {
    if (!currentExpression) return;

    try {
        const original = currentExpression;
        const result = evaluateExpression(currentExpression);
        const formatted = formatResult(result);

        expressionDisplay.textContent = original + " =";
        currentExpression = formatted;
        cursorPosition = currentExpression.length;

        updateDisplay();
        updateStatus("SUCCESS");
        addToHistory(original, formatted);

        justCalculated = true;
    } catch {
        showError();
    }
}

// Scientific functions
function scientificFunction(action) {
    if (action === "pi") {
        insertText("3.141592653589793");
        return;
    }

    if (action === "open" || action === "close") {
        insertText(action === "open" ? "(" : ")");
        return;
    }

    if (!currentExpression) return;

    try {
        const value = evaluateExpression(currentExpression);
        let result;

        switch (action) {
            case "sin":
                result = Math.sin(value * Math.PI / 180);
                break;
            case "cos":
                result = Math.cos(value * Math.PI / 180);
                break;
            case "tan":
                result = Math.tan(value * Math.PI / 180);
                break;
            case "sqrt":
                if (value < 0) throw new Error();
                result = Math.sqrt(value);
                break;
            case "square":
                result = value ** 2;
                break;
            case "log":
                if (value <= 0) throw new Error();
                result = Math.log10(value);
                break;
            case "ln":
                if (value <= 0) throw new Error();
                result = Math.log(value);
                break;
            case "factorial":
                result = factorial(value);
                break;
            case "power":
                insertText("^");
                return;
            default:
                return;
        }

        currentExpression = formatResult(result);
        cursorPosition = currentExpression.length;

        updateDisplay();
        updateStatus("SUCCESS");
        justCalculated = true;
    } catch {
        showError();
    }
}

// Calculate percentage
function calculatePercent() {
    if (!currentExpression) return;

    try {
        currentExpression = formatResult(
            evaluateExpression(currentExpression) / 100
        );

        cursorPosition = currentExpression.length;
        justCalculated = false;

        updateDisplay();
        updateStatus("SUCCESS");
    } catch {
        showError();
    }
}

// Clear history
document.getElementById("clearHistory").addEventListener("click", () => {
    history = [];
    renderHistory();
});

// Theme toggle
document.getElementById("themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("light-theme");

    document.getElementById("themeToggle").textContent =
        document.body.classList.contains("light-theme") ? "☾" : "☀";
});

// Calculator buttons
document.querySelectorAll(
    ".buttons button, .scientific-buttons button"
).forEach(button => {
    button.addEventListener("click", () => {
        const action = button.dataset.action;
        const value = button.dataset.value;

        if (value !== undefined) {
            if (action === "operator") {
                chooseOperator(value);
            } else {
                addNumber(value);
            }
            return;
        }

        switch (action) {
            case "clear":
                clearDisplay();
                break;

            case "delete":
                deleteNumber();
                break;

            case "decimal":
                addDecimal();
                break;

            case "calculate":
                calculate();
                break;

            case "sign":
                if (currentExpression) {
                    try {
                        currentExpression = formatResult(
                            -evaluateExpression(currentExpression)
                        );

                        cursorPosition = currentExpression.length;
                        justCalculated = false;
                        updateDisplay();
                    } catch {
                        showError();
                    }
                }
                break;

            case "percent":
                calculatePercent();
                break;

            default:
                scientificFunction(action);
        }
    });
});

// Keyboard and cursor support
display.addEventListener("keydown", event => {
    const key = event.key;

    if (key === "ArrowLeft" || key === "ArrowRight") {
        setTimeout(() => {
            cursorPosition = display.selectionStart;
        }, 0);
        return;
    }

    if (key === "Backspace") {
        event.preventDefault();
        cursorPosition = display.selectionStart;
        deleteNumber();
        return;
    }

    if (key === "Delete") {
        event.preventDefault();
        cursorPosition = display.selectionStart;
        deleteForward();
        return;
    }

    if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculate();
        return;
    }

    if (key === "Escape") {
        event.preventDefault();
        clearDisplay();
        return;
    }

    if (/^[0-9]$/.test(key)) {
        event.preventDefault();
        cursorPosition = display.selectionStart;
        addNumber(key);
        return;
    }

    if (key === ".") {
        event.preventDefault();
        cursorPosition = display.selectionStart;
        addDecimal();
        return;
    }

    if (["+", "-", "*", "/", "^"].includes(key)) {
        event.preventDefault();
        cursorPosition = display.selectionStart;
        chooseOperator(key);
        return;
    }

    if (key === "(" || key === ")") {
        event.preventDefault();
        cursorPosition = display.selectionStart;
        insertText(key);
        return;
    }

    if (key === "%") {
        event.preventDefault();
        calculatePercent();
    }
});

// Track mouse cursor position
display.addEventListener("click", () => {
    cursorPosition = display.selectionStart;
});

display.addEventListener("select", () => {
    cursorPosition = display.selectionStart;
});

display.addEventListener("keyup", () => {
    cursorPosition = display.selectionStart;
});

// Mouse pointer on buttons
document.querySelectorAll(
    ".buttons button, .scientific-buttons button, .theme-btn, #clearHistory"
).forEach(button => {
    button.style.cursor = "pointer";
});

// Initialize calculator
function initializeCalculator() {
    currentExpression = "0";
    cursorPosition = currentExpression.length;

    display.value = currentExpression;
    renderHistory();

    display.focus();
    display.setSelectionRange(
        display.value.length,
        display.value.length
    );
}

window.addEventListener("load", initializeCalculator);

    // Place cursor at the RIGHT END when calculator starts
    cursorPosition = currentExpression.length;
    display.focus();
    display.setSelectionRange(
        currentExpression.length,
        currentExpression.length
    );

window.addEventListener("load", initializeCalculator);
