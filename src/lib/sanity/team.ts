import 'server-only'

import type { SanityImageObject } from '@sanity/image-url'
import { urlFor } from './image'

export interface TeamMember {
  id: string
  name: string
  role: string
  exRole?: string
  image?: string
  email?: string
  xUrl?: string
  telegramUrl?: string
}

export interface SanityTeamMember {
  _key: string
  name: string
  role: string
  exRole: string | null
  image: SanityImageObject | null
  email: string | null
  xUrl: string | null
  telegramUrl: string | null
}

export const TEAM_MEMBERS_QUERY = `coalesce(
  *[_type == "teamSection" && _id == "teamSection"][0].members[defined(name) && defined(role)] {
    _key,
    name,
    role,
    exRole,
    image,
    email,
    xUrl,
    telegramUrl
  },
  []
)`

export function mapSanityTeamMemberToItem(
  member: SanityTeamMember
): TeamMember {
  const xUrl = member.xUrl?.trim()
  const telegramUrl = member.telegramUrl?.trim()

  return {
    id: member._key,
    name: member.name.trim(),
    role: member.role.trim(),
    exRole: member.exRole?.trim() || undefined,
    image: member.image?.asset
      ? urlFor(member.image).width(1152).height(1152).url()
      : undefined,
    email: member.email?.trim() || undefined,
    xUrl: xUrl && /^https:\/\//i.test(xUrl) ? xUrl : undefined,
    telegramUrl:
      telegramUrl && /^https:\/\//i.test(telegramUrl) ? telegramUrl : undefined,
  }
}
