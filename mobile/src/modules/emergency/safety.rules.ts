import type { SituationId } from './situations';

/**
 * Deterministic danger signs. They run on the device with no network or AI (ADR 0003).
 * Every pattern leans towards escalating: negated or unsure wording still counts, because a
 * needless 911 instruction is safer than a missing one. No match never means "safe".
 * The plain-language list in docs/SAFETY_RULES.md must change together with this file.
 */
export const signalIds = [
  'breathing',
  'unresponsive',
  'heart',
  'stroke',
  'seizure',
  'severe_injury',
  'fire',
  'gas',
  'carbon_monoxide',
  'electrical',
  'trapped',
  'water',
  'heat',
  'poisoning',
  'allergic_reaction',
  'violence',
  'childbirth',
  'medical_device',
  'asked_for_help',
  'medical_emergency',
] as const;

export type SignalId = (typeof signalIds)[number];

export interface Escalation {
  escalated: boolean;
  signals: readonly SignalId[];
}

export const noEscalation: Escalation = { escalated: false, signals: [] };

/** Patterns see lowercase words separated by single spaces, without apostrophes. */
const words = (list: string) => new RegExp(`\\b(?:${list})\\b`);

/** `first`, then `second`, with at most six words between them. */
const near = (first: string, second: string) =>
  new RegExp(`\\b(?:${first})(?: \\w+){0,6}? (?:${second})\\b`);

const cannot =
  'cant|cannot|can not|couldnt|wont|will not|doesnt|does not|isnt|is not|arent|not|unable to';
const powerLines = 'power ?lines?|electric(?:al)? lines?|wires?|cables?';
const indoors =
  'inside|indoors|garage|basement|kitchen|bedroom|living room|in (?:the|my|our) (?:house|home|apartment)';
const people =
  'he|hes|she|shes|they|baby|kid|child|son|daughter|mom|mother|dad|father|husband|wife|brother|sister|grandma|grandpa|friend|neighbor|roommate|man|woman|person|someone|somebody';
const fuelBurners = 'generator|charcoal|grill|camp stove|propane heater|car running|engine';
const water = 'water|flood|floods|flooded|flooding|floodwater';

/** A list inside a rule matches only when all of its patterns match, in any order. */
type Pattern = RegExp | readonly RegExp[];

