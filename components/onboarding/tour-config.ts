// The welcome slides and the guided tour. Each step's target is a data-tour="<name>" in the app.

export const SAMPLE_SKILLS = ['Python', 'SQL', 'Excel', 'Power BI']
export const SAMPLE_SKILLS_EVENT = 'signalmap:sample-skills'

interface TourStep {
  target: string | string[]
  title: string
  text: string
  action?: 'click'
  tryText?: string
  timeout?: number
  optional?: boolean
  before?: () => void
}

interface TourChapter {
  id: string
  title: string
  summary: string
  route: string
  steps: TourStep[]
}

interface TourSlide {
  title: string
  body: string[]
  grid?: Array<{ name: string; text: string; tag?: string }>
  picture: string
}

export interface TourConfig {
  app: string
  brandSub: string
  user: string
  storageKey: string
  version: number
  launcher: {
    label: string
    position: Record<string, string>
    info: { title: string; lines: string[]; links: Array<{ text: string; href: string }> }
  }
  slides: TourSlide[]
  chapters: TourChapter[]
  navigate: (route: string) => void
  onRoute: (route: string) => boolean
}

const BARS = `
  <rect x="24" y="24" width="112" height="12" rx="3" fill="#3730a3"/>
  <rect x="24" y="44" width="84" height="12" rx="3" fill="#16a34a"/>
  <rect x="24" y="64" width="66" height="12" rx="3" fill="#3730a3"/>
  <rect x="24" y="84" width="46" height="12" rx="3" fill="#dc2626"/>`

const PANELS = `
  <rect x="20" y="18" width="56" height="38" rx="6" fill="#e0e7ff"/><path d="M28 46l12-10 10 6 16-16" stroke="#3730a3" stroke-width="4" fill="none" stroke-linecap="round"/>
  <rect x="84" y="18" width="56" height="38" rx="6" fill="#ccfbf1"/><circle cx="112" cy="37" r="12" fill="none" stroke="#0d9488" stroke-width="5" stroke-dasharray="52 76"/>
  <rect x="20" y="64" width="56" height="38" rx="6" fill="#dcfce7"/><path d="M30 92h10v-8h10v-8h10v-6" stroke="#16a34a" stroke-width="4" fill="none" stroke-linecap="round"/>
  <rect x="84" y="64" width="56" height="38" rx="6" fill="#e0e7ff"/><path d="M94 76h36M94 84h26M94 92h16" stroke="#3730a3" stroke-width="4" stroke-linecap="round"/>`

const POSTINGS = `
  <rect x="50" y="14" width="76" height="84" rx="6" fill="#c7d2fe"/><rect x="42" y="20" width="76" height="84" rx="6" fill="#e0e7ff"/>
  <rect x="34" y="26" width="76" height="84" rx="6" fill="#ffffff" stroke="#3730a3" stroke-width="3"/>
  <path d="M46 44h40M46 58h52M46 70h44M46 82h52" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
  <circle cx="110" cy="98" r="14" fill="#0d9488"/><path d="M103 98l5 5 9-10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`

