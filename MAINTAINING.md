# Maintaining the Bluethroat Labs website

This guide covers the content workflow for the Sanity modules used on the
website. Shared procedures live in [Reference](#reference) and are linked from
each module instead of being repeated. Each Sanity module gets its own section
below as it is documented.

## Contents

- [Content map](#content-map)
- [Blogs / Reveries](#blogs-and-reveries)
  - [Create or edit a Blog post](#create-or-edit-a-blog-post)
  - [Add an iframe](#add-an-iframe)
  - [Add LaTeX math](#add-latex-math)
  - [Add Mermaid diagrams](#add-mermaid-diagrams)
- [Writeups / the bookshelf](#writeups-and-the-bookshelf)
  - [How Writeups relate to Blogs](#how-writeups-relate-to-blogs)
  - [How the shelf handles series](#how-the-shelf-handles-series)
  - [Shelf category filter](#shelf-category-filter)
  - [Cover image ratio](#cover-image-ratio)
  - [Add a Writeup Series](#add-a-writeup-series)
  - [Add Writeup entries](#add-writeup-entries)
  - [Keep Blogs and Writeups in sync](#keep-blogs-and-writeups-in-sync)
  - [Release checklist](#release-checklist)
- [Reference](#reference)
  - [Preview a draft Blog post](#preview-a-draft-blog-post)
  - [Publishing changes](#publishing-changes)
- [Local development](#local-development)

## Content map

| Website view                                                       | Sanity documents               | Ordering                                                          |
| ------------------------------------------------------------------ | ------------------------------ | ----------------------------------------------------------------- |
| `/reveries`, the homepage Reveries section, and `/reveries/<slug>` | `Blog`                         | `Published at`, newest first; the homepage shows the latest three |
| Homepage **Our Work > Writeups** shelf                             | `Writeup Series` and `Writeup` | Manual order in Studio for both lists                             |

## Blogs / Reveries

- **Sanity document:** `Blog`
- **Website surfaces:** `/reveries`, the homepage Reveries section, and
  `/reveries/<slug>`

Blog documents create Reveries articles and cards. The **Content** field accepts
Markdown/MDX and supports iframes, LaTeX math, and Mermaid diagrams. Before
publishing any Blog change, check it with
[Preview a draft Blog post](#preview-a-draft-blog-post), then follow
[Publishing changes](#publishing-changes).

### Create or edit a Blog post

Under **Blog**, open an existing document or create a new one:

- **Title**: the article title.
- **Slug**: click **Generate** and choose the final slug before creating a
  matching Writeup. See
  [Keep Blogs and Writeups in sync](#keep-blogs-and-writeups-in-sync).
- **Catalog Title**: optional shorter title for the `/reveries` card.
- **Series Label**: set consistently when the article is part of a series, for
  example `Part 1 of the dstack series`.
- **Banner Image / Cover Image**, **Author**, **Published at**, **Content**, and
  **SEO**: complete as needed.
- **Categories**: add **Vulnerability Writeup** when the article should appear
  behind the shelf's **View All Writeups** link. See
  [Shelf category filter](#shelf-category-filter).

### Add an iframe

Paste the `<iframe>` tag directly into **Content**, without code fences and with
a blank line before and after it:

```mdx
<iframe
  src="https://www.youtube.com/embed/VIDEO_ID"
  title="Product demo"
  width="640"
  height="360"
/>
```

- `src`: required; must be an `https://` URL. Invalid or non-HTTPS URLs are not
  rendered.
- `title`: optional accessible label; defaults to `Embedded content`.
- `width` and `height`: optional whole-number pixel sizes. `width` also accepts
  a percentage. Omit `width` to fill the article column; omit `height` for a
  16:9 fallback. Explicit widths shrink to fit smaller screens.
- Only these four attributes are kept; all others are ignored.

To embed an HTML file uploaded to Sanity:

1. Upload the HTML file to Sanity and copy the file link Sanity provides.
2. Paste that link as the iframe `src`:

```mdx
<iframe
  src="<sanity-file-link>"
  title="Interactive demo"
  width="640"
  height="480"
/>
```

Sanity HTML links are handled automatically, so their styles, scripts, and
relative files work without extra setup. Any other `https://` link renders as a
standard iframe.

### Add LaTeX math

Wrap inline math in single dollar signs, or put display math between double
dollar signs:

```mdx
Inline: $E = mc^2$.

$$
\int_0^1 x^2 \, dx = \frac{1}{3}
$$
```

Use `\$` for a literal dollar sign. A LaTeX syntax error appears as red error
text showing the failing source.

### Add Mermaid diagrams

Use a fenced code block with the `mermaid` language:

````mdx
```mermaid
flowchart LR
  A[Sanity Studio] --> B[Blog post]
  B --> C[Published page]
```
````

Mermaid renders the block as an SVG diagram that follows the site's light and
dark themes. Invalid syntax shows an error and the diagram source.

If you add custom Mermaid styles, such as `classDef` or `style` directives, make
sure they remain readable in both light and dark themes. Explicit colors
override Mermaid's automatic theme, so avoid hard-coded light-only or dark-only
colors and check the diagram in both themes.

## Writeups / the bookshelf

- **Sanity documents:** `Writeup Series`, `Writeup`
- **Website surface:** the homepage **Our Work > Writeups** shelf

The shelf uses separate documents from Blogs and is not automatically
synchronized with them.

### How Writeups relate to Blogs

A published Blog creates the article and its Reveries card. A published Writeup
creates the corresponding book on the shelf. When an article should appear in
both places, maintain both documents as a pair.

### How the shelf handles series

- With more than one published Writeup Series, the dialog first shows all series
  as books. Opening a series shows its Writeups, and the back button returns to
  the series shelf.
- With exactly one published Writeup Series, the dialog opens that series'
  Writeups directly.
- Each series book displays the number of published Writeups assigned to it.
- Series use the manual order under **Writeup Series**. Writeups use the manual
  order under **Writeups** and retain that relative order inside their series.
- Desktop displays up to six series or Writeups per shelf page. The previous and
  next shelf controls reveal additional items. Mobile uses a single-book
  carousel.
- A published series with no published Writeups is still shown with a count of
  zero. A Writeup with no series is not shown on any series shelf.

### Shelf category filter

The shelf's **View All Writeups** link opens the Reveries catalog with the
**Vulnerability Writeup** category filter applied.

### Cover image ratio

Use portrait cover images close to the rendered book ratio of `367:444` for both
**Writeup Series** and **Writeup** covers to minimize cropping.

### Add a Writeup Series

Under **Writeup Series**, create a document with:

- **Title**: the shared series name.
- **Logo**: optional square icon for the series record.
- **Cover Image**: required; use the [cover image ratio](#cover-image-ratio).
- **Description**: optional Markdown description.

After [publishing](#publishing-changes), return to the **Writeup Series** list
and drag the series to the desired position. Every published series is available
from the chooser, so it does not need to be moved to the first position to
become visible.

### Add Writeup entries

Under **Writeups**, create one document for every Blog that belongs on the
shelf:

- **Title**: normally the same as the Blog title.
- **Logo**: optional; a square image works best on the book spine.
- **Cover Image**: required; use the [cover image ratio](#cover-image-ratio).
- **Description**: the short Markdown summary shown on the opened book.
- **Series**: select the Writeup Series. This is required for the item to be
  included in that series even though the schema labels the field optional.
- **Link to Full Writeup**: use the Blog's internal path exactly, for example
  `/reveries/my-article-slug`.

After [publishing](#publishing-changes), arrange the Writeups list in the
desired shelf order by dragging its items in Studio.

### Keep Blogs and Writeups in sync

For every article that should appear in both views, keep this mapping
consistent:

| Blog field                     | Matching Writeup field or action                                             |
| ------------------------------ | ---------------------------------------------------------------------------- |
| `Title`                        | Use the same `Title` unless the shelf intentionally uses shorter copy        |
| `Slug`                         | Set `Link to Full Writeup` to `/reveries/<slug>`                             |
| `Series Label`                 | Use wording consistent with the selected Writeup Series and part number      |
| `Cover Image` / `Banner Image` | Use matching branding; separate landscape and portrait assets are acceptable |
| Published state                | Publish both documents; a draft in one collection does not hide the other    |

When changing a Blog slug, update the matching Writeup URL in the same release.
When unpublishing or deleting a Blog, also unpublish or delete its Writeup entry
so the shelf cannot retain a stale or broken link.

### Release checklist

Use this checklist whenever adding, renaming, moving, or removing a series
entry:

1. Confirm the Blog is published and its `/reveries/<slug>` URL works.
2. Confirm there is exactly one matching published Writeup.
3. Confirm the Writeup's `Link to Full Writeup` matches the Blog slug, including
   the leading `/`.
4. Confirm the Writeup is assigned to the intended Writeup Series.
5. Confirm the Blog follows the [Shelf category filter](#shelf-category-filter)
   when it should appear behind **View All Writeups**.
6. Confirm ordering follows
   [How the shelf handles series](#how-the-shelf-handles-series) and the Blog's
   `Published at` value gives it the desired Reveries order.
7. Compare the count shown on the series book with the number of published
   Writeups expected in that series.
8. Check `/reveries`, the homepage Reveries preview when relevant, and the
   homepage **Our Work > Writeups** dialog on both desktop and mobile.
9. Confirm slug, unpublishing, and deletion changes follow
   [Keep Blogs and Writeups in sync](#keep-blogs-and-writeups-in-sync).

## Reference

Shared procedures used by multiple modules. Link to these sections from module
instructions instead of repeating the steps.

### Preview a draft Blog post

Use either option to check a draft **Blog** before publishing:

- **Sanity Studio preview**: open the **Preview** tab in the Content editor.
  Iframes, LaTeX math, and Mermaid diagrams all render here.
- **Draft preview page**: use this when Studio preview does not render something
  as expected or when you want to check the full article layout. Copy the Blog
  document ID from the Studio URL and open:

  ```text
  https://bluethroatlabs.com/reveries/draft/<blog-id>?secret=<draft-route-secret>
  ```

  Ask a maintainer for the draft route secret. A missing or incorrect secret
  returns a 404 page. For local testing with `yarn dev`, use
  `http://localhost:3000/reveries/draft/<blog-id>?secret=<draft-route-secret>`
  and set `DRAFT_ROUTE_SECRET` and `SANITY_API_TOKEN` in `.env.local` (see
  [Local development](#local-development)).

### Publishing changes

Sanity saves your edits as drafts automatically. Changes only go live after you
click **Publish** in Studio. After publishing, check the relevant public page
using the verification steps in that module.

## Local development

Content maintainers can work entirely in the hosted Sanity Studio. These steps
are only needed to run the website locally.

1. Install Node.js 20.9 or newer and Yarn Classic.
2. Clone the repository, create `.env.local` from `.env.example`, and add the
   Sanity project values:

   ```dotenv
   NEXT_PUBLIC_SANITY_PROJECT_ID=<project-id>
   NEXT_PUBLIC_SANITY_DATASET=<dataset-name>
   ```

   `SANITY_API_TOKEN` and `DRAFT_ROUTE_SECRET` are only needed to test the
   protected draft-preview route. Obtain them from a project administrator and
   do not commit `.env.local`.

3. Install dependencies and start the development server:

   ```sh
   yarn
   yarn dev
   ```

4. Open the site at [http://localhost:3000](http://localhost:3000) and Sanity
   Studio at [http://localhost:3000/studio](http://localhost:3000/studio).

If Studio cannot connect from localhost, add `http://localhost:3000` to the
Sanity project's **API > CORS Origins** and allow credentials.

Before opening a pull request, run:

```sh
yarn lint
yarn build
```

The production build reads published content from the configured Sanity dataset,
so it needs valid Sanity environment variables and network access.
