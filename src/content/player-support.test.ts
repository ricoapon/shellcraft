import { expect, it } from 'vitest';
import { worldWelcomeMessage } from './player-support';
import { missions } from './missions';
import { guideSections } from './guide';
it('introduces walking and preserves the archived campaign prerequisites', () => {
  expect(worldWelcomeMessage().join()).toContain('walk up');
  expect(guideSections.find((section) => section.id === 'recovery')?.text).toContain('never saved');
  for (const mission of missions)
    if (mission.prerequisite)
      expect(missions.some((m) => m.id === mission.prerequisite)).toBe(true);
});
