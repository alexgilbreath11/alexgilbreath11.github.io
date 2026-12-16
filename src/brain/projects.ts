/**
 * Everything the old brain page (brain/brain-portfolio.dc.html) showed, as data,
 * shown beside the home page brain by WorkPanel.ts. Region ids match brain/brain-stage.js.
 * Text is copied word for word from that page; edit it here from now on.
 */
export type RegionId = 'frontal' | 'parietal' | 'temporal' | 'occipital' | 'cerebellum';

export interface Link { label: string; href: string }
export interface Project {
  id: string;
  /** Region it lives in, or null for one that floats beside the eye. */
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
  certificate?: { image: string; href: string; alt: string };
  gallery?: { image: string; alt: string; caption: string }[];
  photo?: { image: string; width: number; height: number; alt: string; caption: string };
  /** The logo has its own background, so it fills its box. */
  logoFills?: boolean;
  /** Title and note under its box beside the eye. */
  badge?: [string, string];
  courses?: string[];
}

export const REGIONS: Record<RegionId, { label: string; theme: string; note: string }> = {
  frontal: { label: 'Frontal lobe', theme: 'Ventures & events', note: 'Ventures, initiative, events.' },
  parietal: { label: 'Parietal lobe', theme: 'Entrepreneurship', note: 'Brand, curation, sales and operations.' },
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
      { label: 'EIEC posts on LinkedIn', href: 'https://www.linkedin.com/company/eiec-at-ucsd/posts/' },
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
    photo: { image: '/images/work/eiec-physician-ai.jpg', width: 1536, height: 862, alt: 'Physician AI Hackathon group photo', caption: 'Participants and organizers at the inaugural Physician AI Hackathon, UC San Diego, May 30, 2026.' },
    tags: ['Event operations', 'AI in healthcare', 'Partnerships', 'Judging & logistics'],
    links: [
      { label: 'PRWeb', href: 'https://www.prweb.com/releases/at-inaugural-physician-ai-hackathon-clinician-led-teams-build-working-software-in-under-two-hours-302793202.html' },
      { label: "Let's Data Science", href: 'https://letsdatascience.com/news/clinicians-build-ai-prototypes-in-two-hour-hackathon-75a5dc74' },
    ],
  },
  {
    id: 'tritons-thrift', region: 'parietal', kicker: 'Venture', dates: '2022 — Present',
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
    title: 'AI course editing & testing', org: 'UC San Diego · La Jolla Shores, California', logo: '/images/work/ucsd-ehs.png',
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
    title: 'ACM AI', org: 'ACM at UC San Diego · La Jolla, California', logo: '/images/work/acm.png',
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
    id: 'openart', region: null, kicker: 'Award', dates: '2025',
    badge: ['OpenArt AI', 'Hackathon winner'],
    title: 'OpenArt AI Hackathon', org: 'OpenArt — generative AI', logo: '/images/work/openart.webp',
    facts: [['Result', 'Winner — first place'], ['Year', '2025'], ['Format', 'Team hackathon'], ['Scope', 'Concept → shipped demo']],
    summary: ['Won the 2025 OpenArt AI hackathon: built and shipped a working generative-AI concept end to end under deadline — idea, interface, prototype and a live demo that held up in front of judges.'],
    points: [],
    tags: ['Generative AI', 'Rapid prototyping', 'UI design', 'Live demo'],
    links: [{ label: 'OpenArt on LinkedIn', href: 'https://www.linkedin.com/company/openart-ai/' }],
  },
  {
    certificate: { image: '/images/work/google-ai-certificate.png', href: '/images/work/google-ai-certificate.pdf', alt: 'Google AI Professional Certificate awarded to Alexander Lewis Gilbreath on September 23, 2026' },
    id: 'google-ai', region: null, kicker: 'Certificate', dates: 'Sep 2026',
    badge: ['Google AI Professional', 'Professional certificate'],
    title: 'Google AI Professional Certificate', org: 'Google, through Coursera', logo: '/images/work/google.png',
    facts: [['Issued by', 'Google'], ['Completed', 'Sep 23, 2026'], ['Program', '8 courses'], ['Credential ID', 'JGP60LF63YC5']],
    summary: ['An eight-course program in applying AI to real work: brainstorming, research, communication, content creation, data analysis and coding. It included building a portfolio of more than 20 pieces made with AI, and a custom AI app.'],
    points: [],
    courses: ['AI Fundamentals', 'AI for Brainstorming and Planning', 'AI for Research and Insights', 'AI for Writing and Communicating', 'AI for Content Creation', 'AI for Data Analysis', 'AI for App Building', 'AI for App Deployment'],
    tags: ['Prompting', 'Evaluating AI output', 'Data analysis', 'App building', 'Responsible AI'],
    links: [{ label: 'Verify on Coursera', href: 'https://coursera.org/verify/professional-cert/JGP60LF63YC5' }],
  },
  {
    id: 'a1base', region: null, kicker: 'AI Product & Campus Ambassador', dates: 'Sep – Nov 2026',
    badge: ['A1Base', 'Campus ambassador'],
    title: 'A1Base: Sunny and Study Arena', org: 'Social consumer AI lab · Y Combinator Winter 2025', logo: '/images/work/a1base.png', logoFills: true,
    facts: [['Role', 'AI Product & Campus Ambassador, UC San Diego'], ['Term', 'Sep – Nov 2026'], ['Founders', 'Pasha Rayan and Pennie Huang'], ['Other products', 'A1Zap, Summer In, A1Framework']],
    summary: [
      'A1Base is a Y Combinator-backed consumer AI lab that builds products around how people connect, create, and belong. I was its AI Product & Campus Ambassador at UC San Diego, working on two of its products: Sunny, an AI campus assistant that texts students about events, scheduling, and campus life, and Study Arena, an AI study app with more than 100,000 users.',
    ],
    points: [
      ['Sunny', "With Sunny, my job was to show the product team where it worked for students and where it didn't. I used it every day, recruited other UCSD students to test it, and gave the team structured weekly feedback on accuracy, failure modes, and bugs. I also taught it the campus knowledge it needed, like events, clubs, and traditions, and ran grassroots campaigns to grow its user base."],
      ['Study Arena', 'I also introduced students to Study Arena. It puts three anonymous AI answers to the same question side by side and lets you vote for the best one before showing which model wrote it. The mobile app adds mock exams, flashcards, and study notes.'],
    ],
    tags: ['Product testing', 'User recruitment', 'Structured feedback', 'Grassroots campaigns'],
    links: [
      { label: 'A1Base', href: 'https://www.a1base.com' },
      { label: 'Sunny', href: 'https://summerin.app' },
      { label: 'Study Arena', href: 'https://studyarena.com' },
      { label: 'iPhone app', href: 'https://apps.apple.com/us/app/study-arena-ai-study-tutor/id6800842124' },
      { label: 'Android app', href: 'https://play.google.com/store/apps/details?id=ai.studyarena.android' },
    ],
  },
  {
    certificate: {image:'/images/work/acciona-certificate.jpg',href:'/images/work/acciona-certificate.jpg',alt:'ACCIONA Academy completion certificate awarded to Alexander Gilbreath on November 18, 2026'},
    gallery: [
      {image:'/images/work/acciona-portrait.jpg',alt:'Alexander Gilbreath standing beside an ACCIONA banner at Academy 2026',caption:'At ACCIONA Academy in Georgia.'},
      {image:'/images/work/acciona-site-team.jpg',alt:'Academy participants in hard hats, safety glasses, and reflective vests',caption:'Getting ready for the SR 400 project visit.'},
      {image:'/images/work/acciona-site-visit.jpg',alt:'ACCIONA Academy participants wearing SR 400 safety vests and hard hats outdoors',caption:'Exploring the SR 400 project with the cohort.'},
    ],
    id: 'acciona-academy', region: null, kicker: 'Selected participant', dates: 'Nov 16–18, 2026',
    badge: ['ACCIONA Academy', '1 of 30 selected nationwide'],
    logo: '/images/work/acciona.svg',
    photo: { image: '/images/work/acciona-academy.webp', width: 914, height: 578, alt: 'The ACCIONA Academy group standing in two rows and holding certificates, beside an ACCIONA banner.', caption: 'The 2026 U.S. ACCIONA Academy with their certificates.' },
    title: 'ACCIONA Academy — 2026 U.S. edition', org: 'ACCIONA · Atlanta & Alpharetta, Georgia',
    facts: [['Cohort', '30 students from six universities'], ['Talent outreach', 'More than 350 student profiles'], ['Edition', 'Second in the U.S.'], ['Site visit', 'SR 400 project, Georgia']],
    summary: [
      "I was one of 30 students from six universities at the 2026 U.S. ACCIONA Academy, a three-day program run by one of the world's leading infrastructure and renewable energy companies. ACCIONA picked its cohort on talent, motivation, and potential, then flew me from San Diego to Atlanta to join students from schools like Georgia Tech, the University of Georgia, and the University of Tennessee.",
      "Over three days I worked directly with ACCIONA's leaders and project teams. We started at the company's Alpharetta headquarters, then spent a day on business line presentations, team challenges, and professional development at Curiosity Lab. We finished on site at the SR 400 project, where I saw a major infrastructure project up close. As an AI student, I made a point of talking with teams across the company about where AI, software, embedded systems, and robotics roles fit.",
    ],
    points: [],
    tags: ['Infrastructure', 'Renewable energy', 'AI', 'Professional development'],
    links: [{ label: 'About ACCIONA Academy', href: 'https://www.acciona.com/our-purpose/work-with-us/graduates-internships/academy-program' }],
  },
  {
    id: 'truthtrace', region: null, kicker: 'Hackathon award', dates: 'Nov 14–15, 2026',
    badge: ['SanD Hacks', 'Data for Good · 2nd place'],
    logo: '/images/work/sand-hacks.png',
    title: 'SanD Hacks — Data for Good', org: 'CSE Society at UC San Diego · Project: TruthTrace',
    facts: [['Award', '2nd place · Bright Data Data for Good'], ['Tie-break', 'Tied for first in the track; decided by a coin flip'], ['Team', 'Three builders'], ['Build time', '26 hours']],
    summary: [
      'TruthTrace is an AI-powered Chrome extension that investigates claims in articles, social posts and videos, and shows people the sources behind what they see and read. Follow the evidence. Find the truth.',
      "It won 2nd place in Bright Data's Data for Good track at SanD Hacks. We tied for first in the track, and the final placement came down to a coin flip.",
      "We've all seen a wild claim on social media that could be real. A clip loses its context, an article misrepresents what someone said, or several sites repeat the same claim without checking it. Asking an AI for an answer isn't enough either, because it can sound convincing while missing context. So we didn't build another chatbot that tells people what to believe. We built a tool that shows where an answer came from.",
      'Highlight a claim, or ask TruthTrace to analyze the whole page. It finds related sources, gives an assessment with references, and pins everything to a detective board, with red yarn showing how the sources connect.',
      'I built the source-tracing engine, which searches the live web through Bright Data, cleans up and de-duplicates the results, reads the pages, and caches finished investigations in Neon Postgres. I also built the evidence graph, the interactive board, and two ways to dig deeper: Ask the Detective and Challenge the Verdict.',
    ],
    points: [
      ['Video investigation', 'A short clip can be persuasive even when the claim is incomplete, outdated or disputed. TruthTrace checks claims from video against reporting from the wider web.'],
      ['The detective board', 'Every source is a card you can drag, zoom and open. Click a thread to see the evidence for that connection. Links come only from retrieved data, and similar wording is never treated as proof of copying.'],
      ['Ask the Detective', 'Answers follow-up questions, such as whether the sources are independent or what is missing. Citations are checked, so it cannot pass off an invented source as evidence.'],
      ['Challenge the Verdict', 'Searches for evidence that complicates the first answer and lets you pin it to the board, so the investigation keeps growing.'],
      ['How we built it', 'A Chrome side panel and full-screen board in JavaScript, HTML and CSS, with a Python and FastAPI backend. Gemini analyzes claims, Bright Data retrieves live sources, and Neon Postgres saves investigations.'],
      ['The hardest part', 'Trust. AI models invent citations, so we checked every one against the sources we had actually retrieved, and tested for bad references, failed searches and prompt injection. By submission we had 432 passing tests.'],
      ["What's next", 'Stronger video checks, methods for examining AI-generated video, verdicts that update as new evidence arrives, and better ways to tell independent reporting from repeated coverage.'],
      ['About SanD Hacks', "A 26-hour, in-person student hackathon hosted by UC San Diego's CSE Society, with teams of up to four. The event drew 144 registered participants and 52 projects. Teams gave live demos and were judged on idea, demo, technical complexity, and completion. Sponsors included Bright Data, ElevenLabs, Figma, Neon, and PostHog."],
    ],
    gallery: [
      { image: '/images/work/truthtrace-article.webp', alt: 'TruthTrace beside an ABC News live-updates article, with a claim marked Supported and six sources pinned to a corkboard', caption: 'News article: a claim marked “Supported,” with its sources pinned to the board.' },
      { image: '/images/work/truthtrace-youtube.webp', alt: 'TruthTrace beside a YouTube Short, with a claim marked Insufficient evidence and three sources on the evidence board', caption: 'YouTube Short: “Insufficient evidence,” because only three relevant sources came back.' },
      { image: '/images/work/truthtrace-x-post.webp', alt: 'TruthTrace beside a post on X, with a claim marked Misleading and seven sources on the evidence board', caption: 'Post on X: a claim marked “Misleading,” with seven sources and two connections.' },
    ],
    stats: [['432', 'Passing tests'], ['162', 'Backend'], ['239', 'Source tracing'], ['31', 'Extension']],
    tags: ['Chrome extension', 'Video investigation', 'Evidence graphs', 'Gemini', 'Bright Data', 'FastAPI', 'Neon Postgres', 'Fact-checking'],
    links: [
      { label: 'TruthTrace on Devpost', href: 'https://devpost.com/software/truthtrace-wf7ran' },
      { label: 'Watch the demo', href: 'https://www.youtube.com/watch?v=dcoAlY-9Tpc' },
      { label: 'Source code', href: 'https://github.com/MasonMakes07/SanD-hacks-Project' },
      { label: 'SanD Hacks', href: 'https://hackathon.csesatucsd.com/' },
    ],
  },
];

/** Awards, certificates and roles, in the order they are placed around the eye. */
export const BESIDE_EYE = PROJECTS.filter(project => project.region === null);

export const projectsIn = (region: RegionId): Project[] => PROJECTS.filter(project => project.region === region);
