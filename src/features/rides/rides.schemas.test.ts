import { postRideSchema } from './rides.schemas';

const inTwoHours = () => new Date(Date.now() + 2 * 60 * 60 * 1000);
// The form fills day and time separately; passing the same instant for both is one moment.
const at = (d: Date) => ({ day: d, time: d });
const base = () => ({
  direction: 'to_airport' as const,
  ...at(inTwoHours()),
  seatsMax: 4,
  meetSpot: 'Sixth market',
  notes: '',
  estTotalCostCents: '48',
});

const messages = (input: unknown) =>
  postRideSchema.safeParse(input).error?.issues.map((i) => i.message) ?? [];

describe('postRideSchema', () => {
  it('accepts a complete ride and drops blank notes', () => {
    const r = postRideSchema.parse(base());
    expect(r.notes).toBeUndefined();
    expect(r.departAt).toBeInstanceOf(Date);
  });
  it('starts empty: date and time are each required, and both errors show together', () => {
    expect(messages({ ...base(), day: null, time: null })).toEqual(
      expect.arrayContaining(['Pick a date.', 'Pick a time.']),
    );
  });
  it('requires a meet spot and a fare, but not notes', () => {
    expect(messages({ ...base(), meetSpot: '  ', estTotalCostCents: '' })).toEqual(
      expect.arrayContaining(['Add a meet spot.', 'Add an estimated fare.']),
    );
  });
  it('rejects a time in the past or under 30 minutes out', () => {
    expect(postRideSchema.safeParse({ ...base(), ...at(new Date(Date.now() - 60_000)) }).success).toBe(false);
    expect(postRideSchema.safeParse({ ...base(), ...at(new Date(Date.now() + 10 * 60_000)) }).success).toBe(
      false,
    );
  });
  it('rejects more than 90 days out', () => {
    expect(postRideSchema.safeParse({ ...base(), ...at(new Date(Date.now() + 91 * 86_400_000)) }).success).toBe(
      false,
    );
  });
  it('keeps seats between 2 and 6', () => {
    expect(postRideSchema.safeParse({ ...base(), seatsMax: 1 }).success).toBe(false);
    expect(postRideSchema.safeParse({ ...base(), seatsMax: 7 }).success).toBe(false);
  });
  it('turns a typed fare into cents', () => {
    expect(postRideSchema.parse({ ...base(), estTotalCostCents: '$48.50' }).estTotalCostCents).toBe(4850);
    expect(postRideSchema.safeParse({ ...base(), estTotalCostCents: '600' }).success).toBe(false);
    expect(postRideSchema.safeParse({ ...base(), estTotalCostCents: 'lots' }).success).toBe(false);
  });
  it('trims the meet spot and caps notes', () => {
    expect(postRideSchema.parse({ ...base(), meetSpot: '  Sixth market ' }).meetSpot).toBe('Sixth market');
    expect(postRideSchema.safeParse({ ...base(), notes: 'x'.repeat(281) }).success).toBe(false);
  });
});
