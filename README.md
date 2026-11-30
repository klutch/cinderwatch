> **Note:** This is a fork of [kevintngo/cinderwatch](https://github.com/kevintngo/cinderwatch). All credit for the game goes there, and its README is the place to read about what the game is and how it plays. This README only lists what I've changed. I'm using Claude to build on the idea, because I found it pretty fun to play.

# Cinderwatch (fork)

## What I've changed

### Starting and pausing

- The game opens paused, with you in command, and pauses again at the start of each level. The AI commander only plays if you hand it the battle.
- Pausing only stops the fight. Weather, water, flames, sound and level transitions keep going.
- Monsters now only come in waves. The original placed a group of skeletons partway down the road at the start of each level; that's gone, so wave 1 is the first thing out of the cave.

### Towers

<p align="center">
  <img src="media/towers/archer.webp" alt="Archer tower" width="500"><br>
  <b>Archer tower</b><br>
  <sub>Fast flaming arrows that hit ground and air monsters. Its range is now longer than the bombard's.</sub>
</p>

<p align="center">
  <img src="media/towers/bombard.webp" alt="Bombard" width="500"><br>
  <b>Bombard</b><br>
  <sub>Slow shells that burst and hurt everything nearby. Ground only, and it can't hit monsters right beside it.</sub>
</p>

<p align="center">
  <img src="media/towers/spire.webp" alt="Storm spire" width="500"><br>
  <b>Storm spire</b><br>
  <sub>Chain lightning that jumps between monsters and slows them. Hits flyers. Needs a blueprint.</sub>
</p>

<p align="center">
  <img src="media/towers/guard.webp" alt="Guard post" width="500"><br>
  <b>Guard post</b><br>
  <sub>Footmen who block the road and fight monsters hand to hand.</sub>
</p>

<p align="center">
  <img src="media/towers/flame.webp" alt="Flame thrower (new)" width="500"><br>
  <b>Flame thrower (new)</b><br>
  <sub>Sprays fire in a cone at ground and air monsters. Anything caught burns for 5 seconds. Needs a blueprint.</sub>
</p>

<p align="center">
  <img src="media/towers/ice.webp" alt="Ice tower (new)" width="500"><br>
  <b>Ice tower (new)</b><br>
  <sub>Sprays frost that slows monsters by 30% to 60% for 5 seconds. Bosses feel less of it. Needs a blueprint.</sub>
</p>

<p align="center">
  <img src="media/towers/ballista.webp" alt="Ballista (new)" width="500"><br>
  <b>Ballista (new)</b><br>
  <sub>Giant bolts that pierce 2 to 4 monsters, ignore armor and knock them back. Aims for bosses first. Needs a blueprint.</sub>
</p>

- A run starts with the archer tower, bombard and guard post. The rest are unlocked by buying blueprints from the merchant.
- Selling returns 25% of what you spent. Work you haven't started yet, such as a tower placed while paused, is refunded in full.
- When you win a level, your towers sell themselves and your gold carries over.

### The merchant

- After each boss, a merchant's camp rises between levels. It sells three cards: an upgrade for the rest of the run, a bottle for the next level, and a scroll to use once in battle. It also sells the tower blueprints.

![The merchant's camp](media/merchant.jpg)

### Small things

- Click or tap a monster to see a card with its stats and powers.
- A fading log at the bottom of the screen lists builds, sales, waves, leaks, purchases and new monsters.
- At the start of each level, green chevrons run along the road from the cave to the beacon. Press `T` to show them again.
- The ground is split into small tiles. Building, upgrading and explosions send a ripple across them, and towers and monsters ride along.
- The first level builds itself piece by piece, like the others.
- Sound fades with distance from the middle of the view.

### Balance

- Archer and bombard ranges are swapped. Bosses move at three quarters of their old speed.

### Controls that changed

| Input | Action |
| --- | --- |
| `Space` or `P` | Pause |
| `N` | Call the next wave early (was `Space`) |
| `1` `2` `3` | Game speed (these used to pick a tower) |
| `T` | Show the path again |
| Click or tap a monster | Show its card |

Add `#debug` to the address for a small debug menu: win the level, add gold, unlock all towers.

## Run it

Open `index.html`. To rebuild it after changing `src/`, run `python3 tools/build.py`.

`node tools/tower-clips.js` remakes the tower clips in `media/towers/`. You can name towers to only do some, for example `node tools/tower-clips.js archer,ice`. It needs Node 22 or newer, Chrome, and Python with Pillow. Set `CHROME` or `PYTHON` if they aren't found.

## License

[MIT](LICENSE), as in the original. The build includes [three.js](https://threejs.org) r170, also MIT ([notice](vendor/LICENSE-three.txt)).
