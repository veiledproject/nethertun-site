# Nethertun's website

The website of Nethertun, a Rust library that gives a program a virtual
network interface with the same API on Linux, macOS, Windows, Android and
iOS. It is one page, built with [Zola](https://www.getzola.org/).

| Path | What it is |
|------|------------|
| `config.toml` | Zola's settings: the site's address, the highlighting of the code sample, the crate whose release the page shows, and the address of Nethertun's repository. |
| `templates/index.html` | The page, and at its top the build-time lookup of the release. |
| `templates/partials/` | Parts of the page: the install line with the state of the release, the picture of a device and its network interfaces, and the policy that keeps the browser from loading anything from another host. |
| `templates/404.html` | The page for an address that does not exist. |
| `content/samples/tunnel.md` | The code sample. |
| `themes/nethertun.json` | The colours the sample is highlighted in. |
| `static/css/page.css` | The styles. |
| `static/js/scene.js` | The valley's movement, the cable, the snow, and the traces beside the text. |
| `static/js/page.js` | The bar and the copy buttons. |
| `static/img/` | The rendered valley in three layers, `far`, `mid` and `near`, each also at half size; the fog; the outline of the ridges and the cable at rest; and the ice below ground. |
| `static/fonts/` | Space Grotesk and JetBrains Mono, cut down to Latin and the weights the page uses, each with its licence. |
| `static/` | Also holds the icons, the web manifest and the image a shared link shows. Zola copies everything here as it is. |
| `checks/check.py` | The checks the built page must pass. |
| `.github/workflows/pages.yml` | Builds, checks and deploys the site with GitHub Actions. |
| `.github/zola/Dockerfile` | The Zola release the site is built with: its official image, pinned by digest. |
| `.github/dependabot.yml` | Proposes updates of the pinned actions and the Zola image each week, a week after their release. |
| `LICENSE-MIT`, `MAINTAINERS.md` | The licence of the site, and who maintains it. |

## How the page is built

`zola build` writes the site to `public/`, which is never committed.

- **The design.** The page starts in a winter valley and goes down into
  black rock and ice. The wordmark stands on the line between the two.
  Ice blue marks the network interface, and ember marks the reader's
  software.
- **The release comes from crates.io.** At build time the page reads the
  latest stable version and the oldest Rust it supports. A crate that is
  missing or below 0.1.0 shows as unreleased, and below 1.0 the page says
  the API may change. A failed read fails the build, so the page never
  shows a state it could not check. Text for a coming release goes inside
  `{% if line >= 2 %}`, here for 0.2, and appears with that release.
- **The code sample is highlighted at build time**, from
  `content/samples/`.
- **Styles and scripts carry a hash of their content** in their address,
  so a browser never pairs a new page with an old copy of them.
- **Nothing moves while the page loads.** The fonts are preloaded, and no
  face is swapped once text is drawn. The layers of the valley show
  together, over a tiny picture of it in the stylesheet.
- **The scene is light to draw.** What is out of view stands still, and
  the whole scene holds still where the browser draws slowly.

The page keeps these rules:

- **It loads nothing from another host**, fonts included, so that no
  third party learns who reads it. The page's Content-Security-Policy
  makes the browser refuse such a load, and the checks look for one.
- **It works without JavaScript.** The chooser of a system is radio
  buttons and CSS.
- **It respects reduced motion.**
- **The code sample compiles** against the release the page describes.

## Building and checking

You need Zola, at the release named in
[`.github/zola/Dockerfile`](.github/zola/Dockerfile), and Python 3.9 or
later. The build reads crates.io, so it needs the network.

    zola build
    python3 checks/check.py

The release is named in one place, that Dockerfile. To build with
exactly the image the published site uses:

    docker build --tag zola .github/zola
    docker run --rm --user "$(id -u):$(id -g)" --volume "$PWD:/site" --workdir /site zola build

The checks read `public/` only. They fail on an element left open, an id
used twice, a link or a loaded file that does not exist, a page without a
language or a title, a template value left unfilled, a page without the
Content-Security-Policy, and anything that would be loaded from another
host.

To look at the page while you change it:

    zola serve --interface 127.0.0.1

and open `http://127.0.0.1:1111/`. Stop it with Ctrl+C when you are done.

## Publishing

`.github/workflows/pages.yml` builds the site with a pinned Zola release,
runs the checks, and deploys `public/` to GitHub Pages from Actions. It
rebuilds on every push to `main`, every day, and on demand. Nethertun's
release workflow starts it once a release is published, so the site shows
each release within minutes. GitHub turns off scheduled workflows in a
repository with no activity for 60 days; run the workflow by hand to turn
the daily rebuild back on.

To serve it at the address that `config.toml` names:

1. In the repository's Pages settings, choose GitHub Actions as the source.
2. Verify the domain for the GitHub organization, and point it at GitHub
   Pages as GitHub's documentation sets out, with `www` as a `CNAME` to
   `veiledproject.github.io`.
3. Set the custom domain in the Pages settings only once `www` resolves:
   the certificate covers the names that resolve to GitHub when the domain
   is set. Turn on HTTPS once GitHub has issued the certificate.

## Trademarks

The MIT licence covers this site's code, text and images, not the names
and marks it shows. Linux, macOS, Windows, Android, iOS, iPadOS,
tvOS, visionOS, Rust, Wintun and OpenVPN are trademarks of their owners. The GitHub mark is a
trademark of GitHub, Inc., drawn from its Octicons (MIT).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

MIT: see [LICENSE-MIT](LICENSE-MIT). The fonts are under the SIL Open
Font License, in `static/fonts/`.

Maintainers: see [MAINTAINERS.md](MAINTAINERS.md).
