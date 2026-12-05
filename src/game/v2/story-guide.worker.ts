import {nextStoryCommand} from './workshop-planner';
import type {Scenario, Snapshot} from './rules';

self.onmessage = ({data}: MessageEvent<{request: number; scenario: Scenario; snapshot: Snapshot; driver?: string}>) => {
  const {request, scenario, snapshot, driver} = data;
  self.postMessage({request, command: nextStoryCommand(scenario, snapshot, driver)});
};