const rules: readonly { signal: SignalId; patterns: readonly Pattern[] }[] = [
  {
    signal: 'breathing',
    patterns: [
      near(
        `${cannot}|stopped|stops|quit|barely|hardly|trouble|truble|difficulty|hard|struggling|problems`,
        'breath|breathe|breathes|breathing|breathin|breating|breething',
      ),
      words('choking|chokin|gasping|wheezing|wheezy|purple|suffocating|short(?:ness)? of breath|no pulse'),
      near('lips|face|skin', 'blue'),
      words('blue lips'),
      near(cannot, 'get air|getting air|swallow'),
    ],
  },
  {
    signal: 'unresponsive',
    patterns: [
      words('unconscious|unconcious|unconsious|unresponsive|comatose|fainted|collapsed'),
      words('(?:pass|passed|passing|black|blacked|knocked) out|slumped|lifeless'),
      near(cannot, 'open (?:his|her|their) eyes|wake|wakeup|waking|respond|responding|responsive'),
      words('hard to wake'),
      near(people, 'not moving|isnt moving|wont move|stopped moving'),
    ],
  },
  {
    signal: 'heart',
    patterns: [
      near(
        'chest|heart',
        'pain|pains|hurt|hurts|hurting|tight|tightness|pressure|attack|stopped|crushing|squeezing|heavy|heaviness|weird|funny|discomfort',
      ),
      near('pain|pains|pressure|tight|tightness|crushing', 'chest'),
      words('cardiac arrest'),
    ],
  },
  {
    signal: 'stroke',
    patterns: [
      words('stroke|slurred|slurring|slurs'),
      words('confused(?! (?:about|by|on|how|what|which))|disoriented|delirious|acting (?:strange|weird|funny|odd)'),
      near(cannot, 'making sense|make sense'),
      near('face|mouth|smile|arm|leg', 'droop|droops|drooping|droopy|numb|sagging|uneven|weird|strange|funny'),
      near(cannot, 'speak|talk|see'),
      near('numb|weak|weakness|paralyzed', 'one side|left side|right side'),
    ],
  },
  {
    signal: 'seizure',
    patterns: [
      words('seizures?|siezure|seizing|convuls\\w*'),
      near('shaking', 'stop|stopping|uncontrollably|all over|floor'),
      words('jerking|twitching'),
    ],
  },
  {
    signal: 'severe_injury',
    patterns: [
      words('bleed|bleeds|bleeding|blood|bloody|gushing|injured|injury|injuries|wound|wounded'),
      near('burn|burned|burnt|hurt|cut|cuts', 'bad|badly|severely|deep|off|open'),
      near('bad|badly|severe|severely|serious|seriously|deep|people are', 'hurt|burn|burned|cut'),
      near('broke|broken|fractured', 'arm|leg|hip|wrist|ankle|bone|bones|ribs?'),
      near('arm|leg|hip|wrist|ankle|bone|ribs?', 'broke|broken|fractured'),
      near('something|glass|metal|chemical', 'eyes?'),
      words('head injury|broken (?:neck|back|skull)|amputated|severed'),
      near('fell|fallen|falling', 'stairs|ladder|roof|balcony|window|head'),
      near('hit', 'head'),
      near(cannot, 'get up|stand up'),
    ],
  },
  {
    signal: 'fire',
    patterns: [
      words('fires?|wildfires?|flames?|smoke|smoky|smokey|burning|ablaze'),
      words('sparks|sparking|explosion|exploded|blew up'),
    ],
  },
  {
    signal: 'gas',
    patterns: [
      near('smells?|smelling|smelled|odor|leak|leaking|hissing|broken|ruptured', 'gas|propane'),
      near('gas|propane', 'smells?|odor|leak|leaks|leaking|hissing|broken|ruptured'),
      words('rotten eggs?|sulfur'),
    ],
  },
  {
    signal: 'carbon_monoxide',
    patterns: [
      words('monoxide|monoxyde|co2? (?:alarm|detector|poisoning)'),
      near(fuelBurners, `${indoors}|window|porch|carport`),
      [
        words('headaches?|dizzy|dizziness|nausea|nauseous|sick|drowsy|sleepy|vomiting|confused'),
        words('generator|furnace|heater|grill|garage|alarm|detector|everyone|everybody|all of us|whole family|both of us'),
      ],
    ],
  },
  {
    signal: 'electrical',
    patterns: [
      near(powerLines, 'down|downed|fallen|fell|hanging|snapped|touching|on the ground'),
      near('down|downed|fallen|live|touched|hanging|snapped', powerLines),
      words('electrocuted|electrocution|electric(?:al)? shock|got shocked|live wires?'),
      near(water, 'outlet|electrical|electric|breaker'),
    ],
  },
  {
    signal: 'trapped',
    patterns: [
      words('trapped|pinned|buried|crushed|no way out|stuck (?:under|inside|in)'),
      near(cannot, 'get out|escape'),
      near(
        'roof|ceiling|building|house|wall|floor|tree',
        'collapsed|collapsing|caved in|caving in|fell on|falling down|torn off|crashed|crashing',
      ),
      near('see|saw|hear|hit by', 'tornado'),
      near('tornado', 'warning|here|coming|on the ground|hit|touched down'),
      near('window|windows|roof', 'blew|blown|shattered'),
      words('funnel cloud'),
    ],
  },
  {
    signal: 'water',
    patterns: [
      words('drown|drowned|drowning|underwater|under water|swept away|washed (?:out|away)|submerged'),
      near(water, 'rising|fast|quick|quickly|pouring in|waist|chest|neck'),
      near(water, '(?:in|inside|entering) (?:the|my|our) (?:car|truck|van|vehicle)'),
      near('car|truck|van|vehicle', `${water}|floating|sinking`),
      near('stuck|stranded', `${water}|creek|river`),
      near('fell|fallen', 'creek|river|lake|pond|pool|water'),
      near('creek|river|stream', 'stuck|stranded|over the road|in the road|in the house'),
      words('(?:on|onto) (?:the|my|our) roof'),
    ],
  },
  {
    signal: 'heat',
    patterns: [
      words('heat ?stroke|hot (?:car|truck|van)|burning up'),
      [
        words('hot|heat|sun|outside|overheated|temperature|fever'),
        words('confused|confusion|delirious|disoriented|not sweating|stopped sweating|vomiting'),
      ],
    ],
  },
  {
    signal: 'poisoning',
    patterns: [
      words('overdos\\w*|poison|poisoned|poisoning|swallowed|took too (?:many|much)|whole bottle|bottle of pills'),
      near(
        'ate|eaten|drank|drinking',
        'medicine|medication|pills?|bleach|cleaner|chemicals?|detergent|antifreeze|battery|batteries',
      ),
    ],
  },
  {
    signal: 'allergic_reaction',
    patterns: [
      words('anaphyla\\w*|allergic reaction|epi ?pen|hives'),
      near('throat|tongue|face|lips', 'swell|swells|swelling|swollen|puffy|closing'),
    ],
  },
  {
    signal: 'violence',
    patterns: [
      words('suicide|suicidal|(?:kill|hurt|harm)(?:ing)? (?:\\w*self|somebody|someone|me)|end my life|want to die|(?:dont|do not) want to (?:live|be alive)'),
      words('gun|gunshots?|shooter|shooting|shot|stabbed|stabbing|knife|shots|hostage|intruder'),
      near('man|men|someone|somebody|stranger|people', 'get in|get inside|break in'),
      near('hitting|beating|threatening|choking', 'me|her|him|us'),
      words('attacked|attacking|assaulted|raped|breaking in|broke in|kill me'),
    ],
  },
  {
    signal: 'childbirth',
    patterns: [words('in labor|giving birth|water broke|baby is (?:coming|on the way)|contractions')],
  },
  {
    signal: 'medical_device',
    patterns: [
      words('ventilator|life support|nebulizer|dialysis|oxygen (?:machine|tank|concentrator)'),
      near('insulin', 'out|gone|empty'),
      near('out of', 'insulin|oxygen'),
    ],
  },
  {
    signal: 'asked_for_help',
    patterns: [
      words('911|ambulance|paramedics?|help me|send help|(?:please|somebody|someone) help|need help (?:now|fast)|save (?:me|us)|dying|life or death|hurry'),
      words('(?:its|this is|it is|have|medical) (?:an )?emergency'),
      near('hes|shes|he|she|someone|person', 'dead'),
    ],
  },
];

