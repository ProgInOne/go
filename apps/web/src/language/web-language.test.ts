import { EXERCISE_TYPE_IDS } from '@proginone/exercise-kit';
import { WEB_KIT_ROUTES } from '@proginone/web-kit/routes';
import { QueryClient } from '@tanstack/react-query';
import { createRouter } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';
import { routeTree } from '../routeTree.gen.ts';
import { GO_WEB_EXTENSIONS, TYPE_LABELS } from './web-language.ts';

describe('TYPE_LABELS', () => {
  it('names every exercise type, so no screen shows a raw id or "보관된 문제"', () => {
    expect(Object.keys(TYPE_LABELS).sort()).toEqual([...EXERCISE_TYPE_IDS].sort());
  });
});

describe('routes of the shared screens', () => {
  it('has every path web-kit links to, and the Go settings section', () => {
    const paths = Object.keys(
      createRouter({ routeTree, context: { queryClient: new QueryClient() } }).routesByPath,
    );
    const linked = [
      ...WEB_KIT_ROUTES,
      ...(GO_WEB_EXTENSIONS.navItems ?? []).map((s) => s.to),
      ...(GO_WEB_EXTENSIONS.settingsMenu ?? []).map((s) => s.to),
    ];
    expect(linked.filter((p) => !paths.includes(p))).toEqual([]);
  });
});
