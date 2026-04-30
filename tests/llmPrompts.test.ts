import { describe, expect, it } from 'vitest';
import { buildJobActionPrompt } from '../src/lib/llmPrompts';
import type { Role, StudentProfile } from '../src/types';

const profile: StudentProfile = {
  id: 'student-1',
  name: 'Maja',
  email: 'maja@example.com',
  education: 'BSc Business Analytics',
  school: 'BI',
  graduationYear: 2026,
  cvName: 'maja-cv.txt',
  portfolio: '',
  skills: ['Python', 'SQL'],
  desiredRoles: ['Product intern'],
  desiredLocations: ['Oslo'],
  desiredIndustries: ['Tech'],
  preferredTypes: ['Internship'],
  workModels: ['Hybrid'],
  languages: ['Norwegian', 'English'],
  experience: ['Dashboard project'],
  salaryExpectation: 0,
};

const role: Role = {
  id: 'greenhouse-roblox-123',
  title: 'Product Manager Intern',
  companyId: 'roblox',
  companyName: 'Roblox',
  city: 'Oslo',
  country: 'Norway',
  type: 'Internship',
  workModel: 'Hybrid',
  duration: 'Varies',
  deadline: 'Rolling',
  source: 'Greenhouse',
  sourceKind: 'greenhouse',
  isImported: true,
  industry: 'Technology',
  summary: 'Short summary',
  fullDescription: 'Full job description with user research, analytics and product strategy.',
  requirements: ['User research'],
  requiredSkills: ['User research', 'Analytics'],
  niceToHave: ['Figma'],
  languages: ['English'],
  experienceLevel: 'No experience',
  externalUrl: 'https://boards.greenhouse.io/roblox/jobs/123',
};

describe('buildJobActionPrompt', () => {
  it('includes CV text, selected full job details, source URL and cover-letter instruction', () => {
    const prompt = buildJobActionPrompt({
      action: 'cover-letter',
      role,
      profile,
      cvText: 'Python, SQL and product internship project',
    });

    expect(prompt).toContain('Lag et søknadsutkast');
    expect(prompt).toContain('Full job description with user research');
    expect(prompt).toContain('Python, SQL');
    expect(prompt).toContain('Roblox');
    expect(prompt).toContain('https://boards.greenhouse.io/roblox/jobs/123');
  });

  it('changes the instruction for CV optimization and avoids claiming live internet access', () => {
    const prompt = buildJobActionPrompt({ action: 'cv-optimization', role, profile, cvText: 'Python and dashboards' });

    expect(prompt).toContain('Optimaliser CV-en');
    expect(prompt).toContain('Ikke lat som du har internett');
    expect(prompt.toLowerCase()).not.toContain('jeg har søkt på internett');
  });
});
