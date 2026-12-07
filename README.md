# Kopi Terakhir FC — Warung Kopi FC vs Kampung United

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/sura19/soccer-game-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/sura19/soccer-game-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Game sepak bola 2D orisinal untuk [make.fun — Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600). Lima lawan lima di lapangan kampung: **Warung Kopi FC** (merah marun) melawan **Kampung United** (biru). Satu kopi terakhir dipertaruhkan.

## Main

Buka `game/index.html` di desktop Chrome — tanpa build step, tanpa network request.

- **WASD / panah** — gerak (pemain yang dikontrol ber-ring kuning)
- **Spasi / J** — tembak (bola melambung)
- **X / K** — umpan ke rekan paling sejalur
- **Shift** — sprint (menguras stamina; stamina habis = lari melambat)
- **Klik** — umpan ke arah klik; klik dekat gawang lawan = tembak
- **R** — main lagi setelah peluit akhir

Pertandingan 90 menit (150 detik nyata): passing, pressing, shooting, dan stamina yang menghargai bangun serangan, bukan sekadar kejar bola. Penonton di tribun bereaksi saat gol — spanduk GOOOL! dan hujan confetti. Peluit akhir menampilkan skor akhir dan pencetak gol.

## Struktur

Satu file, satu tugas — nama file menjelaskan isinya:

| File | Tugas |
|---|---|
| `game/src/config.js` | Semua angka tuning, tim, dan formasi |
| `game/src/input.js` | Keyboard + mouse |
| `game/src/pitch.js` | Lapangan, garis, kotak penalti, gawang |
| `game/src/players.js` | Pemain: gerak, stamina, dribel |
| `game/src/ball.js` | Bola: fisika, pantulan, tembakan melambung |
| `game/src/ai.js` | Pressing, support run, kiper, keputusan lawan |
| `game/src/crowd.js` | Tribun penonton + confetti |
| `game/src/audio.js` | Suara sintetis WebAudio (peluit, tendangan, sorakan) |
| `game/src/scoreboard.js` | Papan skor, jam, stamina, layar judul & akhir |
| `game/src/render.js` | Menggambar satu frame |
| `game/src/main.js` | Loop pertandingan, fase, gol, jam |
| `main.ts` | Menyalin `game/` + `screenshots/` ke `/output`, menulis `dossier.json` |
| `vendor/makefun-game.ts` | Pustaka dossier dari kit (tidak diubah) |

Semua nama tim dan pemain adalah karangan — tidak ada klub, pemain, lagu, atau aset game komersial di sini.

## Uji lokal

```sh
node serve.ts        # http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # Node 22
```
