#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/bd22ad7b06eaf541723e1cdea3f66caaf0e8588bac9cf0c04dab6ed16bb84c9a/contract';
import endContract from '../../snapshots/bd22ad7b06eaf541723e1cdea3f66caaf0e8588bac9cf0c04dab6ed16bb84c9a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/cf893bfaabf4bef5e3a3a2a386208c2ab23ef95675d562881dabd76e6a4f3e24/contract';
import startContract from '../../snapshots/cf893bfaabf4bef5e3a3a2a386208c2ab23ef95675d562881dabd76e6a4f3e24/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'user_tracks',
        column: col('youtube_id_user_set', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
