import type { City, Industry, Seniority } from '@/lib/types'

// Classification helpers shared by the app and every script in scripts/.

// Order matters: the first match wins, so specific fields come before broad ones.
const INDUSTRY_PATTERNS: Array<[RegExp, Industry]> = [
  [/\b(health\w*|hospital|medical|pharma\w*|clinic\w*|nurs(e|es|ing)|doctor|patient|dental|dentist|physiotherap\w*)\b/i, 'healthcare'],
  [/\b(teach\w*|school|education\w*|tutor\w*|academic|lectur\w*|curriculum|kindergarten)\b/i, 'education'],
  [/\b(software|cloud|cyber\w*|developer|programmer|programming|devops|front.?end|back.?end|full.?stack|machine learning|artificial intelligence|ai|data (engineer\w*|scien\w*|analy\w*|architect\w*|warehous\w*)|information technology|it (support|executive|manager|admin\w*|intern\w*|engineer\w*|specialist|officer|project\w*|infrastructure|security)|python|javascript|typescript|java|sql|php|react(\.js)?|node\.js|aws|azure|docker|kubernetes|linux|network (engineer\w*|admin\w*|security)|ui\/ux|web develop\w*|mobile app\w*|quality assurance testing|software testing)\b/i, 'technology'],
  [/\b(financ\w*|bank(s|er|ers|ing)?|accountant\w*|accounting|accounts|accountancy|audit\w*|invest(or|ment|ments|ing)|insurance|trading|economic\w*|fintech|treasury|tax|taxation|payroll|bookkeeping)\b/i, 'finance'],
  [/\b(civil|mechanical|mechatronics|electrical|electronic|chemical|oil|gas|structural|petrochemical|engineer\w*|technician\w*|quantity survey\w*|autocad|construction)\b/i, 'engineering'],
  [/\b(hotel\w*|guest\w*|chef\w*|commis|cook\w*|kitchen|culinary|baker\w*|barista\w*|coffee|restaurant\w*|waiter\w*|waitress\w*|steward\w*|bartender\w*|housekeep\w*|concierge|front (desk|office)|service crew|food (and|&) beverage|food preparation|banquet\w*|hospitality|resort\w*|spa|tour\w*|travel|events?|event (planning|management))\b|f&b/i, 'hospitality'],
  [/\b(graphic\w*|designer\w*|video\w*|multimedia|photograph\w*|animat\w*|illustrat\w*|photoshop|content (creat\w*|writ\w*|produc\w*)|copywrit\w*|editor\w*|creative\w*|journalis\w*|interior design\w*|adobe [a-z]+)\b/i, 'creative'],
  [/\b(retail\w*|shop|store|e-?commerce|fmcg|merchandis\w*|cashier\w*)\b/i, 'retail'],
  [/\b(manufactur\w*|factory|production (operator|planner|planning|supervisor|manager|engineer|executive)|assembly|quality (control|assurance|inspect\w*)|qa\/?qc|plant|machinist)\b/i, 'manufacturing'],
  [/\b(sales|marketing|market research|business development|brand\w*|advertis\w*|social media|public relations|telemarket\w*|seo|influencer\w*|live ?host\w*|media (buying|planning))\b/i, 'marketing'],
  [/\b(admin\w*|human resources?|hr|recruit\w*|talent acquisition|procurement|purchas\w*|logistics?|warehous\w*|supply chain|inventory|shipping|driver\w*|customer (service|support|experience|success)|call cent(er|re)|operations?|secretar\w*|clerk\w*|receptionist\w*|legal|lawyer\w*|paralegal|compliance|project (manager|management|executive|coordinator)|data entry|security (officer|guard)|loss prevention)\b/i, 'business'],
]

export function mapIndustry(text: string): Industry {
  for (const [pattern, industry] of INDUSTRY_PATTERNS) {
    if (pattern.test(text)) return industry
  }
  return 'other'
}

