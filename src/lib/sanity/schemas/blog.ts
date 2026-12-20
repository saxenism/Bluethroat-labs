import type { ArrayRule, StringRule } from '@sanity/types'
import { BlogMarkdownEditorInput } from '@/lib/sanity/components/markdown-editor-input'

const blog = {
  name: 'blog',
  title: 'Blog',
  type: 'document',
  fields: [
    {
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (Rule: StringRule) => Rule.required(),
    },
    {
      name: 'catalogTitle',
      title: 'Catalog Title',
      type: 'string',
      description:
        'Optional. Replaces the post title in the Reveries catalog. The original title is used everywhere else.',
    },
    {
      name: 'seriesLabel',
      title: 'Series Label',
      type: 'string',
      description:
        'Optional. Small line shown above the post title, e.g. "Part 2 of the dstack series".',
    },
    {
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: (Rule: StringRule) => Rule.required(),
    },
    {
      name: 'bannerImage',
      title: 'Banner Image',
      type: 'image',
      options: { hotspot: true },
      description:
        'Large image displayed at the top of the blog post page. Also used in catalogues when cover image is not set. (There is no recommended aspect ratio, as this will be flexible based on the device screen size)',
    },
    {
      name: 'coverImage',
      title: 'Cover Image',
      type: 'image',
      options: { hotspot: true },
      description:
        'Optional. Shown in blog catalogues and list views. If omitted, the banner image is used there. (Recommended aspect ratio: 16:9 or 1200x720)',
    },
    {
      name: 'categories',
      title: 'Categories',
      type: 'array',
      of: [
        {
          type: 'reference',
          to: [{ type: 'blogCategory' }],
          options: {
            filter: ({
              document,
            }: {
              document: { categories?: { _ref: string }[] }
            }) => {
              const selected = (document.categories ?? []).map((c) => c._ref)
              return selected.length > 0
                ? { filter: '!(_id in $selected)', params: { selected } }
                : {}
            },
          },
        },
      ],
      options: { sortable: true },
      validation: (Rule: ArrayRule<unknown[]>) => Rule.unique(),
    },
    {
      name: 'author',
      title: 'Author',
      type: 'reference',
      to: [{ type: 'blogAuthor' }],
    },
    {
      name: 'publishedAt',
      title: 'Published at',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (Rule: StringRule) => Rule.required(),
    },
    {
      name: 'content',
      title: 'Content',
      type: 'string',
      components: { input: BlogMarkdownEditorInput },
      validation: (Rule: StringRule) => Rule.required(),
    },
    {
      name: 'seo',
      title: 'SEO',
      type: 'object',
      options: { collapsible: true, collapsed: true },
      fields: [
        {
          name: 'title',
          title: 'SEO Title',
          type: 'string',
          description:
            'Overrides the post title in search results. Leave blank to use the post title.',
        },
        {
          name: 'description',
          title: 'SEO Description',
          type: 'text',
          rows: 3,
          description:
            'Short description shown in search results (150–160 chars recommended).',
        },
        {
          name: 'keywords',
          title: 'SEO Keywords',
          type: 'array',
          of: [{ type: 'string' }],
          options: { layout: 'tags' },
        },
        {
          name: 'bannerImage',
          title: 'SEO Banner Image',
          type: 'image',
          options: { hotspot: true },
          description: 'Used for Open Graph / social sharing.',
        },
      ],
    },
  ],
}

export default blog
