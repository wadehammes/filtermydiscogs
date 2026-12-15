import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { AdminPulse, AdminPulseEvent } from "src/types/dashboard.types";

type AdminPulseFactoryOptions = Record<string, never>;

const defaultEvent = (): AdminPulseEvent => ({
  id: "signup:1:2026-01-01T00:00:00.000Z",
  kind: "signup",
  occurredAt: "2026-01-01T12:00:00.000Z",
  username: "djwade",
  userId: 1,
});

class AdminPulseFactory extends BaseFactory<
  AdminPulse,
  AdminPulseFactoryOptions,
  unknown,
  Partial<AdminPulse>
> {
  public build(
    attributes?: Partial<AdminPulse>,
    _options?: AdminPulseFactoryOptions,
  ): AdminPulse {
    return mergeFactoryAttributes(
      {
        generatedAt: "2026-01-01T12:00:00.000Z",
        windows: {
          onlineNow: 3,
          openedToday: 12,
          signupsToday: 2,
          newCratesToday: 4,
          playbackUsersLastHour: 5,
        },
        events: [defaultEvent()],
      },
      attributes,
    );
  }

  public routeDefaults(): AdminPulse {
    return this.build();
  }
}

export const adminPulseFactory = new AdminPulseFactory();