// The job title decides when it names a field. Otherwise the listed skills vote, and one
// stray skill is not enough: "Digital Marketing" roles that mention SQL once stay in "other".
export function classifyIndustry(title: string, skills: string[] = []): Industry {
  const fromTitle = mapIndustry(title)
  if (fromTitle !== 'other') return fromTitle

  const votes = new Map<Industry, number>()
  for (const skill of skills) {
    const industry = mapIndustry(skill)
    if (industry !== 'other') votes.set(industry, (votes.get(industry) ?? 0) + 1)
  }
  const [winner] = Array.from(votes).sort((a, b) => b[1] - a[1])
  if (!winner) return 'other'
  return winner[1] >= 2 && winner[1] / skills.length >= 0.4 ? winner[0] : 'other'
}

const CITY_PATTERNS: Array<[RegExp, City]> = [
  [/kuala.lumpur|\bkl\b|klcc|mont.kiara|bangsar|chow.kit|petaling.jaya|\bpj\b|wilayah/i, 'kuala-lumpur'],
  [/selangor|shah.alam|subang|puchong|klang|ampang|sepang|cyberjaya|putrajaya/i, 'selangor'],
  [/penang|pulau.pinang|george.?town|bayan.lepas|butterworth|kulim/i, 'penang'],
  [/johor|\bjb\b|iskandar|skudai|senai|tampoi/i, 'johor'],
  [/remote|work.from.home|\bwfh\b|hybrid|anywhere/i, 'remote'],
]

export function mapCity(location: string): City {
  for (const [pattern, city] of CITY_PATTERNS) {
    if (pattern.test(location)) return city
  }
  return 'other'
}

export function isInternship(title: string): boolean {
  return /\bintern(s|ship|ships)?\b/i.test(title)
}

export function inferSeniority(title: string): Seniority {
  // First, because "Internship, Manager's Office" is not a manager role
  if (isInternship(title)) return 'junior'
  const t = title.toLowerCase()
  if (/\b(senior|sr\.?\s|lead\b|principal|head.of|chief|director)\b/.test(t)) return 'senior'
  if (/\b(manager|vp\b|vice.president|associate.director)\b/.test(t)) return 'lead'
  if (/\b(junior|jr\.?\s|entry.level|graduate|fresh)\b/.test(t)) return 'junior'
  return 'mid'
}

// "RM 3,000 - RM 4,500" or "3k-4.5k" → monthly numbers
export function parseSalaryRange(raw: string): { min?: number; max?: number } {
  const nums = Array.from(raw.replace(/,/g, '').matchAll(/(\d+(?:\.\d+)?)\s*(k\b)?/gi), m =>
    Math.round(parseFloat(m[1]) * (m[2] ? 1000 : 1)),
  ).filter(n => n >= 100 && n < 1_000_000)
  if (nums.length === 0) return {}
  return { min: nums[0], max: nums[1] ?? nums[0] }
}

// Listings sometimes carry yearly pay, daily pay or a typo. Those would skew every average.
export function isPlausibleMonthlySalary(min?: number, max?: number): boolean {
  const low = min ?? max
  const high = max ?? min
  return low != null && high != null && low >= 300 && high <= 40_000 && high <= low * 5
}

// Groups near-identical titles: drops brackets, locations and shouting.
export function cleanTitle(raw: string): string {
  const parts = raw
    .replace(/\(.*?\)|\[.*?\]|（.*?）/g, ' ')
    .split(/\s[|–—-]\s|\s*\|\s*|\s\/\s/)
  // Skip numeric prefixes such as "05 - Associate Engineer"
  let title = (parts.find(part => /[a-z]{2}/i.test(part)) ?? raw)
    .replace(/\s+/g, ' ')
    .replace(/[\s,:;/-]+$/, '')
    .trim()

  // Wobb prefixes every internship with "Internship"
  const internship = title.match(/^internship\s+(?:for\s+|in\s+|as\s+)?(.+)$/i)
  if (internship) title = /\bintern(ship)?\b/i.test(internship[1]) ? internship[1] : `${internship[1]} Intern`

  if (title.length > 4 && title === title.toUpperCase()) {
    title = title.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())
  }
  return title || raw.trim()
}
