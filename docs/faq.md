# UISwap FAQ

## Can I inspect a local project?

Yes. Include the protocol and port, for example `http://127.0.0.1:3000`. Bare domains default to HTTPS. Use the printed 127.0.0.1 address for UISwap itself.

## Where do my captures go?

The app keeps live results and previews in memory in your tab. Refreshing the page clears them. Your theme preference persists locally. The CLI writes its output to stdout. UISwap records the final site origin in token exports and omits URL paths, query strings and fragments. A preview can show page content.

## Why does the archived example look different?

The eight reference files are historical DesignMD outputs. Their DESIGN.md tab shows the original document. UISwap parses their palette, type tables and layout scales for comparison and other export formats. Fresh captures use UISwap's local measurements. The two methods and the current site can differ.

## Why is a color or font missing?

Colors come from computed text, background and border styles converted to sRGB. Transparent colors with zero alpha are skipped. The first declared family in each computed font stack may differ from the font used for an individual glyph. UISwap limits results to frequent values and collects positive pixel lengths for spacing and corners.

## What if capture fails?

Check that Google Chrome is installed in its standard location and the address serves HTML without signing in. UISwap launches a fresh browser profile for each capture. Network errors, access restrictions, slow loads or empty pages can prevent extraction. The app handles one capture at a time.

## Can I host the capture endpoint publicly?

Keep it local. The server launches Chrome with your machine's network access. It is designed for a single trusted operator and has no multi-user authentication, job isolation or public egress controls.
