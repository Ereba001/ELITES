import type { Question, QuestionType } from './types'

interface BankEntry {
  category: string
  text: string
  type?: QuestionType
}

interface Source {
  name: string
  questions: BankEntry[]
}

/**
 * Four independent question sources. Every source spans all categories, so a
 * generated set always covers the full wheel while mixing tones (party ice-
 * breakers, heartfelt prompts, game-show energy, late-night conversations).
 * Generation shuffles within each category, so no two users get the same set.
 */
const SOURCES: Source[] = [
  {
    name: 'Party classics',
    questions: [
      { category: 'General', text: 'What is the most interesting thing you have learned this year?' },
      { category: 'General', text: 'If you could master any skill instantly, what would it be?' },
      { category: 'Personal', text: 'What is something you are secretly proud of?', type: 'personal' },
      { category: 'Personal', text: 'When do you feel most like yourself?', type: 'personal' },
      { category: 'Friendship', text: 'What makes someone a good friend?' },
      { category: 'Friendship', text: 'What is your favourite memory with a friend?' },
      { category: 'Relationships', text: 'What is the best date you have ever been on?' },
      { category: 'Relationships', text: 'What is a green flag you look for in someone?' },
      { category: 'Childhood', text: 'What was your favourite cartoon growing up?' },
      { category: 'Childhood', text: 'What is your funniest childhood memory?' },
      {
        category: 'Funny Moments',
        text: 'What is the most embarrassing thing that has happened to you in public?',
        type: 'personal',
      },
      { category: 'Funny Moments', text: 'What is the funniest misunderstanding you have ever had?' },
      { category: 'Memories', text: 'What is a moment from this year you want to remember forever?' },
      { category: 'Memories', text: 'What is the best trip you have ever taken?' },
      {
        category: 'Dreams and Goals',
        text: 'What is a dream you would chase if money did not matter?',
        type: 'personal',
      },
      {
        category: 'Dreams and Goals',
        text: 'Where do you see yourself in five years?',
        type: 'personal',
      },
      {
        category: 'Would You Rather',
        text: 'Would you rather always be ten minutes early or exactly on time?',
      },
      {
        category: 'Would You Rather',
        text: 'Would you rather have a rewind button or a pause button for your life?',
      },
      { category: 'Random Questions', text: 'What is the most useless talent you have?' },
      { category: 'Random Questions', text: 'If animals could talk, which one would be the rudest?' },
    ],
  },
  {
    name: 'Heart to heart',
    questions: [
      { category: 'General', text: 'What is the best advice you have ever received?' },
      { category: 'General', text: 'What is a small thing that always makes your day better?' },
      {
        category: 'Personal',
        text: 'What is a fear you have never admitted out loud?',
        type: 'personal',
      },
      { category: 'Personal', text: 'What is a bad habit you want to break?', type: 'personal' },
      {
        category: 'Friendship',
        text: 'What is one thing you have never told your closest friends?',
        type: 'personal',
      },
      { category: 'Friendship', text: 'What quality do you value most in a friendship?' },
      {
        category: 'Relationships',
        text: 'What is the sweetest thing someone has done for you?',
        type: 'personal',
      },
      {
        category: 'Relationships',
        text: 'What is your love language, and how did you figure it out?',
        type: 'personal',
      },
      { category: 'Childhood', text: 'What did you want to be when you grew up?', type: 'personal' },
      {
        category: 'Childhood',
        text: 'What nickname did you have as a kid, and why?',
        type: 'personal',
      },
      { category: 'Funny Moments', text: 'What is the weirdest thing you have seen someone do?' },
      {
        category: 'Funny Moments',
        text: 'What is your most awkward first impression of someone?',
      },
      {
        category: 'Memories',
        text: 'What is a small moment that meant a lot to you?',
        type: 'personal',
      },
      { category: 'Memories', text: 'What is a song that instantly takes you back in time?' },
      {
        category: 'Dreams and Goals',
        text: 'Who is someone whose career you admire, and why?',
      },
      { category: 'Dreams and Goals', text: 'What is a project you want to start this year?' },
      {
        category: 'Would You Rather',
        text: 'Would you rather only communicate through songs or only through dance?',
      },
      {
        category: 'Would You Rather',
        text: 'Would you rather always know the truth or always be believed?',
      },
      {
        category: 'Random Questions',
        text: 'What is the strangest food combination you genuinely enjoy?',
      },
      {
        category: 'Random Questions',
        text: 'What would you put in a time capsule for people in 100 years?',
      },
    ],
  },
  {
    name: 'Game show mix',
    questions: [
      { category: 'General', text: 'What is your go-to song when you need a mood lift?' },
      { category: 'General', text: 'If you could live in any city for a year, where would you go?' },
      {
        category: 'Personal',
        text: 'What is something people usually get wrong about you?',
        type: 'personal',
      },
      {
        category: 'Personal',
        text: 'What is one thing you wish you had started sooner?',
        type: 'personal',
      },
      { category: 'Friendship', text: 'Who was your first real friend, and how did you meet?' },
      { category: 'Friendship', text: 'If our friend group had a motto, what would it be?' },
      { category: 'Relationships', text: 'What is the worst date story you have heard?' },
      { category: 'Relationships', text: 'Who in this group gave you the best relationship advice?' },
      { category: 'Childhood', text: 'What was the first concert or show you attended?' },
      { category: 'Childhood', text: 'What game did you play until it got dark outside?' },
      { category: 'Funny Moments', text: 'What is a joke you tell too often?' },
      { category: 'Funny Moments', text: 'What is the funniest autocorrect fail you have received?' },
      { category: 'Memories', text: 'What is the best surprise you have ever received?' },
      {
        category: 'Memories',
        text: 'What is a photo on your phone you love explaining to people?',
      },
      { category: 'Dreams and Goals', text: 'What would your dream house look like?' },
      {
        category: 'Dreams and Goals',
        text: 'If you could have dinner with anyone alive, who would it be?',
      },
      { category: 'Would You Rather', text: 'Would you rather travel to the past or to the future?' },
      {
        category: 'Would You Rather',
        text: 'Would you rather give up coffee or chocolate for a year?',
      },
      {
        category: 'Random Questions',
        text: 'What is a conspiracy theory about everyday life you believe?',
      },
      {
        category: 'Random Questions',
        text: 'What superpower would be completely useless in a fight?',
      },
    ],
  },
  {
    name: 'Late night talks',
    questions: [
      { category: 'General', text: 'What is a hill you will always die on?' },
      {
        category: 'General',
        text: 'What is something you changed your mind about recently?',
      },
      {
        category: 'Personal',
        text: 'What is the kindest thing a stranger has done for you?',
        type: 'personal',
      },
      {
        category: 'Personal',
        text: 'What is a compliment you still remember from years ago?',
        type: 'personal',
      },
      { category: 'Friendship', text: 'What is a tradition you have with your best friend?' },
      { category: 'Friendship', text: 'What is the funniest thing that has happened with your friends?' },
      {
        category: 'Relationships',
        text: 'What does a perfect lazy Sunday with your partner look like?',
      },
      {
        category: 'Relationships',
        text: 'What is something you will never compromise on in a relationship?',
      },
      { category: 'Childhood', text: 'What is a childhood food you still love?' },
      { category: 'Childhood', text: 'What was your worst school report card moment?' },
      { category: 'Funny Moments', text: 'If your life was a comedy, what would the title be?' },
      { category: 'Funny Moments', text: 'What is the silliest argument you have ever won?' },
      { category: 'Memories', text: 'What is your favourite family tradition?' },
      {
        category: 'Memories',
        text: 'What is a milestone you celebrated that still makes you smile?',
      },
      {
        category: 'Dreams and Goals',
        text: 'What is a bucket list item you are determined to check off?',
      },
      {
        category: 'Dreams and Goals',
        text: 'What does your ideal day off look like, exactly?',
      },
      {
        category: 'Would You Rather',
        text: 'Would you rather never use social media again or never watch films again?',
      },
      {
        category: 'Would You Rather',
        text: 'Would you rather host every party or never have to plan one again?',
      },
      { category: 'Random Questions', text: 'If you were a ghost, who would you haunt and why?' },
      {
        category: 'Random Questions',
        text: 'What is the weirdest dream you remember having?',
        type: 'personal',
      },
    ],
  },
]

export const QUESTION_SOURCES = SOURCES.map((source) => source.name)

export const DEFAULT_CATEGORIES = [
  'General',
  'Personal',
  'Friendship',
  'Relationships',
  'Childhood',
  'Funny Moments',
  'Memories',
  'Dreams and Goals',
  'Would You Rather',
  'Random Questions',
]

function shuffled<T>(items: T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Builds a fresh randomized question set: `perCategory` questions per wheel
 * category, drawn from the combined source bank. Every call returns a
 * different mix, so two users who both press generate get different sets.
 */
export function buildDefaultQuestions(perCategory = 4): Question[] {
  const byCategory = new Map<string, BankEntry[]>()
  for (const source of SOURCES) {
    for (const entry of source.questions) {
      const list = byCategory.get(entry.category)
      if (list) list.push(entry)
      else byCategory.set(entry.category, [entry])
    }
  }

  const questions: Question[] = []
  for (const category of DEFAULT_CATEGORIES) {
    const pool = shuffled(byCategory.get(category) ?? [])
    for (const entry of pool.slice(0, perCategory)) {
      questions.push({
        id: crypto.randomUUID(),
        text: entry.text,
        category,
        type: entry.type ?? 'general',
        used: false,
      })
    }
  }
  return questions
}
