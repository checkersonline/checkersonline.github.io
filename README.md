# Checkers Online
Static checkers website. No build step is needed to host it.

## Set your address (do this first)
Edit `D` and `MAIL` at the top of `build.py`, then run `python3 build.py`.
Without Python, find and replace `YOURDOMAIN.com` in all files.
For a GitHub Pages project site, D looks like `https://USERNAME.github.io/REPOSITORY/`.

## Publish on GitHub Pages
1. Create a repository and upload every file in this folder to its root.
2. Settings > Pages > Deploy from a branch > main > / (root).

## Files
`build.py` generates the HTML pages, sitemap.xml and robots.txt. `game.js` is the game, `style.css` the design.
`peerjs.min.js` is a local copy of PeerJS 1.5.4 (MIT, see peerjs-LICENSE.txt). Online games still connect through the public PeerJS service.

robots.txt only takes effect at the root of a domain; on a project site, submit sitemap.xml in Google Search Console.
