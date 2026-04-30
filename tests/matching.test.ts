import { describe, expect, it } from 'vitest';
import { calculateMatch, enrichRoles, filterRoles, moveApplication } from '../src/lib/matching';
import { mockRoles, defaultProfile, mockApplications } from '../src/data/mockData';

describe('Internnet matching engine', () => {
  it('gives a high score when skills, role, location and preferences align', () => {
    const role = mockRoles.find((item) => item.id === 'role-data-oslo')!;
    const result = calculateMatch(defaultProfile, role);

    expect(result.score).toBeGreaterThanOrEqual(85);
    expect(result.metRequirements).toContain('Analytics fundamentals');
    expect(result.reasons.some((reason) => reason.includes('Oslo'))).toBe(true);
  });

  it('suggests concrete missing skills that can improve the score', () => {
    const role = mockRoles.find((item) => item.id === 'role-se-berlin')!;
    const result = calculateMatch(defaultProfile, role);

    expect(result.missingSkills).toContain('React');
    expect(result.improvementTips.join(' ')).toContain('React');
    expect(result.projectedScore).toBeGreaterThan(result.score);
  });

  it('filters by source, location, working model and query', () => {
    const enriched = enrichRoles(mockRoles, defaultProfile);
    const results = filterRoles(enriched, {
      query: 'venture',
      city: 'London',
      source: 'LinkedIn',
      roleType: 'Internship',
      workModel: 'Hybrid',
      sortBy: 'match',
    });

    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('Venture Analyst Intern');
  });

  it('moves applications between tracker states without dropping data', () => {
    const updated = moveApplication(mockApplications, 'app-1', 'interview');
    const moved = updated.find((item) => item.id === 'app-1');

    expect(moved?.status).toBe('interview');
    expect(moved?.roleId).toBe(mockApplications[0].roleId);
    expect(updated).toHaveLength(mockApplications.length);
  });
});
