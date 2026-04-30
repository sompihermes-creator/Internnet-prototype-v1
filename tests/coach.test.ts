import { describe, expect, it } from 'vitest';
import { mockRoles } from '../src/data/mockData';
import { defaultProfile } from '../src/data/mockData';
import { analyzeCvText, createChatReply, createOptimizationPlan, searchRoleAds } from '../src/lib/coach';

describe('Internnet chat coach and right-side job hub', () => {
  it('extracts concrete skills and weaknesses from uploaded CV text', () => {
    const analysis = analyzeCvText('Maja Solberg\nPython, Excel, market research. Built a startup dashboard. Interested in product management and venture capital.');

    expect(analysis.detectedSkills).toEqual(expect.arrayContaining(['Python', 'Excel', 'Market research']));
    expect(analysis.targetSignals).toEqual(expect.arrayContaining(['Product', 'Venture']));
    expect(analysis.gaps).toContain('SQL');
  });

  it('searches role ads by query and ranks role ads with profile context', () => {
    const results = searchRoleAds('product oslo internship', mockRoles, defaultProfile);

    expect(results[0].role.title).toContain('Product');
    expect(results[0].sourceUrl).toMatch(/^https:\/\//);
    expect(results[0].searchRationale.join(' ')).toContain('Oslo');
  });

  it('creates a role-specific CV and application optimization plan', () => {
    const role = mockRoles.find((item) => item.id === 'role-data-oslo')!;
    const plan = createOptimizationPlan(defaultProfile, role, 'Python Excel market research startup dashboard');

    expect(plan.headline).toContain(role.title);
    expect(plan.cvBullets.length).toBeGreaterThanOrEqual(3);
    expect(plan.coverLetterAngle).toContain(role.companyId);
    expect(plan.missingKeywords).toContain('SQL');
  });

  it('generates useful chat replies for training and job optimization prompts', () => {
    const trainingReply = createChatReply('Hvordan kan jeg trene kompetansen min for venture analyst?', defaultProfile, mockRoles[1]);
    const optimizeReply = createChatReply('Optimaliser CV-en min for denne jobben', defaultProfile, mockRoles[0]);

    expect(trainingReply).toContain('treningsplan');
    expect(optimizeReply).toContain('CV');
    expect(optimizeReply).toContain(mockRoles[0].title);
  });
});
