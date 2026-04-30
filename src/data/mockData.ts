import type { Application, Company, RecruiterMessage, Role, StudentProfile } from '../types';

export const defaultProfile: StudentProfile = {
  id: 'student-1',
  name: 'Maja Solberg',
  email: 'maja.solberg@internnet.demo',
  education: 'BSc Business Analytics',
  school: 'Norwegian School of Economics',
  graduationYear: 2026,
  cvName: 'Maja_Solberg_CV.pdf',
  portfolio: 'majasolberg.no',
  skills: ['Excel', 'Python', 'Data visualization', 'Market research', 'Strategy', 'Norwegian', 'English'],
  desiredRoles: ['Data Analytics Intern', 'Venture Analyst Intern', 'Product Manager Intern', 'Strategy Graduate'],
  desiredLocations: ['Oslo', 'Bergen', 'London', 'Amsterdam', 'Berlin'],
  desiredIndustries: ['Technology', 'Finance', 'Venture Capital', 'Consulting', 'Energy'],
  preferredTypes: ['Internship', 'Graduate role'],
  workModels: ['Hybrid', 'Remote'],
  languages: ['Norwegian', 'English'],
  experience: ['Student consulting project', 'Startup volunteer', 'Case competition'],
  salaryExpectation: 31000,
};

export const companies: Company[] = [
  { id: 'northgrid', name: 'Northgrid Energy', industry: 'Energy', logo: 'NG', glassdoorRating: 4.2, size: '1,200+', hq: 'Stavanger', employerSignal: 'High graduate retention' },
  { id: 'fjordlabs', name: 'Fjord Labs', industry: 'Technology', logo: 'FL', glassdoorRating: 4.6, size: '80', hq: 'Oslo', employerSignal: 'Fast-growing product team' },
  { id: 'arctic', name: 'Arctic Ventures', industry: 'Venture Capital', logo: 'AV', glassdoorRating: 4.1, size: '34', hq: 'London', employerSignal: 'Strong analyst alumni network' },
  { id: 'nordea', name: 'Nordea Next', industry: 'Finance', logo: 'NN', glassdoorRating: 3.9, size: '30,000+', hq: 'Helsinki', employerSignal: 'Structured graduate program' },
  { id: 'mesh', name: 'Mesh Mobility', industry: 'Mobility', logo: 'MM', glassdoorRating: 4.4, size: '240', hq: 'Berlin', employerSignal: 'International intern cohorts' },
  { id: 'telenorx', name: 'Telenor X', industry: 'Technology', logo: 'TX', glassdoorRating: 4.0, size: '900+', hq: 'Oslo', employerSignal: 'Internal venture studio' },
  { id: 'seafoodai', name: 'Seafood AI', industry: 'FoodTech', logo: 'SA', glassdoorRating: 4.5, size: '52', hq: 'Bergen', employerSignal: 'Mission-driven AI team' },
  { id: 'rigaops', name: 'RigaOps Cloud', industry: 'Technology', logo: 'RC', glassdoorRating: 4.3, size: '320', hq: 'Riga', employerSignal: 'Remote-friendly engineering culture' },
  { id: 'atlas', name: 'Atlas Strategy', industry: 'Consulting', logo: 'AS', glassdoorRating: 4.1, size: '1,800', hq: 'Amsterdam', employerSignal: 'Top-tier training academy' },
  { id: 'lumen', name: 'Lumen Creative AI', industry: 'MediaTech', logo: 'LA', glassdoorRating: 4.7, size: '110', hq: 'LA', employerSignal: 'Portfolio-first hiring' },
];

