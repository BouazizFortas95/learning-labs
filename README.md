**English** | [العربية](README.ar.md)

# Learning Labs

Nine learning games in one app. They lie on the start page as a stack of cards; choose one and it opens right there. Leave it whenever you like: it waits, paused, until you come back. English and Arabic.

## Screenshots

![The start page: a stack of nine cards, with the Smart Home Lab in front](docs/screenshots/home.jpg)

| | |
| --- | --- |
| ![The front card falling while the next one comes forward](docs/screenshots/turn.jpg) The front card falls and slips behind the others | ![All nine games in a grid](docs/screenshots/grid.jpg) Below the stack: all games at a glance, with your progress |
| ![Algorithm Harbour opened inside the app](docs/screenshots/game.jpg) A game, opened inside the app | <img src="docs/screenshots/mobile.jpg" width="240" alt="Phone layout"> <img src="docs/screenshots/ar/mobile.jpg" width="240" alt="Phone layout in Arabic"> |

The progress in these pictures is made up.

## The games

| Game | What it is about | Tasks |
| --- | --- | --- |
| [PC Building Simulator](https://github.com/BouazizFortas95/pc-building-simulator) | Put a computer together, from the empty case to its first start | 24 |
| [Network Simulator](https://github.com/BouazizFortas95/network-simulator) | Cable an office, hand out addresses, give the guests their own network | 22 |
| [Electronics Lab](https://github.com/BouazizFortas95/electronics-lab) | Build circuits on a breadboard and write the program that runs them | 23 |
| [Logic Lab](https://github.com/BouazizFortas95/logic-lab) | From a single gate to a processor that runs your program | 23 |
| [Robot Workshop](https://github.com/BouazizFortas95/robot-workshop) | Build a robot on two wheels and teach it to follow a line | 23 |
| [Smart Home Lab](https://github.com/BouazizFortas95/smart-home-lab) | Fit a house with lamps and sensors, then live in it for a day | 23 |
| [Solar Power Lab](https://github.com/BouazizFortas95/solar-power-lab) | Run a cabin on power from the sun and get it through the grey days | 23 |
| [Digital Safety Lab](https://github.com/BouazizFortas95/digital-safety-lab) | Give every account its own key, let a week pass and see which doors hold | 23 |
| [Algorithm Harbour](https://github.com/BouazizFortas95/algorithm-harbour) | Cross the Sea of Algorithms, from the first step of a crane to doctoral level | 116 |

## How it behaves

- The stack turns by itself every four and a half seconds. It rests while you point at it, and stops when you pick a card yourself or press "Pause". A card further back comes forward when you click it; on a phone you can also swipe.
- If your system asks for less motion, nothing moves by itself.
- The last two games stay open. The one you left is paused: its clock, its picture and its sound stop.
- The language you choose also applies in the games, and the other way round.
- Progress is saved in your browser. A game that is played on its own page at the same address shares it with this app.

## Run

    npm install
    npm run games      # builds the nine games into public/games (needs git)
    npm run dev        # development server
    npm run build      # production files in dist/
    npm run preview    # serve the production build
    npm test           # stack, progress, languages, pausing and texts

`npm run games` uses the game folders next to this one and downloads those that are missing. With `npm run games -- --published` it takes the published versions named in `src/labs.json`.

The production build must be opened through a web server, not as a local file.

## A copy without internet

**[Download the .zip](https://github.com/BouazizFortas95/learning-labs/releases/tag/v1.2.1)** (under "Assets"), extract it, and start `ابدأ.exe`. This file is from version 1.2.1 and holds the first eight games, without Algorithm Harbour, which can be downloaded [as one file](https://github.com/BouazizFortas95/algorithm-harbour/releases/latest). A copy that you make yourself holds all nine:

    npm run games
    npm run offline    # writes offline-copy/, on Windows only

This makes a folder, and a .zip of it, for a classroom without internet. It holds all games, a guide for the teacher in Arabic, and a small program that serves them. Nothing has to be installed on Windows 10 or 11. The copy starts in Arabic and can be switched to English.

- The program answers only its own computer. With the button "شارك مع القاعة" the teacher can open the games to the other computers on the same network, until it is pressed again.
- It hands out the files of the games and nothing else, and it cannot write. Its source is `offline/Program.cs`. It is not signed, so Windows can warn about an unknown publisher.
- Progress stays in the browser of each player and belongs to the address, so it is separate from the progress on the website.

Tested on one computer, with every other website blocked. Sharing has not been tested in a real classroom network yet.

## Structure

| Folder | Purpose |
| --- | --- |
| `src/labs.json` | The games: name of the repository, version, number of tasks |
| `src/engine` | Pure logic. `stack.ts` (places and movements of the cards), `feature.ts` (which game lies on top), `saved.ts` (progress and language, read from the games' own saves), `pause.ts` (puts a game to sleep), `labs.ts` |
| `src/ui` | `Home.tsx` (start page), `Stack.tsx`, `Card.tsx`, `Player.tsx` (an open game) |
| `src/i18n` | All text in both languages |
| `src/pictures` | Pictures of the games for the cards |
| `scripts/games.mjs` | Collects the games |
| `scripts/offline.mjs`, `offline` | The copy without internet: builder, program, guide for the teacher |

The games know nothing about this app. Each one runs unchanged in a frame.

## Adding a game

The game needs `npm run build` with relative paths and must save its language and its best results in the browser under its own name, as the others do. Add it to `src/labs.json`, give it a colour in `src/engine/labs.ts`, texts in `src/i18n/index.ts`, and two pictures, 800 and 1600 pixels wide, in `src/pictures`.

The phone layout was checked in a browser at phone size, not on a real phone.

The look follows the Superdesign draft "Ethereal Motion Showcase". How it was adapted is described in [docs/design-plan.md](docs/design-plan.md) (in Arabic).

## License

[MIT](LICENSE)
