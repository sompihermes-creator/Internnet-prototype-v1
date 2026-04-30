import { describe, expect, it } from 'vitest';
import { defaultProfile, mockRoles } from '../src/data/mockData';
import { normalizeImportedJob, normalizeImportedJobsToRoles, isSafeJobSource } from '../src/lib/jobImport/normalize';
import type { ImportedJobAd } from '../src/lib/jobImport/types';
import { searchRoleAds } from '../src/lib/coach';

const importedInternship: ImportedJobAd = {
  id: 'greenhouse-roblox-123',
  title: '[2026] Product Manager Intern',
  company: 'Roblox',
  location: 'Oslo, Norway',
  source: 'Greenhouse',
  sourceKind: 'greenhouse',
  sourceUrl: 'https://boards.greenhouse.io/roblox/jobs/123',
  description: 'Work with user research, analytics, product thinking, presentation and cross-functional teams.',
  requirements: ['Product thinking', 'User research', 'Analytics', 'Presentation'],
  keywords: ['Product', 'User research', 'Analytics', 'Presentation'],
  roleType: 'Internship',
  importedAt: '2026-04-29T20:00:00.000Z',
};

describe('safe ATS job import normalization', () => {
  it('only treats structured public ATS and manual sources as safe', () => {
    expect(isSafeJobSource('greenhouse')).toBe(true);
    expect(isSafeJobSource('lever')).toBe(true);
    expect(isSafeJobSource('manual')).toBe(true);
    expect(isSafeJobSource('linkedin')).toBe(false);
    expect(isSafeJobSource('finn-scrape')).toBe(false);
  });

  it('normalizes an imported ATS job into the app Role shape', () => {
    const role = normalizeImportedJob(importedInternship);

    expect(role.id).toBe(importedInternship.id);
    expect(role.title).toBe('[2026] Product Manager Intern');
    expect(role.companyId).toBe('roblox');
    expect(role.city).toBe('Oslo');
    expect(role.country).toBe('Norway');
    expect(role.type).toBe('Internship');
    expect(role.source).toBe('Greenhouse');
    expect(role.sourceKind).toBe('greenhouse');
    expect(role.isImported).toBe(true);
    expect(role.companyName).toBe('Roblox');
    expect(role.fullDescription).toContain('Work with user research');
    expect(normalizeImportedJob({ ...importedInternship, description: '&lt;p&gt;Readable &amp; useful&lt;/p&gt;' }).fullDescription).toBe('Readable & useful');
    expect(role.externalUrl).toBe(importedInternship.sourceUrl);
    expect(role.requiredSkills).toEqual(expect.arrayContaining(['User research', 'Presentation']));
  });

  it('deduplicates and keeps imported jobs searchable in the existing job hub ranking', () => {
    const roles = normalizeImportedJobsToRoles([
      importedInternship,
      { ...importedInternship, id: 'duplicate-id' },
    ]);

    expect(roles).toHaveLength(1);
    const results = searchRoleAds('product oslo internship roblox', roles, defaultProfile);
    expect(results[0].role.title).toContain('Product Manager Intern');
    expect(results[0].sourceUrl).toMatch(/^https:\/\//);
  });

  it('prioritizes company-specific ATS matches above generic prototype roles', () => {
    const [robloxRole] = normalizeImportedJobsToRoles([importedInternship]);
    const results = searchRoleAds('roblox intern', [...mockRoles, robloxRole], defaultProfile);

    expect(results[0].role.companyId).toBe('roblox');
  });
});
