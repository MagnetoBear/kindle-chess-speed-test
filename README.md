# Kindle chess speed test

A one-page test that shows how fast two chess bots run in a Kindle's web browser. Nothing is sent anywhere: results stay on the screen.

- `engines/stockfish10.js`: [Stockfish.js 10](https://github.com/niklasf/stockfish.js).
- `engines/tomitank7.js`: [tomitankChess 7.0](https://github.com/tomitank/tomitankChess), changed to run in older browsers.

Both bots are under the GNU GPL v3 (see `licences/`). The test page is released under the same licence.

## Offline check

`offline.html` saves itself with a service worker (`sw.js`), then starts Stockfish with no internet.

- `engines/stockfish10-fast.js`: Stockfish.js 10, changed to load its start-up tables instead of calculating them.
- `engines/stockfish10-tables.bin`: those tables. They are the memory of the unmodified `engines/stockfish10.js` just after start-up, with the empty parts left out. Layout (32-bit little-endian): block count, then an offset and length for each block, then the blocks.
