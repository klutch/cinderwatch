# Cinderwatch (fork)

> This is a fork of [kevintngo/cinderwatch](https://github.com/kevintngo/cinderwatch), a self-playing 3D tower defense in a single HTML file. All credit for the game goes there, and its README is the place to read about what the game is and how it plays. I'm using Claude to build on the idea, because I found it pretty fun to play.
>
> This README only lists what I've changed.

**Contents:** [Starting and pausing](#starting-and-pausing) · [Towers](#towers) · [The merchant](#the-merchant) · [Smaller changes](#smaller-changes) · [Balance](#balance) · [Controls](#controls) · [Running and building](#running-and-building) · [License](#license)

<p align="center">
  <img src="media/intro.webp?v=1" alt="A level building itself tile by tile" width="712">
</p>

## Starting and pausing

- The game opens paused, with you in command, and pauses again at the start of each level. The AI commander only plays if you hand it the battle.
- Pausing only stops the fight. Weather, water, flames, sound and level transitions keep going.
- Monsters now only come in waves. The original placed a group of skeletons partway down the road at the start of each level. That's gone, so wave 1 is the first thing out of the cave.

## Towers

- There are three new towers: the flame thrower, the ice tower and the ballista.
- A run starts with the archer tower, bombard and guard post. The rest are unlocked by buying blueprints from the merchant.
- Selling returns 25% of what you spent. Work you haven't started yet, such as a tower placed while paused, is refunded in full.
- When you win a level, your towers sell themselves and your gold carries over.

### Archer tower

Fast flaming arrows that hit ground and air monsters. Its range is now longer than the bombard's.

![Archer tower](media/towers/archer.webp?v=5)

### Bombard

Slow shells that burst and hurt everything nearby. Ground only, and it can't hit monsters right beside it.

![Bombard](media/towers/bombard.webp?v=5)

### Storm spire

Chain lightning that jumps between monsters and slows them. Hits flyers. Needs a blueprint.

![Storm spire](media/towers/spire.webp?v=7)

### Guard post

Footmen who block the road and fight monsters hand to hand.

![Guard post](media/towers/guard.webp?v=7)

### Flame thrower (new)

Sprays fire in a cone at ground and air monsters. Anything caught burns for 5 seconds. Needs a blueprint.

![Flame thrower](media/towers/flame.webp?v=6)

### Ice tower (new)

Sprays frost that slows monsters by 30% to 60% for 5 seconds. Bosses feel less of it. Needs a blueprint.

![Ice tower](media/towers/ice.webp?v=6)

### Ballista (new)

Giant bolts that pierce 2 to 4 monsters, ignore armor and knock them back. Aims for bosses first. Needs a blueprint.

![Ballista](media/towers/ballista.webp?v=5)

## The merchant

After each boss, a merchant's camp rises between levels. It sells:

- **Three cards:** an upgrade for the rest of the run, a bottle for the next level, and a scroll to use once in battle.
- **Blueprints** for the locked towers. Each one costs more than the last.

<p align="center">
  <img src="media/merchant.webp?v=5" alt="The merchant's camp" width="712">
</p>

## Smaller changes

- Click or tap a monster to see a card with its stats and powers.
- A fading log at the bottom of the screen lists builds, sales, waves, leaks, purchases and new monsters.
- At the start of each level, green chevrons run along the road from the cave to the beacon.
- The ground is split into small tiles. Building, upgrading and explosions send a ripple across them, and towers and monsters ride along.
- The first level builds itself piece by piece, like the others.
- Sound fades with distance from the middle of the view.

## Balance

- Archer and bombard ranges are swapped.
- Bosses move at three quarters of their old speed.
- Selling returns 25%, down from 60%.

## Controls

Only the controls that changed are listed here.

| Input | Action |
| --- | --- |
| `Space` or `P` | Pause |
| `N` | Call the next wave early (was `Space`) |
| `1` `2` `3` | Game speed (these used to pick a tower) |
| `T` | Show the path again |
| Click or tap a monster | Show its card |

Add `#debug` to the address for a small debug menu. It can win the level, add gold and unlock all towers.

## Running and building

Open `index.html`. To rebuild it after changing `src/`:

```bash
python3 tools/build.py
```

To remake the clips (`media/intro.webp`, the towers in `media/towers/`, and `media/merchant.webp`):

```bash
node tools/tower-clips.js              # all clips
node tools/tower-clips.js archer,ice   # only some
node tools/tower-clips.js merchant     # only the merchant
```

This needs Node 22 or newer, Chrome, and Python with Pillow. Set `CHROME` or `PYTHON` if they aren't found.

## License

[MIT](LICENSE), as in the original. The build includes [three.js](https://threejs.org) r170, also MIT ([notice](vendor/LICENSE-three.txt)).
