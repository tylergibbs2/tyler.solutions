# Jekyll, matching how GitHub Pages builds the site.
dev:
    bundle exec jekyll serve

# Plain static server, no Ruby required. ES modules and fetch() need http://,
# so opening index.html over file:// will fail with a CORS error.
serve port="8777":
    python3 -m http.server {{port}} --directory .
