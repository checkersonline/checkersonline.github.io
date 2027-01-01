# Checkers Online
Static checkers website. No build step is needed to host it.

## Set your address (do this first)
The address is set to `https://checkersonline.github.io/`. Edit `MAIL` at the top of `build.py`, then run `python3 build.py`.
Without Python, find and replace `hello@YOURDOMAIN.com` in contact.html.

## Publish on GitHub Pages
1. Create a repository named `checkersonline.github.io` under the `checkersonline` account and upload every file in this folder to its root.
2. Settings > Pages > Deploy from a branch > main > / (root).

## Files
`build.py` generates the HTML pages, sitemap.xml and robots.txt. `game.js` is the game, `style.css` the design.
`peerjs.min.js` is a local copy of PeerJS 1.5.4 (MIT, see peerjs-LICENSE.txt). Online games still connect through the public PeerJS service.

