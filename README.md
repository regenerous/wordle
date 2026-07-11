# Wordle

A family-friendly local Wordle-style web app where one person sets a real 5-letter secret word, locks it away, and the rest of the family works together on one shared board to solve it in 6 guesses.

## What is new in Wordle

- The app expands to use the whole screen on iPhone and iPad instead of staying phone-sized.
- The board grows larger on iPad while the custom keyboard stays at a manageable width.
- The iOS native keyboard does not open during guessing; guesses are entered with the app's custom keyboard.
- The custom keyboard spacing was improved so the `ENTER` key text stays inside the key.
- The package now includes launch instructions/scripts for Windows, macOS, and Linux.

## What is included

- Futuristic game-show UI designed for iPhone and iPad screens.
- One shared 6-guess Wordle board.
- Secret word entry screen for the setter.
- The secret word cannot be revealed early from the UI; it appears only after a correct guess or after all 6 guesses are used.
- Real 5-letter word validation for both secret words and guesses using `words.txt`.
- Sound effects that match the game-show style.
- Mute button.
- Animated tile flips, vault effects, toasts, and confetti.
- Windows PowerShell launcher.
- macOS/Linux shell launcher.
- Polished local deployment guide with selectable OS-specific instructions.

## Quick start on Windows

1. Extract `wordle.zip`.
2. Open the extracted `wordle` folder.
3. Right-click inside the folder and choose **Open in Terminal**.
4. Run:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\Start-Wordle.ps1
   ```

5. Leave that PowerShell window open while playing.
6. On phones/tablets connected to the same network, open the phone URL printed by the script, such as `http://192.168.1.25:5173`.

If Windows Firewall asks, choose **Allow on Private networks**.

## Quick start on macOS

From Terminal:

```bash
unzip ~/Downloads/wordle.zip -d ~/Downloads/
cd ~/Downloads/wordle
./start-wordle.sh
```

If macOS says permission is denied:

```bash
chmod +x start-wordle.sh && ./start-wordle.sh
```

Then open the printed URL from your iPhone or iPad.

## Quick start on Linux

From Terminal:

```bash
unzip ~/Downloads/wordle.zip -d ~/Downloads/
cd ~/Downloads/wordle
./start-wordle.sh
```

If permission is denied:

```bash
chmod +x start-wordle.sh && ./start-wordle.sh
```

Then open the printed URL from your phone or tablet.

## Full setup guide

Open this file after extracting the zip:

```text
LOCAL_DEPLOYMENT_GUIDE.html
```

It lets you select Windows, macOS, or Linux and expands the instructions for that operating system.

## Files

- `index.html` — app structure
- `styles.css` — dynamic iPhone/iPad responsive styling and animations
- `app.js` — game logic, validation, sounds, custom keyboard, and UI behavior
- `words.txt` — offline real 5-letter word list
- `Start-Wordle.ps1` — Windows local-network launcher
- `start-wordle.sh` — macOS/Linux launcher
- `LOCAL_DEPLOYMENT_GUIDE.html` — OS-selectable deployment guide with copy buttons

## Notes

This is a local family game, not a security product. The app hides the secret word during normal play and does not provide a reveal button, but a highly technical person could still inspect browser memory/source while the game is running.
