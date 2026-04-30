import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const source = readFileSync('src/App.tsx', 'utf8');

describe('Intern’net chat-first prototype', () => {
  it('keeps the first page as the value proposition and moves into a chat workspace', () => {
    expect(source).toContain("type Mode = 'welcome' | 'workspace'");
    expect(source).toContain('Answer a few questions. Let the agent research');
    expect(source).toContain('function Welcome');
    expect(source).toContain('function Workspace');
  });

  it('centers the product on chat plus the right-side job and CV hub', () => {
    expect(source).toContain('function ChatPane');
    expect(source).toContain('function JobHub');
    expect(source).toContain('Last opp CV');
    expect(source).toContain('AI-research fra chatten');
    expect(source).toContain('researchJobsWithCodex');
    expect(source).toContain('chat controls job hub');
    expect(source).toContain('buildChatJobSearch');
    expect(source).toContain('CV changes');
    expect(source).toContain('createOptimizationPlan');
    expect(source).toContain('searchRoleAds');
  });
});
