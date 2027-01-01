# Website details

GitHub Pages builds the site with Jekyll. Each commit on `main` publishes
the site.

## See the site on your computer

1. Install Ruby 3.3 and Bundler.
2. Install the packages: `bundle install`
3. Start the site: `bundle exec jekyll serve`
4. Open <http://localhost:4000>.

If Ruby reports an incorrect character, set `LANG=C.UTF-8`.

## Change the contents

| To change | Edit |
| --- | --- |
| The state of a roadmap step | `_data/roadmap.yml` |
| The state of a host type | `_data/hosts.yml` |
| The text of the home page | `index.html` |
| The top of the home page | `_includes/hero.html` |
| The header and the footer | `_layouts/default.html` |
| The colors and the layout | `assets/css/site.css` |

The page and the demonstration use the same data files. When a step is
complete in the
[PCOMM roadmap](https://github.com/OpenPCOMM/PCOMM/blob/main/docs/roadmap.md),
change its state here. Also examine the sections "What you can do today"
and "Know the limits first".

The name of a step must have a maximum of 22 characters. A longer name
does not fit on the screen of the demonstration.

## The web version

The directory `terminal` is the
[web page in PCOMM](https://github.com/OpenPCOMM/PCOMM/blob/main/docs/web.md).
Do not change its files here. `terminal.yml` gets the page of the
[latest build](https://github.com/OpenPCOMM/PCOMM/releases/tag/latest-build)
one time each day. If the page changed, it makes a commit on `main` and
publishes the site. To get a new page immediately, start the workflow
`Update the web version` in GitHub Actions.

To go back to a release, stop that workflow in GitHub Actions. Then put the
release into the site:

    tools/update-terminal.sh VERSION

## The demonstration

The demonstration is JavaScript without packages. It does not connect to
a host, and it keeps no data.

| File in `assets/js` | Contents |
| --- | --- |
| `screen.js` | The cells, the input fields, the cursor and the keyboard rules |
| `datastream.js` | Buffer addresses, EBCDIC and the Read Modified data |
| `panels.js` | The panels. Each one inherits from `Panel` |
| `session.js` | The path through the panels and the delay of the host |
| `view.js` | The picture of the screen in the page |
| `keyboard.js` | Keys, and the text from phone keyboards |
| `main.js` | The start of the demonstration |

To add a panel, make a class that inherits from `Panel`. Then add it to
the menu in `createPanels`.

The screen has 80 columns, or 40 columns on a phone. Make sure that each
panel fits on both.

The view draws the full screen after each key. This uses approximately
1 ms for 24 x 80 in Chromium, so the view does not look for changed cells.

Esc is Reset, because a browser keeps some uses of the Ctrl key. In the
Windows program, the left Ctrl key is Reset. After the last field, the
Tab key goes to the next part of the page. Thus, the keyboard can always
leave the demonstration.

## Tests

| Command | Tests |
| --- | --- |
| `node --test tests/*.mjs` | The demonstration. Use Node.js 22 or later |
| `bundle exec jekyll build && bundle exec htmlproofer _site --disable-external --ignore-urls 'http://127.0.0.1:8023' --swap-urls '^https\://openpcomm.github.io:'` | The HTML, the pictures and the links in the site |

A pull request starts only the tests for the files that it changes. A
commit on `main` starts all tests.

## Pictures

The logo files are copies from the
[brand repository](https://github.com/OpenPCOMM/brand). Do not change
them here.

To make `assets/img/social.png`, open `tools/social.html` in a browser
window of 1200 x 630 pixels. Then save a picture of the page.

## Fonts

| Font | Use | License |
| --- | --- | --- |
| Libre Bodoni | Headings. The logo uses it too | `assets/fonts/libre-bodoni-LICENSE.txt` |
| Archivo | Text | `assets/fonts/archivo-LICENSE.txt` |
| 3270 | The demonstration | `assets/fonts/3270-LICENSE.txt` |

The site contains the fonts. A visitor's browser does not connect to a
font service. The file `3270.woff2` has only the Latin and line-drawing
characters of the font.