export const mockRoles: Role[] = [
  {
    id: 'role-data-oslo', title: 'Data Analytics Intern', companyId: 'fjordlabs', city: 'Oslo', country: 'Norway', type: 'Internship', workModel: 'Hybrid', salaryMin: 28000, salaryMax: 34000, duration: '10 weeks', deadline: '2026-05-18', source: 'FINN', industry: 'Technology', featured: true,
    summary: 'Join a product analytics team translating customer behavior into sharper growth decisions.',
    requirements: ['Analytics fundamentals', 'Python or SQL', 'Visualization skills', 'Business curiosity', 'Norwegian or English'],
    requiredSkills: ['Python', 'SQL', 'Data visualization', 'Excel'], niceToHave: ['Amplitude', 'A/B testing'], languages: ['Norwegian', 'English'], experienceLevel: 'Some project experience', externalUrl: 'https://finn.example/jobs/fjordlabs-data',
  },
  {
    id: 'role-venture-london', title: 'Venture Analyst Intern', companyId: 'arctic', city: 'London', country: 'United Kingdom', type: 'Internship', workModel: 'Hybrid', salaryMin: 36000, salaryMax: 43000, duration: '12 weeks', deadline: '2026-05-24', source: 'LinkedIn', industry: 'Venture Capital', featured: true,
    summary: 'Screen Nordic and European startups, prepare investment memos and meet founders weekly.',
    requirements: ['Market research', 'Financial curiosity', 'Strong writing', 'Startup interest', 'English'],
    requiredSkills: ['Market research', 'Excel', 'Strategy', 'Financial modeling'], niceToHave: ['SQL', 'Pitchbook'], languages: ['English'], experienceLevel: 'Some project experience', externalUrl: 'https://linkedin.example/jobs/arctic-venture',
  },
  {
    id: 'role-se-berlin', title: 'Software Engineer Intern', companyId: 'mesh', city: 'Berlin', country: 'Germany', type: 'Internship', workModel: 'On-site', salaryMin: 32000, salaryMax: 38000, duration: '6 months', deadline: '2026-06-02', source: 'Indeed', industry: 'Mobility',
    summary: 'Build routing and fleet tools for a mobility platform used by operators across Europe.',
    requirements: ['React', 'TypeScript', 'API basics', 'Git', 'English'],
    requiredSkills: ['React', 'TypeScript', 'Git', 'APIs'], niceToHave: ['Mapbox', 'Node.js'], languages: ['English'], experienceLevel: 'Some project experience', externalUrl: 'https://indeed.example/jobs/mesh-engineer',
  },
  {
    id: 'role-strategy-grad-amsterdam', title: 'Strategy Graduate', companyId: 'atlas', city: 'Amsterdam', country: 'Netherlands', type: 'Graduate role', workModel: 'Hybrid', salaryMin: 48000, salaryMax: 57000, duration: '24 months', deadline: '2026-05-30', source: 'Glassdoor', industry: 'Consulting', featured: true,
    summary: 'Rotational strategy program across growth, operations and innovation practices.',
    requirements: ['Structured problem solving', 'Client communication', 'Excel', 'English', 'Case interview readiness'],
    requiredSkills: ['Strategy', 'Excel', 'Market research', 'Presentation'], niceToHave: ['Python', 'Dutch'], languages: ['English'], experienceLevel: 'No experience', externalUrl: 'https://glassdoor.example/jobs/atlas-strategy',
  },
  {
    id: 'role-product-oslo', title: 'Product Manager Intern', companyId: 'telenorx', city: 'Oslo', country: 'Norway', type: 'Internship', workModel: 'Hybrid', salaryMin: 30000, salaryMax: 36000, duration: 'Summer', deadline: '2026-05-12', source: 'Company site', industry: 'Technology',
    summary: 'Shape early concepts in a corporate venture studio working on AI-native telecom products.',
    requirements: ['Product thinking', 'User interviews', 'Analytical mindset', 'Norwegian', 'Presentation'],
    requiredSkills: ['Market research', 'Data visualization', 'Strategy', 'Presentation'], niceToHave: ['Figma', 'SQL'], languages: ['Norwegian', 'English'], experienceLevel: 'Some project experience', externalUrl: 'https://telenor.example/careers/product-intern',
  },
  {
    id: 'role-energy-stavanger', title: 'Innovation Trainee', companyId: 'northgrid', city: 'Stavanger', country: 'Norway', type: 'Traineeship', workModel: 'On-site', salaryMin: 42000, salaryMax: 50000, duration: '18 months', deadline: '2026-06-14', source: 'FINN', industry: 'Energy',
    summary: 'Work across digital energy, offshore operations and commercialization of climate tech.',
    requirements: ['Energy interest', 'Business analysis', 'Norwegian', 'Stakeholder communication'],
    requiredSkills: ['Excel', 'Strategy', 'Norwegian', 'Presentation'], niceToHave: ['Power BI', 'Python'], languages: ['Norwegian', 'English'], experienceLevel: 'No experience', externalUrl: 'https://finn.example/jobs/northgrid-trainee',
  },
  {
    id: 'role-ux-la', title: 'UX Research Intern', companyId: 'lumen', city: 'LA', country: 'United States', type: 'Internship', workModel: 'Remote', salaryMin: 39000, salaryMax: 47000, duration: '4 months', deadline: '2026-05-28', source: 'LinkedIn', industry: 'MediaTech',
    summary: 'Run research sprints for creators using AI tools in video and music production.',
    requirements: ['User interviews', 'Research synthesis', 'English', 'Portfolio'],
    requiredSkills: ['User research', 'Market research', 'Presentation'], niceToHave: ['Figma', 'Notion'], languages: ['English'], experienceLevel: 'Some project experience', externalUrl: 'https://linkedin.example/jobs/lumen-uxr',
  },
  {
    id: 'role-corp-venturing-munich', title: 'Corporate Venturing Intern', companyId: 'nordea', city: 'München', country: 'Germany', type: 'Internship', workModel: 'Hybrid', salaryMin: 34000, salaryMax: 41000, duration: '5 months', deadline: '2026-06-08', source: 'Glassdoor', industry: 'Finance',
    summary: 'Support fintech scouting, partnership analysis and internal venture pipeline work.',
    requirements: ['Market research', 'Excel', 'Finance interest', 'English'],
    requiredSkills: ['Market research', 'Excel', 'Strategy', 'Financial modeling'], niceToHave: ['German', 'SQL'], languages: ['English'], experienceLevel: 'Some project experience', externalUrl: 'https://glassdoor.example/jobs/nordea-ventures',
  },
  {
    id: 'role-cloud-riga', title: 'Junior Cloud Trainee', companyId: 'rigaops', city: 'Riga', country: 'Latvia', type: 'Traineeship', workModel: 'Remote', salaryMin: 26000, salaryMax: 33000, duration: '12 months', deadline: '2026-07-01', source: 'Indeed', industry: 'Technology',
    summary: 'Learn cloud operations through mentored rotations across support, DevOps and security.',
    requirements: ['Linux basics', 'Cloud interest', 'English', 'Problem solving'],
    requiredSkills: ['Linux', 'Cloud', 'Git'], niceToHave: ['Python', 'Docker'], languages: ['English'], experienceLevel: 'No experience', externalUrl: 'https://indeed.example/jobs/rigaops-trainee',
  },
  {
    id: 'role-ai-bergen', title: 'Business Development Intern', companyId: 'seafoodai', city: 'Bergen', country: 'Norway', type: 'Internship', workModel: 'Hybrid', salaryMin: 27000, salaryMax: 33000, duration: '8 weeks', deadline: '2026-05-20', source: 'University Partner', industry: 'FoodTech',
    summary: 'Help an AI foodtech startup enter new seafood markets through customer discovery and analysis.',
    requirements: ['Market research', 'Norwegian', 'English', 'Sales curiosity'],
    requiredSkills: ['Market research', 'Excel', 'Norwegian', 'Presentation'], niceToHave: ['CRM', 'SQL'], languages: ['Norwegian', 'English'], experienceLevel: 'No experience', externalUrl: 'https://university.example/jobs/seafoodai-bd',
  },
];

