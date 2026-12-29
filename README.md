# Gåvomodellen

An interactive web calculator that rates a gift. The rating comes from a mathematical model where the gift is a vector in a 3D cube (time, money, thought), weighed against the occasion and the relationship. It compares up to 4 gifts side by side and shows them in a cube you can rotate; [BRIEF.md](BRIEF.md) describes the model and the planned features.

It is a static site in plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Run

You need Python 3 for the local server. From the project folder:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk doesn't work, because browsers block JavaScript modules on `file://`.

## Test

You need Node.js:

```sh
node --test
```

## Publish

GitHub Pages publishes the site directly from `main`. To set it up once, open the repository's **Settings → Pages**, choose **Deploy from a branch**, and select `main` and `/ (root)`. After that, every push to `main` updates the site.

Keep paths to local files relative (`css/style.css`, not `/css/style.css`), because the site is served from a subdirectory. The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.
