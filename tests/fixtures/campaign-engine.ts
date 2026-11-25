import { GameEngine } from '../../src/game/engine';
import type { EngineSnapshot } from '../../src/game/engine';

export class CampaignEngine extends GameEngine {
  constructor(snapshot?: EngineSnapshot) {
    super(snapshot, 'campaign');
  }
}
