# Kenish & Palak’s Boiler Room After Party

Download [After Party.html](release/After%20Party.html) and open the saved file in a browser. It includes the music, photos, fonts and 3D effects. Tap **Sound** to start the music.

For hosting, run `npm run build` after installing dependencies and serve the contents of `dist/` on a static host.

## Event

The pass uses 25 February 2027 at 10 PM. The year is inferred from the jacket artwork. The number beneath the opening barcode is a decorative serial repeated on both ticket layouts.

To revise the date or names, update the page metadata, text and accessibility labels in `index.html`, the printed pass in `src/print.js` and the download filename in `src/main.js`, then rebuild.

## Development

Tested with Node 24. Use `npm ci` followed by `npm run dev` for a local preview. Run `npm run build` for the static site and offline HTML. The site has no server-side dependencies or external asset requests.

## Media

The gallery frames the supplied outfit board using CSS. The Sound button starts and pauses the supplied Victory Lap MP3, which loops in full. The stage is drawn in Three.js with a static alternative for guests who prefer reduced motion or lack WebGL 2. The generated photos and prompts are listed in [ARTWORK.md](ARTWORK.md).
