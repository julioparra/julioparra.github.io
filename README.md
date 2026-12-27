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
| Homepage introduction | `index.html` |
| GravitaS | `gravitas.html` and `_data/gravitas.yml`. Add supported visitors to `visitors` and funded team members to `researchers`. Only these names appear on the grant page. |
| Team | Edit `_data/team.yml`. Empty groups are hidden and both groups and members follow file order. |
| Research panels and descriptions | `_data/research.yml`. Each item has a stable link such as `/research/#tides`. File order controls the Research and Illustrations pages and the homepage carousel, which includes every illustrated topic. The strip on other pages shows the first three to nine illustrated topics as space allows. |
| Illustrations | Put a 3:2 SVG in `assets/illustrations/` and set the topic’s `illustration` to its filename without the extension. Omit the illustration field for a text section. |
| Publication categories | Map each quoted arXiv ID in `_data/paper_topics.yml` to an `area` and a list of research panel IDs in `panels`. The first ID is the primary topic. Leave the list empty for work outside the panels. Unclassified papers appear under Other. |
| Talks and lectures | Add a dated event to `_data/talks.yml`. Use `type: lectures` to list a future course on Lectures. Set `link` to the event page and add `notes`, `slides` and/or `video` URLs as they become available. Notes and recordings are listed separately, newest first. |
| Biography, email and CV | `about.html`, `_config.yml` and the [short CV in Overleaf](#short-cv) |
| Page structure and styling | `_layouts/default.html`, `_includes/` and `assets/css/` |

The two links under each Research panel filter the publication and recording archives. Papers use the panel IDs in `_data/paper_topics.yml`. A panel’s optional `filter` supplies its short menu label, such as TQFT. For recorded talks, add `panels: [scattering, radiation]` to the event in `_data/talks.yml` using the relevant IDs from `_data/research.yml`. Use `video_note` for a timestamp or `related_panels` for topics that the talk gives background on. Related recordings appear only when a topic has no direct matches.

The homepage shows four papers and four upcoming talks at a time. Each list scrolls independently through the 12 most recent papers or all scheduled talks. The arrow advances one entry and returns to the start at the end. An event stays upcoming through its date in Paris. The Talks pages share a single schedule and link directly to the archive (`/talks/past/`), monthly view (`/talks/month/`), recordings (`/talks/recordings/`) and map (`/talks/map/`).

The site uses the blue and plum palette on white. Retired color variants are kept in `_design/archive/`, outside the published site.

The GravitaS publication list follows `publications` in `_data/gravitas.yml`. Add a quoted `arxivnumber` after confirming the paper acknowledges the grant. For papers outside the personal archive, include `title` and an `authors` list in “Last, First” format. Project-only entries stay off the personal Publications page.

The draft GravitaS wordmark is stored in `_design/archive/gravitas.svg` and excluded from the build. The GravitaS menu link uses the [standard ERC mark](https://erc.europa.eu/support/logos) in `images/erc.png`. The project page and footer share the [official Horizon Europe logo](https://erc.europa.eu/support/logos) in `images/erc-eu.png` and the grant number from `_data/gravitas.yml`. See the [GravitaS grant record](https://cordis.europa.eu/project/id/101221094) and [ERC communication guidance](https://erc.europa.eu/manage-your-project/communicate-your-research).

## Talk map

The map uses the same dates as the Talks archive. For a new host city, add its `name`, `lat` and `lon` to `_data/talk_locations.yml`, using the talk's `location` as the key. Use a two-letter country code in `country` for shading. When the schedule uses a broader location or a different spelling, `map_location` can point to the city key without changing the other tabs.

Use `institution` for the host. Add spelling variants to `_data/talk_institutions.yml` to group repeat visits, or set `map_institution` on an individual talk to override its label. For `virtual: yes`, use the host city. Talks without a matching city stay in the archive and have no marker.

The map uses local data from [GeoNames](https://www.geonames.org/export/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and simplified [Natural Earth](https://www.naturalearthdata.com/) 1:50m country boundaries. The projection in `assets/js/talk-map.js` matches the longitude and latitude limits in `_includes/talk-world.svg`.

## Team

The Collaborators section at the bottom of Team uses `_data/coauthors.yml` in order of most recent collaboration. The INSPIRE import updates the names and profile links automatically.

In `_data/team.yml`, replace `members: []` with a list of names. Repeat this structure to add a new role.

```yaml
- group: PhD students
  members:
    - First Last
    - name: Another Name
      website: https://example.org/
```

Add long-term visitors to the `Long-term visitors` group in the same file.

The optional `website` field links a member’s name and picture. Use a full URL for external websites or a site path such as `/about/`.

Current members and visitors without a portrait show their initials. To add a portrait, put a web-sized image in `images/team/` with the lowercase, hyphenated name as its filename, for example `sara-maggio.jpg` or `vincent-fuhai-he.webp`. Jekyll picks it up at build time. Use one image per person.

For groups marked `former: true`, each entry in `members` has a `name`, a `role` held in the group and a `position` describing the current appointment or degree program. These rows have no portraits.

## Automation

The existing INSPIRE workflow runs daily at 09:00 UTC. It regenerates `_data/papers.yml` and `_data/coauthors.yml` and triggers a build when they change. Keep editorial changes in the separate topic files so a refresh preserves them.

The Pages workflow deploys pushes to `master` and refreshes the schedule daily at 23:12 UTC once the workflow is on the default branch. The local development build omits analytics.

## Short CV

Edit the short CV in Overleaf. The header and About page both link to `/cv_short.pdf`. The [Sync CV from Overleaf](https://github.com/julioparra/julioparra.github.io/actions/workflows/sync_cv.yml) workflow checks for edits every day at 09:37 UTC. Use **Run workflow** on `master` for an earlier check. Rerunning the workflow respects the monthly checkpoint.

Each daily check and each push to `_data/talks.yml` refreshes the counts under the selected talks. The workflow updates `cv-talks.tex` in Overleaf only when the counts change. Keep its input in `main.tex`, where you can edit the sentence and the selected list independently. Events count the day after their listed date in Paris. Each `conference` or `workshop` counts as one conference talk, and each `seminar` or `colloquium` counts toward the combined seminar and colloquium figure. Online talks count. Lecture series and events marked `cancelled: true` are excluded.

The first successful check of each calendar month updates `cv-metrics.tex` in Overleaf. Keep its input in `main.tex`. The publication and preprint counts use arXiv-backed INSPIRE records, matching the website. The average uses INSPIRE citations to refereed articles. The h-index and total citations use Google Scholar's all-time column. Total citations round down to a whole hundred followed by `+`. If either service is unavailable, the workflow reports the failure and keeps the previous figures while publishing other valid edits. It retries the refresh on the next run.

Two Actions repository secrets are required. Store the project ID in `OVERLEAF_CV_PROJECT_ID` and an [Overleaf Git token](https://www.overleaf.com/user/settings) in `OVERLEAF_GIT_TOKEN`. Replace the token before its one-year expiry. Keep both out of version control. The workflow compiles outside the Jekyll checkout, commits only the PDF to this repository if it changes, and dispatches the Pages workflow.

To test both updates without credentials, install PyYAML and run `python3 -m unittest discover -s scripts -p 'test_cv*.py'`.
