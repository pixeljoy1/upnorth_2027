import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const day = z.object({
  title: z.string(),
  altitude: z.number().nullable(),
  effort: z.string().nullable(),
  text: z.string(),
});

const journeys = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/journeys' }),
  schema: z.object({
    name: z.string(),
    shortName: z.string().optional(),
    activity: z.enum(['treks', 'cycling', 'climbing', 'jeep']),
    order: z.number(),
    feature: z.boolean(),
    region: z.string(),
    summary: z.string(),
    intro: z.string(),
    /** Values printed in the 2027 brochure. The site must show these unless UpNorth changes both. */
    facts: z.object({
      days: z.string(),
      altitude: z.number(),
      altitudePrefix: z.string().optional(),
      grade: z.string().nullable(),
      gradeLevel: z.number().min(1).max(4).nullable(),
      season: z.object({ label: z.string(), months: z.array(z.boolean()).length(12), note: z.string().optional() }),
      longestDay: z.string().nullable(),
      skill: z.string().nullable(),
    }),
    photo: z.string().nullable(),
    /** Name of a file in public/terrain, for journeys with a 3D route. */
    terrain: z.string().optional(),
    /** Cards of a long road or a climb: which days, their own words if several days share a card, and the stops the line passes. */
    story: z.array(z.object({ days: z.array(z.number()).min(1).max(2), title: z.string().optional(), text: z.string().optional(), path: z.string() })).optional(),
    stops: z.array(z.string()).optional(),
    itinerary: z.object({
      /** confirmed: signed off by UpNorth. Everything else shows a "to be confirmed" label. */
      status: z.enum(['confirmed', 'website', 'suggested', 'missing']),
      note: z.string(),
      dayWord: z.string(),
      days: z.array(day),
    }),
    profile: z.object({
      unit: z.enum(['km', 'none']),
      exact: z.boolean(),
      points: z.array(z.object({ label: z.string(), at: z.number(), altitude: z.number(), pass: z.boolean().optional() })),
    }),
    /** What the current website says, kept so that differences can be settled. Never shown. */
    currentWebsite: z.object({ days: z.string(), altitude: z.number(), season: z.string(), grade: z.string().nullable() }).nullable(),
    oldAddresses: z.array(z.string()),
  }),
});

export const collections = { journeys };
