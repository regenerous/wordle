<h1 align="center">Wordle</h1>

<p align="center">
  <strong>A neon, pass-and-play word game built for family game night.</strong><br>
  One person locks in the word. Everyone else gets six guesses to crack it.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-6633CC?style=for-the-badge&logo=css&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=111" alt="JavaScript">
  <img src="https://img.shields.io/badge/No_build_step-38DCFF?style=for-the-badge" alt="No build step">
  <img src="https://img.shields.io/badge/Local_first-39F79B?style=for-the-badge" alt="Local first">
</p>

<p align="center">
  <img src="docs/assets/wordle-hero.png" alt="Wordle setup, gameplay, and victory screens in a neon game-show environment" width="100%">
</p>

<p align="center">
  <a href="https://regenerous.github.io/wordle/">Play in your browser</a> ·
  <a href="#-quick-start">Local setup</a> ·
  <a href="#-how-to-play">How to play</a> ·
  <a href="#-iphone-home-screen">iPhone setup</a> ·
  <a href="#-project-map">Project map</a>
</p>

---

## ✨ Game night, upgraded

Wordle turns the familiar five-letter puzzle into a shared, local multiplayer experience. There are no accounts, ads, remote services, or surprise setup steps—just one device, one secret word, and a room full of opinions.

| 🔐 Pass-and-play setup | 🎯 Focused gameplay | 📱 Made for the couch |
| :--- | :--- | :--- |
| The setter enters a real five-letter word with the private in-app keyboard. | Six guesses, duplicate protection, real-word validation, and clear letter states. | Full-screen iPhone and iPad layouts with no page scrolling or native keyboard interruptions. |

| 🎆 Responsive feedback | 🔊 Game-show energy | 🏠 No server to install |
| :--- | :--- | :--- |
| Keys glow as they are pressed; eliminated letters fade so useful choices stand out. | Synthesized sound effects, animated reveals, toasts, confetti, and a one-tap mute control. | Play in your browser from GitHub Pages or host the files on your own network. |

## 📸 Inside the game

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/secret-word-setup.png" alt="Secret-word setup screen with five tiles orbiting a neon core"><br>
      <strong>Lock the word</strong><br>
      <sub>An animated vault keeps the setter screen lively while the custom keyboard keeps iOS out of the way.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/gameplay.png" alt="Wordle board showing two guesses and illuminated keyboard feedback"><br>
      <strong>Crack the vault</strong><br>
      <sub>Square tiles, high-contrast clues, fast input, and immediate themed feedback.</sub>
    </td>
  </tr>
</table>

## 🎲 How to play

1. **Choose a setter.** They privately enter any valid five-letter English word.
2. **Lock it in.** Tap **Lock Word & Start**, then pass the device to the players.
3. **Work together.** The group has six attempts to identify the secret word.
4. **Read the clues.** Green is correct, gold is present in another position, and grey is absent.
5. **Celebrate—or regroup.** Solve it for confetti, or reveal the answer after the sixth attempt.

> [!TIP]
> Use **New Word** at any time to reset the round. The app asks for confirmation before abandoning an active game.

## 🚀 Quick start

