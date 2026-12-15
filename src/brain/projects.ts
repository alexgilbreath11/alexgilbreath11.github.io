/**
 * Everything the old brain page (brain/brain-portfolio.dc.html) showed, as data,
 * shown beside the home page brain by WorkPanel.ts. Region ids match brain/brain-stage.js.
 * Text is copied word for word from that page; edit it here from now on.
 */
export type RegionId = 'frontal' | 'parietal' | 'temporal' | 'occipital' | 'cerebellum';

export interface Link { label: string; href: string }
export interface Project {
  id: string;
  /** Region it lives in, or null for a standalone highlight (the old page's photo notes). */
  region: RegionId | null;
  kicker: string;
  dates: string;
  title: string;
  org: string;
  facts: [string, string][];
  summary: string[];
  points: [string, string][];
  stats?: [string, string][];
  tags: string[];
  links: Link[];
  logo?: string;
}

export const REGIONS: Record<RegionId, { label: string; theme: string; note: string }> = {
  frontal: { label: 'Frontal lobe', theme: 'Ventures & events', note: 'Ventures, initiative, events.' },
  parietal: { label: 'Parietal lobe', theme: 'Finance & media', note: 'Finance, media, community.' },
  temporal: { label: 'Temporal lobe', theme: 'Clubs & organizations', note: 'Clubs, orgs, and campus leadership.' },
  occipital: { label: 'Occipital lobe', theme: 'AI testing & course editing', note: 'Accessibility, review, clarity.' },
  cerebellum: { label: 'Cerebellum', theme: 'Applied AI & machine learning', note: 'Applied AI, models, shipped systems.' },
};

