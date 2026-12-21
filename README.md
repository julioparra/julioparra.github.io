# Julio Parra-Martinez

The site uses Jekyll and Liquid. The generated HTML lives in `_site/`.

## Preview

Use Ruby 3.3 and Bundler, matching the GitHub Pages build. From this directory run

```sh
bundle install
bundle exec jekyll serve --host 127.0.0.1 --port 4001
```

Open [the local site](http://127.0.0.1:4001/). Restart the server after changing `_config.yml`. To check a production build, run `JEKYLL_ENV=production bundle exec jekyll build`.

## Update the site

| Content | Where to edit |
| --- | --- |
| Introduction and featured lecture | `index.html`. The lecture name matches a record in `_data/talks.yml`. |
| Team | Edit `_data/team.yml`. Empty groups are hidden and both groups and members follow file order. |
| Research descriptions and reading lists | `_data/research.yml`. Each item has a stable link such as `/research/#tides`. File order controls the Research and Illustrations pages. The strip on other pages shows the first three to nine illustrated topics as space allows. Only topics with a `position` appear in the homepage carousel, in numeric order. |
| Illustrations | Put a 3:2 SVG in `assets/illustrations/` and set the topic’s `illustration` to its filename without the extension. Omit the illustration field for a text section. |
| Publication categories | Add the quoted arXiv identifier to `_data/paper_topics.yml`. New papers appear under Other until assigned a topic. |
| Talks and lectures | Add a dated event to `_data/talks.yml`. Use `type: lectures` with a `video`, `notes` or `slides` URL to include it on Lectures. |
| Biography, email and CV | `about.html`, `_config.yml` and `cv_short.pdf` |
| Page structure and styling | `_layouts/default.html`, `_includes/` and `assets/css/` |

The homepage shows the latest four papers and the next three talks. An event stays upcoming through its date in Paris. The Talks pages share a single schedule and link directly to the archive (`/talks/past/`), monthly view (`/talks/month/`) and recordings (`/talks/recordings/`).

The site uses the blue and plum palette on white. Retired color variants are kept in `_design/archive/`, outside the published site.

## Team

In `_data/team.yml`, replace `members: []` with a list of names. Repeat this structure to add a new role.

```yaml
- group: PhD students
  members:
    - First Last
    - Another Name
```

Add long-term visitors to the `Long-term visitors` group in the same file.

Current members and visitors have circular placeholders with their initials. To replace one, put a portrait in `images/team/` with the lowercase, hyphenated name as its filename, for example `sara-maggio.jpg` or `vincent-fuhai-he.webp`. Jekyll picks it up at build time. Use one image per person.

For groups marked `former: true`, each entry in `members` has a `name`, a `role` held in the group and a `position` describing the current appointment or degree program. These rows have no portraits.

## Automation

The existing INSPIRE workflow runs daily at 09:00 UTC. It regenerates `_data/papers.yml` and `_data/coauthors.yml` and triggers a build when they change. Keep editorial changes in the separate topic files so a refresh preserves them.

The Pages workflow deploys pushes to `master` and refreshes the schedule daily at 23:12 UTC once the workflow is on the default branch. The local development build omits analytics.
