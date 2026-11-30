'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import useEmblaCarousel from 'embla-carousel-react'
import { MailIcon, TelegramIcon, XIcon } from '@/assets/icons'
import { IconLogo } from '@/assets/logos'
import type { TeamMember } from '@/lib/sanity/team'
import { LandingStripImage } from '../ui/landing-strip-image'

export function TeamSection({ members }: { members: TeamMember[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    loop: true,
    slidesToScroll: 1,
  })
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)

  useEffect(() => {
    if (!emblaApi) return

    const updateNavigation = () => {
      setCanScrollPrev(emblaApi.canScrollPrev())
      setCanScrollNext(emblaApi.canScrollNext())
    }

    updateNavigation()
    emblaApi.on('select', updateNavigation)
    emblaApi.on('reInit', updateNavigation)

    return () => {
      emblaApi.off('select', updateNavigation)
      emblaApi.off('reInit', updateNavigation)
    }
  }, [emblaApi])

  return (
    <section
      id="our-team"
      className="border-border relative isolate border-b py-17"
    >
      <div className="border-border flex min-h-16 border-y bg-[#F2F2F2] px-0 dark:bg-[#191919]">
        <div className="border-border flex min-w-0 items-center border-r px-4 md:px-12">
          <h2 className="text-xl font-semibold wrap-break-word uppercase md:text-2xl">
            Our Team
          </h2>
        </div>

        <div className="none relative flex-1 overflow-hidden">
          <LandingStripImage />
        </div>
      </div>

      <div className="border-border border-b px-4 pt-6 pb-12 md:px-12">
        <p className="text-base font-medium text-[#454545] md:text-lg dark:text-[#A9A9A9]">
          A small team of domain experts obsessed with understanding how systems
          actually break. We are researchers and builders who believe
          domain-specific security is how Web3 wins — and we are here to prove
          it.
        </p>
      </div>

      {members.length > 0 && (
        <>
          <div
            className="border-border overflow-hidden border-b"
            ref={emblaRef}
          >
            <div className="flex">
              {members.map((member) => (
                <TeamCard key={member.id} member={member} />
              ))}
            </div>
          </div>

          {members.length > 1 && (
            <div className="border-border flex items-center justify-end border-b">
              <button
                type="button"
                aria-label="Previous team member"
                onClick={() => emblaApi?.scrollPrev()}
                disabled={!canScrollPrev}
                className="border-border border-l p-2 enabled:hover:bg-[#E6E6E6] disabled:opacity-40 dark:enabled:hover:bg-[#292929]"
              >
                <ChevronLeft className="h-14 w-14 opacity-70" />
              </button>
              <button
                type="button"
                aria-label="Next team member"
                onClick={() => emblaApi?.scrollNext()}
                disabled={!canScrollNext}
                className="border-border border-l p-2 enabled:hover:bg-[#E6E6E6] disabled:opacity-40 dark:enabled:hover:bg-[#292929]"
              >
                <ChevronRight className="h-14 w-14 opacity-70" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

const TeamCard = ({ member }: { member: TeamMember }) => {
  return (
    <div className="group border-border min-w-0 flex-[0_0_100%] border-r bg-transparent p-4 pb-6 select-none hover:bg-[#f2f2f2] md:flex-[0_0_33.333%] md:pb-8 dark:hover:bg-[#191919]">
      <div className="relative aspect-square overflow-hidden">
        {member.image ? (
          <Image
            src={member.image}
            alt={member.name}
            width={384}
            height={384}
            sizes="(min-width: 768px) 33vw, 100vw"
            className="aspect-square w-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="bg-muted grid size-full place-items-center"
          >
            <IconLogo className="dark:fill-muted-foreground size-1/3" />
          </div>
        )}

        <div className="divide-border absolute right-0 bottom-0 flex divide-x">
          {member.email && (
            <a
              href={`mailto:${member.email}`}
              aria-label={`Email ${member.name}`}
              className="bg-background grid size-14 place-items-center hover:bg-[#E6E6E6] md:size-18 dark:hover:bg-[#292929]"
            >
              <MailIcon className="text-[#292929] max-md:size-5.5 dark:text-[#A9A9A9]" />
            </a>
          )}
          {member.xUrl && (
            <a
              href={member.xUrl}
              aria-label={`${member.name} on X`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-background grid size-14 place-items-center hover:bg-[#E6E6E6] md:size-18 dark:hover:bg-[#292929]"
            >
              <XIcon className="text-[#292929] max-md:size-4.5 dark:text-[#A9A9A9]" />
            </a>
          )}
          {member.telegramUrl && (
            <a
              href={member.telegramUrl}
              aria-label={`${member.name} on Telegram`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-background grid size-14 place-items-center hover:bg-[#E6E6E6] md:size-18 dark:hover:bg-[#292929]"
            >
              <TelegramIcon className="text-[#292929] max-md:size-5 dark:text-[#A9A9A9]" />
            </a>
          )}
        </div>
      </div>

      <div className="p-4 pb-0">
        <h3 className="text-2xl font-semibold tracking-tight">{member.name}</h3>
        <p className="mt-4 flex items-center gap-2 text-base text-[#666666] dark:text-[#8F8F8F]">
          {member.role}
          {member.exRole && (
            <>
              <span className="text-xl leading-none">•</span>
              {member.exRole}
            </>
          )}
        </p>
      </div>
    </div>
  )
}
