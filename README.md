<<<<<<< HEAD
I create a interface of mobile calculator
I completed  iphone calculator
=======
#  iPhone iOS 18 Calculator Web App

A pixel-perfect, interactive Apple iOS 18 Calculator replica built with modern HTML, Vanilla CSS, and JavaScript. Featuring authentic haptic audio feedback, dynamic responsive layout (Portrait & Scientific), theme modes (Dark OLED & Silver Light), calculation history, swipe-to-delete gestures, and full physical keyboard support.

---

## ✨ Features

- **Authentic Apple iOS 18 Design**:
  - Precision typography, glassmorphism badges, and smooth ambient background lighting.
  - Realistic Dynamic Island, active battery indicator, Wi-Fi / cellular icons, and live status bar clock.
  - Authentic button colorways: Dark gray numbers, light gray function keys (`AC`, `±`, `%`), and vivid orange operator keys (`÷`, `×`, `−`, `+`, `=`) with Apple's iconic white-fill highlight state.
  - Responsive pill-shaped `0` button and smooth click ripples.

- **Dual Modes (Portrait & Scientific)**:
  - **Portrait Mode**: Standard 4x5 clean keypad for quick daily arithmetic.
  - **Scientific Mode**: Seamlessly expands into a 10x5 grid with full scientific functions:
    - Trigonometric functions (`sin`, `cos`, `tan`, `sinh`, `cosh`, `tanh`, with inverse functions via `2nd`)
    - Radian / Degree toggling (`Rad` / `Deg`)
    - Powers, roots, and logarithms (`x²`, `x³`, `xʸ`, `eˣ`, `10ˣ`, `1/x`, `²√x`, `³√x`, `ʸ√x`, `ln`, `log₁₀`)
    - Parentheses `(` `)` nested operations
    - Mathematical constants: $\pi$ and $e$
    - Factorials (`x!`), random number generator (`Rand`), and scientific notation (`EE`)
    - Memory functions (`mc`, `m+`, `m−`, `mr`) with visual badge indicator

- **Audio Feedback**:
  - Synthesized Apple key click sound using the Web Audio API without needing external audio files.
  - Sound can be toggled on or off via the header toolbar.

- **Calculation History Drawer**:
  - View past calculations with expressions and timestamps.
  - Click any past calculation to immediately reload the result into the display.
  - Clear history with a single click.

- **Theme Switching**:
  - **Dark OLED Mode** (Default iOS dark aesthetic).
  - **Silver Light Mode** (Clean Apple titanium / glass aesthetic).
  - Remembers your chosen theme in `localStorage`.

- **Display & Gestures**:
  - Dynamic font autoscaling: effortlessly shrinks text size as numbers grow longer to fit up to 15 digits.
  - **Swipe-to-delete**: Swipe left or right on the numbers display to delete the last digit.
  - **Click-to-copy**: Tap the display number to copy it directly to your clipboard with animated feedback.

- **Physical Keyboard Support**:
  - Digits `0`–`9` and decimal `.`
  - Operators `+`, `-`, `*`, `/`
  - Equals `=` and `Enter`
  - Backspace: delete last digit
  - Escape: clear (`C` / `AC`)
  - Percent: `%`
  - Parentheses: `(` and `)`
  - Power: `^`
  - Constants: `p` for $\pi$, `e` for $e$
  - Visual flash feedback highlighting the active button on screen when typing on keyboard.

---

## 🚀 Getting Started

Simply open `index.html` in any modern web browser, or launch a local web server:

```bash
# Using Python
python -m http.server 5173

# Or using Node.js
npx serve .
```

Then visit `http://localhost:5173` in your browser.
>>>>>>> f518c40 (Update calculator project)
