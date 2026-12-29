# Gåvomodellen

An interactive web calculator that rates a gift. The rating comes from a mathematical model where the gift is a vector in a 3D cube (time, money, thought), weighed against the occasion and the relationship. It compares up to 4 gifts side by side, shows them in a cube you can rotate, and gives you a link that reproduces the calculation. [BRIEF.md](BRIEF.md) describes the model and the scope.

It is a static site in plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Run

You need Python 3 for the local server. From the project folder:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk doesn't work, because browsers block JavaScript modules on `file://`.

## The link

The address bar follows every change you make, and the link button at the top copies the full address:

```
?o=5&r=5&k=4&g=5-5-5&g=3-8-6-Book
```

`o` is the occasion, `r` the relationship and `k` the tolerance. There is one `g` per gift, up to 4, with its time, cost and thought in that order, followed by its name if you gave it one (up to 40 characters). `k` is any number above 0 and the other values are whole numbers from 0 to 10; a missing or invalid value is replaced by its default. Nothing is stored in the browser or on a server. Which gifts you have collapsed isn't part of the link.

## Test

You need Node.js:

```sh
node --test
```

## Publish

GitHub Pages publishes the site directly from `main`. To set it up once, open the repository's **Settings → Pages**, choose **Deploy from a branch**, and select `main` and `/ (root)`. After that, every push to `main` updates the site.

Keep paths to local files relative (`css/style.css`, not `/css/style.css`), because the site is served from a subdirectory. The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.
