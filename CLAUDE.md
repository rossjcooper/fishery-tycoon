# Fishery Tycoon: notes for Claude

Read HANDOVER.md for how the game is built.

## Owner's standing rules
- Commit directly to `main` (no pull requests) unless told otherwise, and publish a playable build after each piece of work.
- **Building sound:** every building action plays the construction recording (`assets/construction.mp3`, embedded as `BUILD_MP3`). Call `Snd.build()` for it. This covers building swims today and anything that can be built in future (huts, platforms, aerators, fences and so on). Don't make a new synthesised building sound.
