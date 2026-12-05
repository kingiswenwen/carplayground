import {expect, type Page} from '@playwright/test';
import {applyCommand, routes, startScenario, type Command, type Scenario, type Snapshot} from '../../src/game/v2/rules';
import {getMission} from '../../src/game/v2/missions';
import {storyWorkshopScenario, type StoryPlay} from '../../src/game/v2/story-workshop';
import {findSolution} from '../town-workshop-solver';

export async function playCommand(page: Page, scenario: Scenario, state: Snapshot, command: Command) {
  const vehicle = scenario.vehicles.find(item => item.id === command.vehicle)!;
  const board = page.locator('.workshop-board');
  const actor = board.getByRole('button', {name: vehicle.title, exact: true});
  if (!scenario.experiment && await actor.getAttribute('aria-pressed') !== 'true') await actor.click();
  switch (command.kind) {
    case 'drive': {
      if (scenario.testTrack) {
        await page.getByRole('button', {name: '试跑', exact: true}).click();
        break;
      }
      const destination = command.path.stops.at(-1)!;
      const stop = scenario.stops.find(item => item.id === destination)!;
      await board.getByRole('button', {name: stop.title, exact: true}).click();
      if (routes(scenario, state.cars[vehicle.id], destination).length > 1) {
        await page.locator(`.workshop-actions [data-route="${command.path.roads.join('/')}"]`).click();
      }
      break;
    }
    case 'choose': {
      const control = scenario.controls!.find(item => item.id === command.control)!;
      const option = control.options.find(item => item.id === command.choice)!;
      await page.getByRole('group', {name: control.title, exact: true}).getByRole('button', {name: option.title, exact: true}).click();
      break;
    }
    case 'test':
      await page.getByRole('button', {name: scenario.experiment?.lamp ? '打开车灯试一试' : '放开小车', exact: true}).click();
      break;
    case 'tow':
      await page.getByRole('button', {name: '帮爱车脱困', exact: true}).click();
      break;
    case 'load':
    case 'unload': {
      const cargo = scenario.cargo!.find(item => item.id === command.cargo)!;
      const label = cargo.passenger ? `请${cargo.title}${command.kind === 'load' ? '上' : '下'}车` : (command.kind === 'load' ? '装上' : '卸下') + cargo.title;
      await page.getByRole('button', {name: label, exact: true}).click();
      break;
    }
  }
}

export async function solveMission(page: Page, missionId: string, storyPlay?: StoryPlay) {
  const scenario = storyWorkshopScenario(getMission(missionId)!.scenarios[0], storyPlay);
  let state = startScenario(scenario);
  for (const command of findSolution(scenario)!.commands) {
    await playCommand(page, scenario, state, command);
    state = applyCommand(scenario, state, command).state;
  }
  await expect(page.locator('.workshop-finish')).toBeVisible();
}

export async function followStoryGuide(page: Page) {
  const guide = page.getByRole('region', {name: '下一步'});
  const next = guide.getByRole('link', {name: '继续故事', exact: true});
  for (let i = 0; i < 22; i++) {
    const action = guide.locator('button[data-story-action]:not(:disabled)');
    await expect(action.first().or(next)).toBeVisible();
    if (await next.isVisible()) return;
    const suggested = action.filter({visible: true}).and(guide.locator('[data-emphasized="true"]')).first();
    await (await suggested.isVisible() ? suggested : action.first()).click();
  }
  await expect(next).toBeVisible();
}