export function buildTour(dataDate: string, routing: Pick<TourConfig, 'navigate' | 'onRoute'>): TourConfig {
  return {
    app: 'SignalMap',
    brandSub: 'Malaysia talent intelligence',
    user: 'visitor',
    storageKey: 'signalmap',
    version: 1,
    launcher: {
      label: 'Tour',
      position: { right: '16px', bottom: '16px' },
      info: {
        title: 'Explore SignalMap',
        lines: [`Figures come from real Malaysian job postings, collected up to ${dataDate}.`],
        links: [{ text: 'Source on GitHub', href: 'https://github.com/Azimlearning/SignalMap' }],
      },
    },
    slides: [
      {
        title: 'See what Malaysia is hiring for',
        body: ['SignalMap reads real Malaysian job postings and shows which skills employers ask for, what they pay and which are growing.'],
        picture: BARS,
      },
      {
        title: 'What you can do here',
        body: [],
        grid: [
          { name: 'Skills in demand', text: 'The top 20, by industry, city or level.' },
          { name: 'Trends and pay', text: 'What is growing, and typical salaries.' },
          { name: 'Your fit', text: 'A score, close roles and what to learn next.', tag: 'AI' },
          { name: 'Career paths', text: 'Each step from junior to lead.' },
        ],
        picture: PANELS,
      },
      {
        title: 'What the numbers are',
        body: [
          `Every figure is counted from postings collected up to ${dataDate}. AI writes the summary and learning tips in Your fit, never the score or the salaries.`,
          'You need no account. The skills you type are sent to a free AI model to write your summary, so leave out personal details.',
        ],
        picture: POSTINGS,
      },
    ],
    chapters: [
      {
        id: 'start', title: 'Start here', summary: 'What is inside', route: '/',
        steps: [
          { target: 'home-stats', title: 'The data', text: 'This is how many postings, skills and industries your answers are drawn from.' },
          { target: 'nav', title: 'Two pages', text: 'Dashboard shows demand and your fit. Career paths shows how a role grows.' },
        ],
      },
      {
        id: 'demand', title: 'Skills in demand', summary: 'Filter and read the chart', route: '/dashboard',
        steps: [
          { target: 'filters', title: 'Filters', text: 'Narrow the chart and salaries to one industry, city or level. The link updates too, so you can share the view.' },
          { target: 'demand', title: 'Skills demand', text: 'Longer bars mean more postings ask for the skill. The number is how many.' },
          { target: 'demand-legend', title: 'Bar colours', text: 'Green skills are gaining ground, red ones are losing it, and indigo ones are steady.' },
        ],
      },
      {
        id: 'trends', title: 'Trends and pay', summary: 'What is growing and what it pays', route: '/dashboard',
        steps: [
          { target: 'trending', title: 'Biggest gains', text: 'Skills taking up a larger share of postings than before. Check the posting count too: small numbers move faster.' },
          { target: 'salary', title: 'Salary by skill', text: 'Average monthly pay in postings that show a salary. Internships are included, so expect more for a full-time role.' },
          { target: 'heatmap', title: 'Skills by industry', text: 'Read down a column to see what one industry wants most. Darker means more postings.' },
          { target: 'trend-lines', title: 'Demand trend', text: 'How steady each top skill has been. A flat line means demand is steady.' },
        ],
      },
      {
        id: 'fit', title: 'Your fit', summary: 'Score, roles and next skills', route: '/dashboard',
        steps: [
          {
            target: 'fit-input', title: 'Your skills', text: 'Type what you can do. We filled in a sample, so change it to your own at any time.',
            before: () => { window.dispatchEvent(new Event(SAMPLE_SKILLS_EVENT)) },
          },
          { target: 'fit-run', title: 'Compare', text: 'This finds the 40 postings most like your skills.', action: 'click', tryText: 'Try it: press Analyse my fit.' },
          { target: 'fit-score', title: 'Your score', text: 'How much of what those postings ask for you already have. The AI summary follows a few seconds later.', timeout: 30_000 },
          { target: 'fit-roles', title: 'Closest roles', text: 'Real job titles near your skills, with pay. Select one to search it on Graduan.' },
          { target: 'fit-gaps', title: 'What to learn next', text: 'Start at number 1. It is the strongest next step for your profile.', optional: true },
        ],
      },
      {
        id: 'career', title: 'Career paths', summary: 'From junior to lead', route: '/career-path',
        steps: [
          { target: 'career-technology', title: 'Pick an industry', text: 'See one ladder at a time.', action: 'click', tryText: 'Try it: press Technology.' },
          { target: 'career-card', title: 'The ladder', text: 'Each step shows typical pay, titles and skills. A small sample label means few postings, so treat it as a hint.' },
          { target: 'career-search', title: 'See open jobs', text: 'Search the most common role on Graduan by Talentbank. It opens in a new tab.' },
        ],
      },
    ],
    ...routing,
  }
}
