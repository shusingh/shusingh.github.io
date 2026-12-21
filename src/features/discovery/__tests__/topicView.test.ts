import { describe, expect, it } from 'vitest';

import { topicList, topicMembers } from '@/catalog/catalog';

import { groupByKind, kindCounts, parseTopicType } from '../topicView';

describe('topic collections', () => {
  it('accepts only content types as a filter', () => {
    expect(parseTopicType('work')).toBe('work');
    expect(parseTopicType('writing')).toBe('writing');
    expect(parseTopicType('essays')).toBe('');
    expect(parseTopicType(null)).toBe('');
  });

  it('groups every member exactly once', () => {
    for (const t of topicList) {
      const members = topicMembers(t.slug);
      const g = groupByKind(members);
      expect(g.work.length + g.projects.length + g.writing.length, t.slug).toBe(members.length);
      expect(members.length, `${t.slug} has members`).toBeGreaterThan(0);
    }
  });

  it('counts per type in running text', () => {
    expect(kindCounts('retrieval-systems')).toMatch(/^1 case study · \d+ projects · \d+ essays$/);
    expect(kindCounts('developer-tooling')).not.toMatch(/case stud/);
  });
});