export const PROJECTS: Project[] = [
  {
    id: 'eiec', region: 'frontal', kicker: 'Co-president', dates: 'Sep 2025 — Present',
    title: 'EIEC — Engineering Innovators & Entrepreneurs Club', org: 'UC San Diego · La Jolla Shores, California',
    facts: [['Role', 'Co-president'], ['Track', 'Financial chair → president'], ['Commitment', 'Part-time · On-site'], ['Remit', 'Hackathons & industry programs']],
    summary: ['I lead the club that connects engineering with business at UC San Diego — running hackathons and industry programs, and giving engineers a route into business while business majors get a route into engineering. I started as financial chair and moved up to president.'],
    points: [
      ['Hackathons', "Build and run the club's hackathon programming end to end, from partners and format to judging."],
      ['Qualcomm program', 'Run a making-to-marketing program with Qualcomm, taking student teams from build to go-to-market.'],
      ['Alumni & industry', 'Work with the Schools of Management and Engineering and engineering clubs and alumni to bring working professionals in to speak about their careers.'],
    ],
    tags: ['Leadership', 'Program management', 'Partnerships', 'Time management', 'Public speaking'],
    links: [
      { label: 'EIEC on LinkedIn', href: 'https://www.linkedin.com/company/eiec-ucsd/' },
      { label: '@eiec_ucsd', href: 'https://www.instagram.com/eiec_ucsd/' },
      { label: 'eiecatucsd.vercel.app', href: 'https://eiecatucsd.vercel.app/' },
    ],
    logo: '/brain/assets/eiec-logo.png',
  },
  {
    id: 'venture-cohorts', region: 'frontal', kicker: 'Program', dates: '2025 — 2026',
    title: 'Venture cohorts', org: 'EIEC × Qualcomm Institute — UC San Diego',
    facts: [['Cohort', 'Six venture teams'], ['Cycle', '2025 — 2026'], ['Partner', 'Qualcomm Institute'], ['Model', 'Build → market']],
    summary: ['We built the cohort program with the Qualcomm Institute: student venture teams take a real product from prototype to market, with EIEC bringing the teams together and mentoring them through the cycle.', 'Tracks: Robotics · Biotech · AI · Consumer products.'],
    points: [
      ['Cohort formation', 'Recruit and assemble six teams a year, matching engineers with business students so each venture has both sides covered.'],
      ['Making to marketing', 'Run the program from build through go-to-market, the arc we developed with the Qualcomm Institute.'],
      ['Mentorship', 'Pair teams with alumni and industry mentors and keep them accountable to milestones across the cycle.'],
    ],
    tags: ['Cohort design', 'Mentorship', 'Go-to-market', 'Robotics', 'Biotech', 'AI'],
    links: [{ label: 'EIEC projects', href: 'https://eiecatucsd.vercel.app/projects' }],
  },
  {
    id: 'physician-ai-hackathon', region: 'frontal', kicker: 'Organizer', dates: 'May 2026',
    title: '1st Annual Physician AI Hackathon', org: 'EIEC × Society of Physician Entrepreneurs — UC San Diego',
    facts: [['Theme', 'Idea to App in Two Hours'], ['Date', 'May 30, 2026'], ['Venue', 'UC San Diego'], ['Sponsor', 'Owaves']],
    summary: ['Helped put on the inaugural Physician AI Hackathon with EIEC — seven teams, each pairing a practicing clinician with engineers and students, shipped working clinical software prototypes in under two hours. First place went to Manifesto AI, a perioperative coordination tool; second to GutGuide, a patient-education app.'],
    stats: [['7', 'Teams'], ['2 hrs', 'Build window'], ['1st', 'Annual edition']],
    points: [
      ['Event production', "Ran the event alongside EIEC and the SoPE San Diego chapter, in partnership with AIMed and UC San Diego's Office of Innovation and Commercialization."],
      ['Clinician–engineer pairing', 'Structured teams so every clinical insight had engineering and AI talent attached to it from the first minute.'],
      ['Press & visibility', "Covered by PRWeb / PR Newswire and Let's Data Science, extending reach beyond campus."],
    ],
    tags: ['Event operations', 'AI in healthcare', 'Partnerships', 'Judging & logistics'],
    links: [
      { label: 'PRWeb', href: 'https://www.prweb.com/releases/at-inaugural-physician-ai-hackathon-clinician-led-teams-build-working-software-in-under-two-hours-302793202.html' },
      { label: "Let's Data Science", href: 'https://letsdatascience.com/news/clinicians-build-ai-prototypes-in-two-hour-hackathon-75a5dc74' },
    ],
  },
  {
    id: 'aisc', region: 'parietal', kicker: 'Finance & media', dates: 'Mar 2026 — Present',
    title: 'Financial Analyst & Media Coordinator', org: 'AISC — Artificial Intelligence Student Collective, UC San Diego',
    facts: [['Role', 'Financial analyst & media coordinator'], ['Commitment', 'Part-time · On-site'], ['Location', 'La Jolla Shores, California'], ['Org', 'AISC at UC San Diego']],
    summary: ["AISC is UC San Diego's Artificial Intelligence Student Collective. I run the collective's finances and its media presence — the two sides of getting an event or project off the ground: the budget behind it and the audience in front of it."],
    points: [
      ['Financial analysis', "Own budgeting and financial planning for the collective's hackathons, projects and events."],
      ['Media coordination', 'Run social and media output — the campaigns that fill rooms and carry project work past the club.'],
      ['Community building', 'Help organize hackathons and projects, and connect students who want to work in and with AI.'],
    ],
    tags: ['Financial analysis', 'Budgeting', 'Social media', 'Event organizing', 'Community building'],
    links: [],
  },
  {
    id: 'tesc', region: 'temporal', kicker: 'Current — product design & front-end', dates: 'May 2026 — Present',
    title: 'Marketing Intern', org: 'Triton Engineering Student Council (TESC)',
    facts: [['Term', 'May 2026 — Present'], ['Commitment', 'Part-time · Hybrid'], ['Location', 'La Jolla, California'], ['Org', 'UC San Diego · Jacobs School']],
    summary: [
      "I design and prototype front-end interfaces in Figma for the council's web presence and event platforms, then carry them through to delivered assets — working from wireframes and user flows to a consistent, reusable visual system across web and social.",
      'TESC is the umbrella organization for engineering students at the Jacobs School of Engineering, uniting 18 pre-professional engineering student organizations and serving roughly 5,300 undergraduate and graduate students.',
    ],
    stats: [['18', 'Member orgs'], ['5,300', 'Students served'], ['1998', 'DECaF est.']],
    points: [
      ['Interface design & prototyping', "Wireframe to high-fidelity Figma prototype for the council's site and event pages, with a reusable component set."],
      ['Engineering collaboration', 'Hand designs to council members for build, iterating on feedback to ship cohesive, high-impact experiences.'],
      ['Flagship event platforms', "Design work for DECaF, UC San Diego's student-managed engineering career fair, and hackathons including HackXX."],
    ],
    tags: ['Figma', 'UI prototyping', 'Design systems', 'Front-end handoff', 'Wireframing', 'Brand design'],
    links: [{ label: 'UCSD TESC website', href: 'https://tesc.ucsd.edu' }],
    logo: '/brain/assets/tesc-logo.png',
  },
  {
    id: 'ai-course-editing', region: 'occipital', kicker: 'Student intern', dates: 'Aug 2025 — Present',
    title: 'AI course editing & testing', org: 'UC San Diego · La Jolla Shores, California',
    facts: [['Role', 'Student intern'], ['Commitment', 'Part-time · Hybrid'], ['Tenure', '1 yr 1 mo'], ['Focus', 'Editing, testing, logistics']],
    summary: ['I edit training courses built by AI — which means I am testing the model as much as the material: catching what it got wrong or left out and making sure the courses are accurate, sufficient, and accessible to people with disabilities. Alongside the editing I handle logistical work, including rosters.'],
    points: [
      ['Course editing', 'Edit AI-generated course material line by line — correcting errors, filling gaps, and holding it to accessibility standards.'],
      ['AI testing', "Test the model's output for accuracy and sufficiency, feeding back what it consistently misses."],
      ['Logistics & rosters', 'Manage rosters and the operational side of course delivery, and trained resident advisors for the UC San Diego college.'],
    ],
    tags: ['AI testing', 'Content editing', 'Accessibility', 'Roster management', 'Adaptability'],
    links: [],
  },
  {
    id: 'acm-ai', region: 'cerebellum', kicker: 'Project engineer', dates: 'Apr 2026 — Present',
    title: 'ACM AI', org: 'ACM at UC San Diego · La Jolla, California',
    facts: [['Role', 'Project engineer'], ['Commitment', 'Part-time · On-site'], ['Division', 'ACM AI'], ['Program', 'Quarterly ACM Projects']],
    summary: [
      "ACM AI is UC San Diego's largest student-led artificial intelligence community and a division of ACM at UCSD, the university's flagship computing organization. Through the quarterly ACM Projects program, members work in mentor-led engineering teams to design, train and ship end-to-end AI systems, ending in a public showcase of original work.",
      'Across the academic year ACM AI runs technical workshops, industry-sponsored competitions, research-oriented projects and networking events — bridging foundational machine-learning education with applied work in deep learning, computer vision and natural language processing, and connecting members to industry sponsors, faculty researchers and the global ACM network.',
    ],
    points: [
      ['Natural disaster classification', 'Built a classification system using dense CNNs — data pipeline, training and evaluation through to a working model.'],
      ['Diamond Hacks 2026', "Competed in ACM's 2026 Diamond Hacks hackathon."],
      ['Cross-org partnership', 'Worked with ACM in partnership while serving as president of EIEC, connecting both communities.'],
    ],
    tags: ['Deep learning', 'CNNs', 'Computer vision', 'Project management', 'Project planning'],
    links: [{ label: 'ACM at UCSD on LinkedIn', href: 'https://www.linkedin.com/company/acm-ucsd/' }],
  },
  {
    id: 'openart', region: null, kicker: 'Highlight — award', dates: '2025',
    title: 'OpenArt AI Hackathon', org: 'OpenArt — generative AI', logo: '/images/work/openart.webp',
    facts: [['Result', 'Winner — first place'], ['Year', '2025'], ['Format', 'Team hackathon'], ['Scope', 'Concept → shipped demo']],
    summary: ['Won the 2025 OpenArt AI hackathon: built and shipped a working generative-AI concept end to end under deadline — idea, interface, prototype and a live demo that held up in front of judges.'],
    points: [],
    tags: ['Generative AI', 'Rapid prototyping', 'UI design', 'Live demo'],
    links: [{ label: 'OpenArt on LinkedIn', href: 'https://www.linkedin.com/company/openart-ai/' }],
  },
  {
    id: 'tritons-thrift', region: null, kicker: 'Highlight — venture', dates: '2022 — Present',
    title: 'Tritons Thrift', org: 'Founder & operator — sustainable resale venture', logo: '/images/work/tritons-thrift.webp',
    facts: [['Role', 'Founder & operator'], ['Since', '2022'], ['Channel', 'Instagram storefront'], ['Next', 'On-campus store']],
    summary: [
      'A sustainable resale business turning second-hand fashion into a waste-reducing, revenue-generating venture — now scaling into an official UC San Diego marketplace.',
      'Tritons Thrift runs on a simple conviction: the clothing that already exists is worth more than the waste it becomes. It grew out of a Thrift Club I founded and led as president in high school, and I scaled that mission into a real venture — building the brand and its audience organically on Instagram while running marketing, curation and sales end to end. Posting about once a week, the store cleared roughly $5,000 in its first five months on sharp product selection and consistent brand presence rather than paid reach. Every sale doubles as a small act of waste reduction: garments stay in circulation instead of heading to landfill.',
      "What began as a solo operation is going institutional. I'm partnering with UC San Diego Associated Students to turn Tritons Thrift into an official on-campus marketplace and physical store — the same mission, moving from a personal storefront to a permanent fixture of campus sustainability culture.",
    ],
    stats: [['~$5K', 'First 5 months'], ['~1/wk', 'Posts'], ['0', 'Paid reach']],
    points: [
      ['Founded & operate', 'Built the venture from the ground up in 2022 and still run it — brand, curation, sales and operations.'],
      ['Efficient marketing', '~$5,000 in the first five months on roughly one Instagram post a week, no paid reach.'],
      ['Waste reduction', 'Extends the life of second-hand goods; the mission the venture was built around.'],
      ['Scaling institutional', 'Partnering with UCSD Associated Students on an official campus marketplace and physical store.'],
    ],
    tags: ['Entrepreneurship', 'Brand building', 'Instagram marketing', 'Sales & merchandising', 'Sustainability', 'Operations', 'Stakeholder partnerships'],
    links: [{ label: '@tritons_thrift', href: 'https://www.instagram.com/tritons_thrift/' }],
  },
];

export const projectsIn = (region: RegionId): Project[] => PROJECTS.filter(project => project.region === region);
