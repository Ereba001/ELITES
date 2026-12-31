import type { Question, QuestionType } from './types'

interface Seed {
  text: string
  type?: QuestionType
}

const POOL: Record<string, Seed[]> = {
  General: [
    { text: 'What is the most interesting thing you have learned this year?' },
    { text: 'If you could master any skill instantly, what would it be?' },
    { text: 'What is a small thing that always makes your day better?' },
    { text: 'What is the best advice you have ever received?' },
    { text: 'What is one goal you want to hit in the next twelve months?', type: 'personal' },
    { text: 'What is your go-to song when you need a mood lift?' },
    { text: 'What is something you could talk about for an hour straight?' },
    { text: 'If you could live in any city for a year, where would you go?' },
  ],
  Personal: [
    { text: 'What is something you are secretly proud of?', type: 'personal' },
    { text: 'What is a fear you have never admitted out loud?', type: 'personal' },
    { text: 'What is the kindest thing a stranger has done for you?', type: 'personal' },
    { text: 'What is a bad habit you want to break?', type: 'personal' },
    { text: 'When do you feel most like yourself?', type: 'personal' },
    { text: 'What is something people usually get wrong about you?', type: 'personal' },
    { text: 'What is a compliment you still remember from years ago?', type: 'personal' },
    { text: 'What is one thing you wish you had started sooner?', type: 'personal' },
  ],
  Friendship: [
    { text: 'What makes someone a good friend?' },
    { text: 'What is your favourite memory with a friend?' },
    { text: 'What is one thing you have never told your closest friends?', type: 'personal' },
    { text: 'Who was your first real friend, and how did you meet?' },
    { text: 'What is the funniest thing that has happened with your friends?' },
    { text: 'What quality do you value most in a friendship?' },
    { text: 'What is a tradition you have with your best friend?' },
    { text: 'If our friend group had a motto, what would it be?' },
  ],
  Relationships: [
    { text: 'What is the best date you have ever been on?' },
    { text: 'What is a green flag you look for in someone?' },
    { text: 'What is the sweetest thing someone has done for you?', type: 'personal' },
    { text: 'What is your love language, and how did you figure it out?', type: 'personal' },
    { text: 'What is the worst date story you have heard?' },
    { text: 'What does a perfect lazy Sunday with your partner look like?' },
    { text: 'What is something you will never compromise on in a relationship?' },
    { text: 'Who in this group gave you the best relationship advice?' },
  ],
  Childhood: [
    { text: 'What was your favourite cartoon growing up?' },
    { text: 'What is your funniest childhood memory?' },
    { text: 'What did you want to be when you grew up?', type: 'personal' },
    { text: 'What was the first concert or show you attended?' },
    { text: 'What game did you play until it got dark outside?' },
    { text: 'What is a childhood food you still love?' },
    { text: 'What was your worst school report card moment?' },
    { text: 'What nickname did you have as a kid, and why?', type: 'personal' },
  ],
  'Funny Moments': [
    { text: 'What is the most embarrassing thing that has happened to you in public?', type: 'personal' },
    { text: 'What is the funniest misunderstanding you have ever had?' },
    { text: 'What is a joke you tell too often?' },
    { text: 'What is the weirdest thing you have seen someone do?' },
    { text: 'What is your most awkward first impression of someone?' },
    { text: 'What is the funniest autocorrect fail you have received?' },
    { text: 'If your life was a comedy, what would the title be?' },
    { text: 'What is the silliest argument you have ever won?' },
  ],
  Memories: [
    { text: 'What is a moment from this year you want to remember forever?' },
    { text: 'What is the best trip you have ever taken?' },
    { text: 'What is a small moment that meant a lot to you?', type: 'personal' },
    { text: 'What is your favourite family tradition?' },
    { text: 'What is a song that instantly takes you back in time?' },
    { text: 'What is the best surprise you have ever received?' },
    { text: 'What is a photo on your phone you love explaining to people?' },
    { text: 'What is a milestone you celebrated that still makes you smile?' },
  ],
  'Dreams and Goals': [
    { text: 'What is a dream you would chase if money did not matter?', type: 'personal' },
    { text: 'Where do you see yourself in five years?', type: 'personal' },
    { text: 'What is a bucket list item you are determined to check off?' },
    { text: 'Who is someone whose career you admire, and why?' },
    { text: 'What would your dream house look like?' },
    { text: 'What is a project you want to start this year?' },
    { text: 'If you could have dinner with anyone alive, who would it be?' },
    { text: 'What does your ideal day off look like, exactly?' },
  ],
  'Would You Rather': [
    { text: 'Would you rather always be ten minutes early or exactly on time?' },
    { text: 'Would you rather have a rewind button or a pause button for your life?' },
    { text: 'Would you rather only communicate through songs or only through dance?' },
    { text: 'Would you rather never use social media again or never watch films again?' },
    { text: 'Would you rather always know the truth or always be believed?' },
    { text: 'Would you rather travel to the past or to the future?' },
    { text: 'Would you rather give up coffee or chocolate for a year?' },
    { text: 'Would you rather host every party or never have to plan one again?' },
  ],
  'Random Questions': [
    { text: 'What is the most useless talent you have?' },
    { text: 'If animals could talk, which one would be the rudest?' },
    { text: 'What is the strangest food combination you genuinely enjoy?' },
    { text: 'What would you put in a time capsule for people in 100 years?' },
    { text: 'What is a conspiracy theory about everyday life you believe?' },
    { text: 'If you were a ghost, who would you haunt and why?' },
    { text: 'What is the weirdest dream you remember having?', type: 'personal' },
    { text: 'What superpower would be completely useless in a fight?' },
  ],
}

export const DEFAULT_CATEGORIES = Object.keys(POOL)

export function buildDefaultQuestions(): Question[] {
  const questions: Question[] = []
  for (const [category, seeds] of Object.entries(POOL)) {
    for (const seed of seeds) {
      questions.push({
        id: crypto.randomUUID(),
        text: seed.text,
        category,
        type: seed.type ?? 'general',
        used: false,
      })
    }
  }
  return questions
}
