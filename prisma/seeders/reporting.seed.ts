import { fakerFR as faker } from "@faker-js/faker";

import { endOfMonthUtcFromMonth } from "@/app/utils/date.util";
import { getNow } from "@/app/utils/now.util";
import { Prisma } from "@/generated/prisma/client";

const SUPPORT_MONTHS_COUNT = 12;

const fakeNote = (): number =>
  faker.number.float({ min: 5, max: 10, fractionDigits: 1 });

export const getFakeGlobalIndicators =
  (): Prisma.GlobalIndicatorsCreateInput => ({
    budget_annuel: faker.number.int({ min: 300, max: 800 }) * 1000,
    note_prise_en_main: fakeNote(),
    note_clarte_infos: fakeNote(),
    note_facilite_utilisation: fakeNote(),
    note_robustesse_tech: fakeNote(),
    note_remplacement_excel: fakeNote(),
    note_gain_temps: fakeNote(),
    note_amelioration_pilotage: null,
  });

export const getFakeMonthlySupportContacts =
  (): Prisma.MonthlySupportContactCreateManyInput[] => {
    const now = getNow();

    return Array.from({ length: SUPPORT_MONTHS_COUNT }, (_, index) => {
      const month = endOfMonthUtcFromMonth(
        now.getUTCFullYear(),
        now.getUTCMonth() - index
      );
      const isLastClosedMonth = index === 0;

      return {
        month,
        phone_calls_count: isLastClosedMonth
          ? null
          : faker.number.int({ min: 0, max: 15 }),
        emails_count: isLastClosedMonth
          ? null
          : faker.number.int({ min: 0, max: 40 }),
        notes: isLastClosedMonth
          ? null
          : (faker.helpers.maybe(() => faker.lorem.sentence(), {
              probability: 0.3,
            }) ?? null),
      };
    });
  };
