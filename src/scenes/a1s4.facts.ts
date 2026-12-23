/**
 * I-4, the facts of this place (g.mark): fist (he has opened his hand), lifted (she has shown 力), heavy (the plough did not move), strong (力 is worn),
 * ploughed, family (he holds the wall now), water (the tub lies two metres short), dear (好), hugs (the way round the pond is free).
 * Kept at hand: asked many times a frame, and asking the store builds a key every time.
 */
export const FACTS = ['fist', 'lifted', 'heavy', 'strong', 'ploughed', 'family', 'water', 'dear', 'hugs'] as const;
export type Fact = (typeof FACTS)[number];
export const is = Object.fromEntries(FACTS.map((f) => [f, false])) as Record<Fact, boolean>;
