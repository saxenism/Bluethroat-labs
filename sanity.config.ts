import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { codeInput } from '@sanity/code-input'
import { orderableDocumentListDeskItem } from '@sanity/orderable-document-list'
import { schemaTypes } from '@/lib/sanity/schemas'
import { createBulkActionsTable } from 'sanity-plugin-bulk-actions-table'
import { media } from 'sanity-plugin-media'

const bulkActionCollections = [
  { type: 'blog', title: 'Blog' },
  { type: 'blogAuthor', title: 'Blog Authors' },
  { type: 'blogCategory', title: 'Blog Categories' },
  { type: 'doc', title: 'Documentation' },
  { type: 'organization', title: 'Organizations' },
  { type: 'writeup', title: 'Writeups' },
  { type: 'writeupSeries', title: 'Writeup Series' },
  { type: 'testimonial', title: 'Testimonials' },
]

export default defineConfig({
  name: 'default',
  title: 'Bluethroat Labs',

  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'your-project-id',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',

  basePath: '/studio',

  plugins: [
    structureTool({
      structure: (S, context) =>
        S.list()
          .title('Content')
          .items([
            ...S.documentTypeListItems().filter(
              (item) =>
                item.getId() !== 'announcements' &&
                item.getId() !== 'writeup' &&
                item.getId() !== 'writeupSeries' &&
                item.getId() !== 'testimonial'
            ),
            S.listItem()
              .id('announcements')
              .title('Announcements')
              .child(
                S.document()
                  .schemaType('announcements')
                  .documentId('announcements')
              ),
            orderableDocumentListDeskItem({
              type: 'writeup',
              title: 'Writeups',
              S,
              context,
            }),
            orderableDocumentListDeskItem({
              type: 'writeupSeries',
              title: 'Writeup Series',
              S,
              context,
            }),
            orderableDocumentListDeskItem({
              type: 'testimonial',
              title: 'Testimonials',
              S,
              context,
            }),
            S.divider(),
            S.listItem()
              .id('bulk-actions')
              .title('Bulk Actions')
              .child(
                S.list()
                  .id('bulk-actions')
                  .title('Bulk Actions')
                  .items(
                    bulkActionCollections.map(({ type, title }) =>
                      createBulkActionsTable({
                        type,
                        title,
                        S,
                        context,
                        // The plugin expects raw drafts without Content Release versions.
                        apiVersion: '2024-03-12',
                      })
                    )
                  )
              ),
          ]),
    }),
    visionTool(),
    codeInput(),
    media(),
  ],

  schema: { types: schemaTypes },
  document: {
    newDocumentOptions: (options) =>
      options.filter((option) => option.templateId !== 'announcements'),
    actions: (actions, context) =>
      context.schemaType === 'announcements'
        ? actions.filter((action) => action.action !== 'duplicate')
        : actions,
  },
})