function normalize(text: string): string {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f\u00ad\u200b-\u200f\u2060\ufeff'’‘`]/g, '')
    .replace(/([a-z])\1{2,}/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function evaluateDescription(text: string): Escalation {
  const normalized = normalize(text);
  const matches = (pattern: Pattern) =>
    pattern instanceof RegExp
      ? pattern.test(normalized)
      : pattern.every((part) => part.test(normalized));
  const signals = rules
    .filter(({ patterns }) => patterns.some(matches))
    .map(({ signal }) => signal);
  return signals.length > 0 ? { escalated: true, signals } : noEscalation;
}

const situationSignals: Partial<Record<SituationId, SignalId>> = {
  kitchen_fire: 'fire',
  other_fire: 'fire',
  carbon_monoxide: 'carbon_monoxide',
  gas_leak: 'gas',
  medical_emergency: 'medical_emergency',
};

/** Escalation for a situation chosen from the picker. */
export function escalateSituation(id: SituationId): Escalation {
  const signal = situationSignals[id];
  return signal ? { escalated: true, signals: [signal] } : noEscalation;
}

/** Combines two results. Later information can add signals but never removes any. */
export function raiseEscalation(current: Escalation, next: Escalation): Escalation {
  return {
    escalated: current.escalated || next.escalated,
    signals: [...new Set([...current.signals, ...next.signals])],
  };
}
