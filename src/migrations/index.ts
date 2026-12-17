import * as migration_20261217_075402_channels from './20261217_075402_channels';

export const migrations = [
  {
    up: migration_20261217_075402_channels.up,
    down: migration_20261217_075402_channels.down,
    name: '20261217_075402_channels'
  },
];
