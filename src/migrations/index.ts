import * as migration_20261217_075402_channels from './20261217_075402_channels';
import * as migration_20261217_090146 from './20261217_090146';

export const migrations = [
  {
    up: migration_20261217_075402_channels.up,
    down: migration_20261217_075402_channels.down,
    name: '20261217_075402_channels',
  },
  {
    up: migration_20261217_090146.up,
    down: migration_20261217_090146.down,
    name: '20261217_090146'
  },
];