Open [Wordle on GitHub Pages](https://regenerous.github.io/wordle/) in your browser. No download or installation is required.

To host it yourself, use a local launcher below. The launchers use Python when available and fall back to Node's `http-server`.

<details open>
<summary><strong>Windows</strong></summary>

Open PowerShell in the project folder and run:

```powershell
powershell -ExecutionPolicy Bypass -File .\Start-Wordle.ps1
```

To choose a different port:

```powershell
.\Start-Wordle.ps1 -Port 5174
```

If Windows Firewall asks, allow access on **Private networks**. The launcher prints the URL to open on phones and tablets.

</details>

<details open>
<summary><strong>macOS or Linux</strong></summary>

From Terminal:

```bash
chmod +x start-wordle.sh
./start-wordle.sh
```

To choose a different port:

```bash
./start-wordle.sh 5174
```

The launcher prints both the local URL and the address for other devices on your network.

</details>

<details>
<summary><strong>Manual server fallback</strong></summary>

Run this from the repository directory:

```bash
python3 -m http.server 5173 --bind 0.0.0.0
```

Then open `http://localhost:5173` on the computer or `http://YOUR-COMPUTER-IP:5173` on another device.

</details>

### Keep it running after closing Terminal on macOS

```bash
nohup bash ./start-wordle.sh 5174 \
  > ~/Library/Logs/wordle-server.log 2>&1 < /dev/null &

echo $! > /tmp/wordle-server.pid
disown
```

Stop the background server later with:

```bash
kill "$(cat /tmp/wordle-server.pid)"
rm /tmp/wordle-server.pid
```

If the PID file is missing, stop whichever process owns the port:

```bash
lsof -ti :5174 | xargs kill
```

> [!IMPORTANT]
> The computer and phone must be on the same network. Keep the computer awake while playing, and use the launcher’s LAN address—not `localhost`—on the phone.

## 📲 iPhone Home Screen

To play, just open [Wordle](https://regenerous.github.io/wordle/) in Safari. To optionally add a Home Screen shortcut:

1. Tap **Share** in Safari and choose **Add to Home Screen**.
2. Leave **Open as Web App** enabled if Safari shows that option, then tap **Add**.
3. Launch Wordle from its Home Screen icon. The hosted app needs a connection when loading; the shortcut does not add offline support.

The standalone layout keeps controls clear of the safe areas and uses the in-app keyboard. Short viewports can scroll when needed.

## GitHub Pages deployment

In the repository's **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**. The [Pages workflow](.github/workflows/pages.yml) stages the static site and deploys it on pushes to `main`. If you enable Pages after merging the workflow, run **Deploy Wordle to GitHub Pages** from the **Actions** tab on `main`.

There is no compilation or dependency installation. To preview the same files at the production URL path locally:

```bash
preview=$(mktemp -d)
mkdir -p "$preview/wordle/assets"
cp index.html styles.css app.js words.txt manifest.webmanifest "$preview/wordle/"
cp -R assets/icons "$preview/wordle/assets/"
python3 -m http.server 8173 --bind 127.0.0.1 --directory "$preview"
```

Open `http://127.0.0.1:8173/wordle/`. The paths are relative to the app directory, so no base URL or routing configuration is needed.

## 🕹️ Details players will notice

- **Fast custom keyboard** using `pointerdown` so quick taps are not dropped.
- **Press feedback** with a cyan, blue, and magenta glow plus synthesized tap audio.
- **Smart key states** where correct and present clues outrank eliminated-letter styling.
- **Safer guessing** with duplicate-word prevention and a cleared entry field after submission.
- **Private setup** with masked letters, a Peek control, and an inline backspace button.
- **Responsive board** with six rows of square tiles and equal spacing across phone and tablet sizes.
- **Reduced-motion support** for players who prefer less animation.
- **Local word list** containing more than 14,000 valid five-letter words.

> [!NOTE]
> Vibration feedback is best-effort and depends on browser support. The visual glow and sound feedback work independently.

## 🧰 Tech stack

| Layer | What it does |
| :--- | :--- |
| `index.html` | Accessible setup, game board, controls, and semantic status regions |
| `styles.css` | Responsive full-screen layout, safe-area handling, key states, orbital effects, and reveal animations |
| `app.js` | Validation, scoring, fast input, sound synthesis, game state, and feedback |
| `words.txt` | Local dictionary used for secret words and guesses |
| `manifest.webmanifest` | Home Screen launch URL, display mode, and existing icons |
| Launch scripts | Zero-config local-network hosting for Windows, macOS, and Linux |

There are no frameworks, dependencies, API keys, analytics, or cloud services in the game itself.

## 🗺️ Project map

```text
wordle/
├── index.html                   # App structure
├── styles.css                  # Responsive UI and animations
├── app.js                      # Game logic and interaction
├── words.txt                   # Five-letter dictionary
├── manifest.webmanifest        # Home Screen web app metadata
├── Start-Wordle.ps1            # Windows launcher
├── start-wordle.sh             # macOS/Linux launcher
├── LOCAL_DEPLOYMENT_GUIDE.html # Interactive setup guide
└── docs/
    └── assets/                 # README artwork and screenshots
```

## 🔒 Privacy and expectations

Wordle is a local family game, not a security product. It hides the secret word during normal play and never sends it to a remote service. A technically experienced person with access to browser developer tools could still inspect the running page's memory.

---

<p align="center">
  <strong>Pick a word. Pass the phone. Crack the vault.</strong>
</p>
