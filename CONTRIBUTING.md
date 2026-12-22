# Contributing

Issues and pull requests in this repository are open to its
collaborators only. A change is welcome when it keeps
the rules in [README.md](README.md): nothing loaded from another host, a
page that works without JavaScript and with reduced motion, and a code
sample that compiles. The site is built with Zola, at the release named
in [`.github/zola/Dockerfile`](.github/zola/Dockerfile).

## Making a change

1. Run `zola serve --interface 127.0.0.1` and look at the page in a wide
   and a narrow window, with your system set to reduce motion, and with
   JavaScript off. Try the chooser of a system with the keyboard. After a
   change to the scene, look at it in Safari and Firefox too.
2. If you changed the code sample, put it in a new binary crate that
   depends on Nethertun and run `cargo check`.
3. Say only what Nethertun's README says. The table of features is a
   selection from the README's table and must agree with it.
4. Run `zola build`, then `python3 checks/check.py` from the repository's
   root. It must report no problems.

Never write a version or a minimum Rust into the page: the build reads
them from crates.io.

## Commit messages

Begin the first line with the area the change touches, then say what the
change does, in the imperative and lowercase, with no full stop and
within about 72 characters: `scene: slow the snow`. A change to the whole
site names no area. After a blank line, explain why, where the first line
does not say it. A pull request's title takes the same form, since a
squash merge makes it the commit's first line.

| Area | What it covers |
|------|----------------|
| `page` | The markup and text in `templates/`, and `static/js/page.js`. |
| `samples` | The code sample and its colours. |
| `style` | `static/css/` and `static/fonts/`. |
| `scene` | `static/js/scene.js` and `static/img/`. |
| `icons` | The icons, the web manifest and the social preview. |
| `checks` | `checks/`. |
| `ci` | The workflow in `.github/workflows/`. |
| `deps` | The pinned actions and the Zola image; Dependabot uses this area. |
| `docs` | README.md, CONTRIBUTING.md and MAINTAINERS.md. |

## Writing

Write plain, direct English. Say what the software does, as its own
documentation says it, and claim nothing it does not do. Avoid marketing
words such as "powerful", "seamless" or "robust", and exclamation marks.
