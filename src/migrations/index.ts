import * as migration_20261217_075402_channels from "./20261217_075402_channels";
import * as migration_20261217_090146 from "./20261217_090146";
import * as migration_20261217_092741 from "./20261217_092741";
import * as migration_20261217_101151 from "./20261217_101151";
import * as migration_20261217_103226 from "./20261217_103226";
import * as migration_20261217_112915 from "./20261217_112915";

import * as watcherNonces from "./20261217_230000_watcher_nonces";

import * as watcherNonceRels from "./20261217_235900_watcher_nonce_rels";

import * as watcherEvents from "./20261218_010000_watcher_events";

import * as watcherReconciliationStatus from "./20261218_120000_watcher_reconciliation_status";

import * as videoVersionRevisionUniqueness from "./20261218_180000_video_version_revision_uniqueness";

import * as episodeProductionStage from "./20261218_190000_episode_production_stage";

import * as publishingUploadedStatus from "./20261218_200000_publishing_uploaded_status";

import * as episodeVersionProductionStage from "./20261218_210000_episode_version_production_stage";

export const migrations = [
  {
    up: migration_20261217_075402_channels.up,
    down: migration_20261217_075402_channels.down,
    name: "20261217_075402_channels",
  },
  {
    up: migration_20261217_090146.up,
    down: migration_20261217_090146.down,
    name: "20261217_090146",
  },
  {
    up: migration_20261217_092741.up,
    down: migration_20261217_092741.down,
    name: "20261217_092741",
  },
  {
    up: migration_20261217_101151.up,
    down: migration_20261217_101151.down,
    name: "20261217_101151",
  },
  {
    up: migration_20261217_103226.up,
    down: migration_20261217_103226.down,
    name: "20261217_103226",
  },
  {
    up: migration_20261217_112915.up,
    down: migration_20261217_112915.down,
    name: "20261217_112915",
  },
  {
    up: watcherNonces.up,
    down: watcherNonces.down,
    name: "20261217_230000_watcher_nonces",
  },
  {
    up: watcherNonceRels.up,
    down: watcherNonceRels.down,
    name: "20261217_235900_watcher_nonce_rels",
  },
  {
    up: watcherEvents.up,
    down: watcherEvents.down,
    name: "20261218_010000_watcher_events",
  },
  {
    up: watcherReconciliationStatus.up,
    down: watcherReconciliationStatus.down,
    name: "20261218_120000_watcher_reconciliation_status",
  },
  {
    up: videoVersionRevisionUniqueness.up,
    down: videoVersionRevisionUniqueness.down,
    name: "20261218_180000_video_version_revision_uniqueness",
  },
  {
    up: episodeProductionStage.up,
    down: episodeProductionStage.down,
    name: "20261218_190000_episode_production_stage",
  },
  {
    up: publishingUploadedStatus.up,
    down: publishingUploadedStatus.down,
    name: "20261218_200000_publishing_uploaded_status",
  },
  {
    up: episodeVersionProductionStage.up,
    down: episodeVersionProductionStage.down,
    name: "20261218_210000_episode_version_production_stage",
  },
];