export const mockApplications: Application[] = [
  { id: 'app-1', roleId: 'role-data-oslo', status: 'saved', updatedAt: '2026-04-26', note: 'Tailor CV toward product analytics.' },
  { id: 'app-2', roleId: 'role-venture-london', status: 'applied', updatedAt: '2026-04-22', note: 'Submitted with investment memo sample.' },
  { id: 'app-3', roleId: 'role-strategy-grad-amsterdam', status: 'interview', updatedAt: '2026-04-20', note: 'First case interview next week.' },
  { id: 'app-4', roleId: 'role-ai-bergen', status: 'offer', updatedAt: '2026-04-18', note: 'Offer expires in 8 days.' },
  { id: 'app-5', roleId: 'role-cloud-riga', status: 'rejected', updatedAt: '2026-04-10', note: 'Need stronger cloud basics.' },
];

export const mockMessages: RecruiterMessage[] = [
  { id: 'msg-1', companyId: 'fjordlabs', recruiterName: 'Sara at Fjord Labs', roleId: 'role-data-oslo', subject: 'Your analytics profile stood out', body: 'You match our summer analytics internship well. Add SQL and your profile would be close to ideal.', receivedAt: '09:24', unread: true },
  { id: 'msg-2', companyId: 'arctic', recruiterName: 'James at Arctic Ventures', roleId: 'role-venture-london', subject: 'Coffee chat about VC internships?', body: 'Your startup and strategy signals are relevant for our intern cohort. Are you open to London this summer?', receivedAt: 'Yesterday', unread: true },
  { id: 'msg-3', companyId: 'atlas', recruiterName: 'Mila at Atlas Strategy', roleId: 'role-strategy-grad-amsterdam', subject: 'Case prep resources', body: 'Thanks for applying. We sent a short case pack to help you prepare for the graduate interview.', receivedAt: 'Mon', unread: false },
];
