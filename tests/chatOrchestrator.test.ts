import { describe, expect, it } from 'vitest';
import type { Role, StudentProfile } from '../src/types';
import { buildChatJobSearch, detectChatIntent } from '../src/lib/chatOrchestrator';

const profile: StudentProfile = {
  id: 'p1',
  name: 'Martin',
  email: 'martin@example.com',
  education: 'Bachelor i informatikk',
  school: 'NTNU',
  graduationYear: 2026,
  cvName: 'cv.txt',
  portfolio: 'https://example.com',
  skills: ['Python', 'React', 'SQL', 'Machine Learning'],
  desiredRoles: ['Software Engineer Intern', 'AI Intern'],
  desiredLocations: ['Oslo', 'Remote'],
  desiredIndustries: ['Technology'],
  preferredTypes: ['Internship'],
  workModels: ['Hybrid', 'Remote'],
  languages: ['Norwegian', 'English'],
  experience: ['Bachelorprosjekt i maskinlæring'],
  salaryExpectation: 0,
};

const roles: Role[] = [
  {
    id: 'real-ai',
    title: 'Machine Learning Engineer Intern',
    companyId: 'roblox',
    companyName: 'Roblox',
    city: 'Oslo',
    country: 'Norway',
    type: 'Internship',
    workModel: 'Hybrid',
    duration: 'Summer',
    deadline: '2026-05-01',
    source: 'Greenhouse',
    sourceKind: 'greenhouse',
    isImported: true,
    industry: 'Technology',
    summary: 'Internship for ML and recommendation systems.',
    fullDescription: 'Work on machine learning, Python and recommendation systems with production teams.',
    requirements: ['Python', 'ML coursework'],
    requiredSkills: ['Python', 'Machine Learning'],
    niceToHave: ['React'],
    languages: ['English'],
    experienceLevel: 'Some project experience',
    externalUrl: 'https://boards.greenhouse.io/roblox/jobs/1',
  },
  {
    id: 'demo-marketing',
    title: 'Marketing Trainee',
    companyId: 'demo-co',
    companyName: 'Demo Co',
    city: 'Bergen',
    country: 'Norway',
    type: 'Traineeship',
    workModel: 'On-site',
    duration: '12 months',
    deadline: '2026-06-01',
    source: 'FINN',
    sourceKind: 'prototype',
    isImported: false,
    industry: 'Marketing',
    summary: 'Demo marketing role.',
    requirements: ['Presentation'],
    requiredSkills: ['Presentation'],
    niceToHave: [],
    languages: ['Norwegian'],
    experienceLevel: 'No experience',
    externalUrl: 'https://example.com/demo',
  },
];

describe('chatOrchestrator', () => {
  it('detects natural-language job search from chat', () => {
    expect(detectChatIntent('Jeg har bachelor i informatikk, finn relevante internships innen AI')).toBe('job_search');
  });

  it('treats a complete profile-style answer as a job search signal', () => {
    expect(detectChatIntent('Jeg utdanner meg innen HR og ledelse i Oslo og kan Excel og norsk')).toBe('job_search');
  });

  it('detects CV/application actions as selected-job actions, not general chat', () => {
    expect(detectChatIntent('Lag søknadsbrev for den valgte jobben')).toBe('job_action');
    expect(detectChatIntent('Optimaliser CV-en min mot denne stillingen')).toBe('job_action');
  });

  it('turns a chat message into ranked job results and a grounded LLM prompt', () => {
    const result = buildChatJobSearch({
      userText: 'Jeg har bachelor i informatikk, Python og ML. Finn relevante internships i Oslo.',
      roles,
      profile,
      cvText: 'Bachelor i informatikk. Python, React, SQL og Machine Learning prosjekt.',
    });

    expect(result.intent).toBe('job_search');
    expect(result.hits[0].role.id).toBe('real-ai');
    expect(result.selectedRole?.id).toBe('real-ai');
    expect(result.assistantSummary).toContain('Jeg fant');
    expect(result.assistantSummary).toContain('Machine Learning Engineer Intern');
    expect(result.llmPrompt).toContain('Bruk disse konkrete jobbresultatene');
    expect(result.llmPrompt).toContain('Machine Learning Engineer Intern');
    expect(result.llmPrompt).toContain('https://boards.greenhouse.io/roblox/jobs/1');
    expect(result.llmPrompt).toContain('Ikke gi bare generelle tips');
  });

  it('prefers real imported ATS jobs over demo cards when chat asks for jobs', () => {
    const result = buildChatJobSearch({
      userText: 'Finn relevante internships innen AI og software',
      roles,
      profile,
      cvText: 'Bachelor i informatikk. Python, React, SQL og Machine Learning prosjekt.',
    });

    expect(result.hits.length).toBeGreaterThan(0);
    expect(result.hits.every((hit) => hit.role.isImported)).toBe(true);
    expect(result.assistantSummary).toContain('Machine Learning Engineer Intern');
  });
});
