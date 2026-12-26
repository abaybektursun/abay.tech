// src/app/bucket-list/page.tsx
'use client';

import Link from 'next/link';
import Container from '@/components/container';
import DiffuseImage from '@/components/DiffuseImage';
import { useState, type ReactNode } from 'react';
import { ArrowLeft, Check, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import lockedInImg from '../../../public/images/locked_in.jpg';

type ListItem = {
  text: string | ReactNode;
  completed: boolean;
  hasSubItems?: boolean;
  subItems?: ListItem[];
};

const linkClass =
  'text-[#575652] underline decoration-black/15 underline-offset-[3px] hover:text-neutral-950 hover:decoration-neutral-950 transition-colors';

const BUCKET_LIST: ListItem[] = [
  { text: 'Learn conversational Chinese', completed: false },
  {
    text: (
      <a
        href="https://www.instagram.com/p/DQKTritkZgB/"
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        Become an Ironman
      </a>
    ),
    completed: true,
    hasSubItems: true,
    subItems: [
      {
        text: (
          <a
            href="/images/IMG_FDB6FAC46E0A-1.jpeg"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Complete a half marathon
          </a>
        ),
        completed: true,
      },
      {
        text: (
          <a
            href="/images/ABCB5B44-D82E-46BC-8CAC-8584A829E4CB.jpg"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Complete a marathon
          </a>
        ),
        completed: true,
      },
      {
        text: (
          <a
            href="/images/first_tri.JPG"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Complete a triathlon
          </a>
        ),
        completed: true,
      },
    ],
  },
  { text: 'Author a research paper', completed: false },
  { text: 'Build a profitable tech product business', completed: false },
  { text: 'Hug Richard Dawkins', completed: false },
  {
    text: 'Thank Michael Dante DiMartino and Bryan Konietzko from the bottom of my heart for creating Avatar: The Last Airbender',
    completed: false,
  },
  { text: 'Go sulfur mining Indonesia and help the workers any way I can', completed: false },
  { text: 'True Amazon jungle survival for a week without technology or food', completed: false },
  { text: 'Meet my childhood friend Vika again', completed: false },
  { text: 'Win a martial arts tournament', completed: false },
  {
    text: (
      <a
        href="/images/AIDA_Abay.png"
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        National Freediving record
      </a>
    ),
    completed: true,
  },
  { text: 'Fight in an MMA match', completed: false },
  { text: 'Join 1000-pound club', completed: false },
  { text: "Work for world's leading AI research lab", completed: false },
  {
    text: (
      <a
        href="/images/pytorch_contribution.png"
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        Contribute to a major open source ML codebase
      </a>
    ),
    completed: true,
  },
  { text: 'Provide my parents a peaceful and comfortable end of life.', completed: false },
  {
    text: 'Buy land and build a self-sustaining farm',
    completed: false,
    hasSubItems: true,
    subItems: [{ text: 'Grow rice in a fish pond', completed: false }],
  },
  { text: 'Own a Belgian Malinois', completed: false },
  { text: 'Build a large aquarium and terrarium', completed: false },
  {
    text: "Wildin' Activities",
    completed: false,
    hasSubItems: true,
    subItems: [
      { text: 'Camp in Amazon rainforest', completed: true },
      { text: 'Freedive with whales', completed: false },
      { text: 'See Rammstein Live', completed: false },
      { text: 'Kiteboard', completed: false },
      { text: 'Skydive', completed: true },
      { text: 'Bungee jump', completed: true },
      { text: 'Shoot from a machine gun aboard a flying helicopter', completed: false },
      { text: 'Paraglide', completed: true },
      { text: 'Shoot from a rocket launcher', completed: false },
      { text: 'Wheelie a motorcycle', completed: true },
      { text: 'Act in porn', completed: true },
    ],
  },
  {
    text: 'Festivals',
    completed: false,
    hasSubItems: true,
    subItems: [
      { text: 'Electric Forest', completed: true },
      { text: 'EDC Vegas', completed: true },
      { text: 'Tomorrowland', completed: false },
      { text: 'Burning Man', completed: false },
      { text: 'Ultra Miami', completed: true },
    ],
  },
  {
    text: 'Travel & Places to visit',
    completed: false,
    hasSubItems: true,
    subItems: [
      { text: 'Visit Zhangjiajie Glass Bridge', completed: false },
      { text: 'Visit Angel Falls', completed: false },
      { text: 'Watch the Northern Lights', completed: false },
      { text: "Dive at Western Australia's coral coast", completed: false },
    ],
  },
];

function countItems(items: ListItem[]): { total: number; done: number } {
  let total = 0;
  let done = 0;
  for (const item of items) {
    if (item.subItems?.length) {
      const sub = countItems(item.subItems);
      total += sub.total;
      done += sub.done;
    } else {
      total += 1;
      if (item.completed) done += 1;
    }
  }
  return { total, done };
}

export default function BucketListPage() {
  const [openIndices, setOpenIndices] = useState<number[]>([1]);
  const { total, done } = countItems(BUCKET_LIST);
  const progressPct = Math.round((done / total) * 100);

  const toggleItem = (index: number) => {
    setOpenIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  return (
    <Container>
      <div className="max-w-[660px] pt-2 md:pt-6 animate-fade-up">
        <div className="mb-6">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-[13px] text-[#666560] hover:text-neutral-950 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Projects</span>
          </Link>
        </div>

        <header className="pb-10 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-display font-medium text-[34px] sm:text-[42px] tracking-[-0.03em] leading-[1.06] text-neutral-950">
            Bucket List
          </h1>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#666560] tabular-nums">
            {done} / {total} completed · {progressPct}%
          </span>
        </header>

        <ul className="space-y-3">
          {BUCKET_LIST.map((item, index) => {
            const subTotal = item.subItems?.length ?? 0;
            const subDone = item.subItems?.filter((s) => s.completed).length ?? 0;
            const isOpen = openIndices.includes(index);

            return (
              <li key={index}>
                <div className="flex items-start gap-3.5 py-1">
                  <div
                    className={`mt-[4px] w-4 h-4 rounded-[4px] flex items-center justify-center flex-shrink-0 transition-colors duration-200 ${
                      item.completed
                        ? 'bg-[#EAEAE5] text-neutral-950'
                        : 'border border-[#CBCAC4] bg-white'
                    }`}
                  >
                    {item.completed && <Check className="w-2.5 h-2.5 stroke-[2.25]" />}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                    <span
                      className={`text-[15.5px] leading-[1.6] ${
                        item.completed ? 'text-[#7A7974]' : 'text-[#2E2E2B]'
                      }`}
                    >
                      {item.text}
                    </span>

                    {item.hasSubItems && (
                      <button
                        type="button"
                        onClick={() => toggleItem(index)}
                        aria-expanded={isOpen}
                        aria-label={isOpen ? 'Collapse sub-items' : 'Expand sub-items'}
                        className="inline-flex items-center gap-1 rounded-full bg-[#F7F7F5] hover:bg-[#ECECE7] px-2.5 py-1 font-mono text-[10.5px] leading-none text-[#666560] tabular-nums transition-colors"
                      >
                        <span>
                          {subDone}/{subTotal}
                        </span>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: 0.22 }}
                          className="inline-flex"
                        >
                          <ChevronDown className="w-3 h-3" />
                        </motion.span>
                      </button>
                    )}
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {item.hasSubItems && isOpen && (
                    <motion.ul
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="mt-2 ml-[30px] mb-2 space-y-2 overflow-hidden"
                    >
                      {item.subItems?.map((subItem, subIndex) => (
                        <li
                          key={`${index}-${subIndex}`}
                          className="flex items-start gap-3"
                        >
                          <div
                            className={`mt-[4px] w-3.5 h-3.5 rounded-[3.5px] flex items-center justify-center flex-shrink-0 ${
                              subItem.completed
                                ? 'bg-[#EAEAE5] text-neutral-900'
                                : 'border border-[#D6D5D0] bg-white'
                            }`}
                          >
                            {subItem.completed && (
                              <Check className="w-2 h-2 stroke-[2.5]" />
                            )}
                          </div>
                          <span
                            className={`text-[14px] leading-[1.58] ${
                              subItem.completed ? 'text-[#7A7974]' : 'text-[#3B3A37]'
                            }`}
                          >
                            {subItem.text}
                          </span>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>

        <div className="w-full max-w-[360px] pt-14">
          <div className="relative overflow-hidden rounded-xl bg-[#F7F7F5] ring-1 ring-black/[0.06]">
            <DiffuseImage
              src={lockedInImg}
              alt="Abay locked in"
              sizes="(max-width: 640px) 100vw, 360px"
              imgClassName="w-full h-auto"
            />
          </div>
        </div>
      </div>
    </Container>
  );
}
