export interface ContributionDay {
  date: string;
  contributionCount: number;
  color: string;
  weekday: number;
}

export interface ContributionWeek {
  contributionDays: ContributionDay[];
}

export function calculateAnalytics(
  weeks: ContributionWeek[],
  year: number
) {
  const days = weeks
    .flatMap((week) => week.contributionDays)
    .filter((day) => day.date.startsWith(`${year}-`))
    .sort((a, b) => a.date.localeCompare(b.date));

  let activeDays = 0;
  let longestStreak = 0;
  let streak = 0;
  let totalContributions = 0;
  let weekendContributions = 0;

  let busiestDay: ContributionDay | null = null;

  const monthlyContributions = Array<number>(12).fill(0);
  const weekdayContributions = Array<number>(7).fill(0);

  const months = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
  ];

  const weekdays = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday"
  ];

  for (const day of days) {
    const count = day.contributionCount;
    const month = Number(day.date.slice(5, 7)) - 1;

    totalContributions += count;

    monthlyContributions[month] += count;
    weekdayContributions[day.weekday] += count;

    if (day.weekday === 0 || day.weekday === 6) {
      weekendContributions += count;
    }

    if (count > 0) {
      activeDays++;
      streak++;

      longestStreak = Math.max(longestStreak, streak);

      if (!busiestDay || count > busiestDay.contributionCount) {
        busiestDay = day;
      }
    } else {
      streak = 0;
    }
  }

  const busiestMonthIndex = monthlyContributions.indexOf(
    Math.max(...monthlyContributions)
  );

  const busiestWeekdayIndex = weekdayContributions.indexOf(
    Math.max(...weekdayContributions)
  );

  return {
    totalContributions,
    activeDays,
    longestStreak,

    busiestDay: busiestDay
      ? {
          date: busiestDay.date,
          contributions: busiestDay.contributionCount,
        }
      : null,

    busiestMonth:
      totalContributions > 0
        ? months[busiestMonthIndex]
        : null,

    busiestWeekday:
      totalContributions > 0
        ? weekdays[busiestWeekdayIndex]
        : null,

    averagePerActiveDay:
      activeDays > 0
        ? Number((totalContributions / activeDays).toFixed(2))
        : 0,

    weekendPercentage:
      totalContributions > 0
        ? Number(
            ((weekendContributions / totalContributions) * 100)
              .toFixed(1)
          )
        : 0,

    monthlyContributions,
    weekdayContributions,
  };
}