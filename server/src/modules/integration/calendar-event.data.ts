export class CalendarEventData {
  constructor(
    readonly title: string,
    readonly description: string | null,
    readonly startsAt: Date,
    readonly endsAt: Date,
    readonly timezone: string | null = null,
    readonly location: string | null = null,
    readonly attendees: string[] = [],
    readonly meta: Record<string, unknown> | null = null,
  ) {}

  toArray(): Record<string, unknown> {
    return {
      title: this.title,
      description: this.description,
      starts_at: this.startsAt,
      ends_at: this.endsAt,
      timezone: this.timezone,
      location: this.location,
      attendees: this.attendees,
      meta: this.meta,
    };
  }
}
