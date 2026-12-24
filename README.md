# Kindle chess speed test

A one-page test that shows how fast chess bots run in a Kindle's web browser. Nothing is sent anywhere: results stay on the screen.

The test page runs:

- `engines/lozza8.js`: [Lozza 8.0](https://github.com/op12no2/lozza) by Colin Jenkins, with a smaller memory table (`TTSIZE`). Free to use, see `licences/lozza.txt`.
- `engines/stockfish10-fast.js`: described under Offline check.
- `engines/maia1100.bin`: the Maia 1100 network from [maia-chess](https://github.com/CSSLab/maia-chess), under the GNU GPL v3. Converted from `maia-1100.pb.gz`: normalisation folded into the weights, the win/draw/loss part left out, stored as 16-bit numbers. `engines/maia.js` runs it.

Used by earlier versions of the test:

- `engines/stockfish10.js`: [Stockfish.js 10](https://github.com/niklasf/stockfish.js).
- `engines/tomitank7.js`: [tomitankChess 7.0](https://github.com/tomitank/tomitankChess), changed to run in older browsers.

Stockfish.js and tomitankChess are under the GNU GPL v3 (see `licences/`). The test pages and `engines/maia.js` are released under the same licence.

## Refresh test

`refresh.html` moves pieces on a board in four ways, to see how a Kindle's screen handles small changes and ghosting.

## Shade test

`overshoot.html` changes six squares to the background's shade in six ways after a history of other shades, and asks which blends in best. The answers show how far to overshoot a shade on an e-ink screen, depending on what was there before. `qr.js` draws the results as a QR code.

In the results, `0B>F +2` means: black, then shade B, then to white, and the best square stayed 2 of the 16 shades lighter. `s` went there briefly first, `n` was a nudge there and back afterwards, `=` all looked the same, `x` none was close. `!` and `~` mean that the shades before stood for a short or a long time, and `q`, `d` and `r` are shapes: queen, dot and ring. After part 1, `o` beside a round's number means that it still had part 1's kind of options (`ways` rather than `newWays`). The QR code holds the part, the first round with the new options (counted from 0), and the picks.

## Offline check

`offline.html` saves itself with a service worker (`sw.js`), then starts Stockfish with no internet.

- `engines/stockfish10-fast.js`: Stockfish.js 10, changed to load its start-up tables instead of calculating them.
- `engines/stockfish10-tables.bin`: those tables. They are the memory of the unmodified `engines/stockfish10.js` just after start-up, with the empty parts left out. Layout (32-bit little-endian): block count, then an offset and length for each block, then the blocks.
