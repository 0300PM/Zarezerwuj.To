import { InvalidTimeRangeException } from '../errors/booking.exceptions';

export class TimeRange {
  private constructor(
    private readonly startDate: Date,
    private readonly endDate: Date,
  ) {
    if (startDate.getTime() >= endDate.getTime()) {
      throw InvalidTimeRangeException.invalidRange();
    }
  }

  static from(start: Date | string, end: Date | string): TimeRange {
    return new TimeRange(TimeRange.parse(start), TimeRange.parse(end));
  }

  static parse(value: Date | string): Date {
    if (value instanceof Date) {
      return new Date(value.getTime());
    }

    const normalized = value.includes('T') ? value : value.replace(' ', 'T');

    return new Date(normalized);
  }

  start(): Date {
    return new Date(this.startDate.getTime());
  }

  end(): Date {
    return new Date(this.endDate.getTime());
  }

  overlaps(other: TimeRange): boolean {
    return this.startDate.getTime() < other.end().getTime() && this.endDate.getTime() > other.start().getTime();
  }

  contains(other: TimeRange): boolean {
    return this.startDate.getTime() <= other.start().getTime() && this.endDate.getTime() >= other.end().getTime();
  }

  containsPoint(point: Date | string): boolean {
    const value = TimeRange.parse(point).getTime();

    return value >= this.startDate.getTime() && value < this.endDate.getTime();
  }

  durationInMinutes(): number {
    return Math.round((this.endDate.getTime() - this.startDate.getTime()) / 60000);
  }

  equals(other: TimeRange): boolean {
    return (
      this.startDate.getTime() === other.start().getTime() && this.endDate.getTime() === other.end().getTime()
    );
  }

  toArray(): { start: string; end: string } {
    return {
      start: formatDateTime(this.startDate),
      end: formatDateTime(this.endDate),
    };
  }
}

export function formatDateTime(value: Date): string {
  const year = value.getFullYear();
  const month = pad(value.getMonth() + 1);
  const day = pad(value.getDate());
  const hours = pad(value.getHours());
  const minutes = pad(value.getMinutes());
  const seconds = pad(value.getSeconds());

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

export function formatTime(value: Date): string {
  return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}
