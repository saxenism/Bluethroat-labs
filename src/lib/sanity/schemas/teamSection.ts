import { defineArrayMember, defineField, defineType } from 'sanity'

const teamSection = defineType({
  name: 'teamSection',
  title: 'Team Section',
  type: 'document',
  description: 'The team carousel on the homepage.',
  fields: [
    defineField({
      name: 'members',
      title: 'Team Members',
      type: 'array',
      description: 'Drag members to set their order on the homepage.',
      validation: (Rule) => Rule.required().min(1),
      of: [
        defineArrayMember({
          name: 'teamMember',
          title: 'Team Member',
          type: 'object',
          fields: [
            defineField({
              name: 'name',
              type: 'string',
              validation: (Rule) => Rule.required().regex(/\S/),
            }),
            defineField({
              name: 'role',
              type: 'string',
              validation: (Rule) => Rule.required().regex(/\S/),
            }),
            defineField({
              name: 'exRole',
              title: 'Previous Role or Affiliation',
              type: 'string',
            }),
            defineField({
              name: 'image',
              title: 'Portrait',
              type: 'image',
              description:
                'Displayed as a square on the homepage. Leave blank to use the Bluethroat Labs icon.',
              options: { hotspot: true },
            }),
            defineField({
              name: 'email',
              title: 'Public Email',
              type: 'string',
              description: 'Shown as a contact link on the member’s card.',
              validation: (Rule) => Rule.email(),
            }),
            defineField({
              name: 'xUrl',
              title: 'X Profile URL',
              type: 'url',
              validation: (Rule) => Rule.uri({ scheme: ['https'] }),
            }),
            defineField({
              name: 'telegramUrl',
              title: 'Telegram Profile URL',
              type: 'url',
              description:
                'Optional public profile link, such as https://t.me/username.',
              validation: (Rule) => Rule.uri({ scheme: ['https'] }),
            }),
          ],
          preview: {
            select: { title: 'name', subtitle: 'role', media: 'image' },
          },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Team Section' }) },
})

export default teamSection
