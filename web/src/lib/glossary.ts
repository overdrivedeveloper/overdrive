// Glossary and FAQ content. Words: gears, daily toll, the Governor, exit reserve, backers. Plain, no promises.
export type Entry = {id: string; term: string; body: string};

export const GLOSSARY: readonly Entry[] = [
  {id: 'gear', term: 'Gear', body: 'A fully paid ERC-20 token whose value follows a market price raised to a power. Cruise and Sport are live. Race, Eco and Reverse: Coming soon.'},
  {id: 'daily-toll', term: 'Daily toll', body: 'The cost of holding a gear, taken each day by adjusting the token value. Your token balance stays the same.'},
  {id: 'governor', term: 'The Governor', body: 'The part of Overdrive that watches risk, sets limits and keeps the exit reserve funded.'},
  {id: 'exit-reserve', term: 'Exit reserve', body: 'A pool the Governor keeps to pay sellers. It has a floor. The Governor page shows how full it is.'},
  {id: 'backers', term: 'Backers', body: 'People who take the other side of geared tokens by posting collateral. Backers can be liquidated. Holders cannot.'},
  {id: 'power', term: 'Power', body: 'The exponent a gear applies to the market price. Sport is 2, so a 10% rise gives about +21%, before toll and costs.'},
  {id: 'spread', term: 'Spread', body: 'The gap between the buy and sell price. It can widen outside market hours.'},
];

export type Faq = {id: string; question: string; answer: string; see: string[]};

export const FAQ: readonly Faq[] = [
  {id: 'liquidation', question: 'Why are holders never liquidated?',
   answer: 'A gear is fully paid. You buy the token with your own money and nothing was borrowed against it, so there is no loan to call and no margin level to fall below. The cost of holding is the daily toll, which comes out of the token value a little at a time. The value can fall a long way if the market falls, but it is never forced to close at a bad moment.',
   see: ['gear', 'daily-toll']},
  {id: 'zero', question: 'Can a gear fall to zero?',
   answer: 'It can fall toward zero if its market falls far enough. It never goes below zero.', see: ['gear', 'power']},
  {id: 'who-liquidated', question: 'Who can be liquidated?',
   answer: 'Backers can, because they post collateral. Holders cannot.', see: ['backers']},
  {id: 'exit', question: 'What pays me when I sell?',
   answer: 'Sells are paid from the exit reserve that the Governor keeps. If the reserve is below its floor, sells may be queued until it recovers.', see: ['exit-reserve', 'governor']},
];
