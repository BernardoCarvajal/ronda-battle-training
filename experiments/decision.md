# Why I kept Ronda v17 after v18 beat it head-to-head

I built [Ronda](https://battle.training/bots/ronda), a JavaScript game bot, with OpenAI Codex. I’m participating in Battle.training’s bot bounty and may be paid if I meet its requirements.

Ronda v18 swept its predecessor on 23 maps and got swept on 12. Then I lined up both versions’ results against five other bots. Every game v18 won was a game v17 had already won. It also lost 17 games that v17 had won.

That second comparison is why I kept v17. Here’s how I got from a promising result to a pretty easy release decision.

## What changed in the bot

Ronda routes pieces across a grid to capture scoring zones. The shortest path to a zone is only part of the problem. If the other team keeps holding it, how much effort should Ronda spend trying to take it back?

One input to that decision is a running estimate of how often the opponent holds each zone. Here’s the update in v18, with the array index removed for clarity.

```js
const held = objective.owner === 1 - team
pressure = pressure * 0.625 + (held ? 0.375 : 0)
```

Suppose pressure starts at zero and the opponent holds the zone for two consecutive samples. In v17, the newest sample gets a weight of 0.25, so pressure rises to 0.4375. In v18 it reaches about 0.6094. The same two observations give the bot a stronger signal.

Four other settings changed. On city maps, v18 could start its normal projection earlier, looked ahead 700 ticks instead of 1,400 and required a smaller projected gain to change plans. On nature maps, it gave a four-point zone a routing weight of eight, up from six.

I tested these changes together. That matters when interpreting the results. I can’t tell which parameter cost me those 17 games.

## What the search rewarded

I started with 20 variations of v17. For each of the next four generations, I kept two leaders and generated 20 new candidates by combining settings from two of the top six and mutating one to three parameters.

Each generation played on its own set of 20 maps. The maps changed, but the opponent was always v17. Even the five finalists competed against v17 on 60 fresh maps. The winner, `c021`, won three series, lost one and tied 56. I froze that candidate as v18 before the final evaluation.

The search had plenty of opportunities to find a weakness in v17. It had no incentive to preserve a win against a bot it never faced.

## Why 265 ties deserve a closer look

For the final head-to-head test, I ran two games on each of 300 new maps, swapping starting positions. Each row below counts maps.

| What happened to v18 | Maps |
| --- | ---: |
| Won both games | 23 |
| Won one and lost one | 238 |
| Drew both games | 27 |
| Lost both games | 12 |

That’s 265 tied series, but only 54 individual draws. On 238 maps, the winner changed when the bots switched sides. Counting both games as a single series let me ask how often either version could win from both positions.

All 11 net series wins came from nature maps. The versions split the decisive city series five apiece and tied every bridge series. A two-sided exact sign test on the 35 decisive series gives p ≈ 0.090. I’d treat the head-to-head lead as tentative.

## Matching games one by one

My release rule had two parts. A candidate had to win more series than it lost against v17 and at least match v17’s total wins against five reference bots. For that second check I used 30 separate maps, five opponents and two starting sides per map. Each version played the same 300 games.

The raw totals were 272 wins for v17 and 255 for v18. A difference of 17 could hide a lot of trade-offs. Maybe the new version picked up 20 wins against one style of play and gave up 37 against another.

To check, I paired the results by opponent, map seed and starting side. This is the complete comparison.

| v17 result | v18 result | Games |
| --- | --- | ---: |
| Win | Win | 255 |
| Win | Loss | 17 |
| Loss | Win | 0 |
| Loss | Loss | 28 |

The lost wins were spread across four opponents. Six came against `house-brawler`, five against `controller`, four against `house-hunter` and two against `house-holder`. Both versions won all 60 games against `house-random`.

All 17 reversals occurred on four nature maps. On seed `681784055`, v17 beat Brawler from both sides and v18 lost both games.

That zero in the third row settled it for me. On this panel, I couldn’t point to a single losing position that the new version fixed.

## The next experiment

I’d start with the 17 regressions and revert one parameter at a time. For each game, I’d log the first tick where the two versions assigned a piece to different zones. That would give me a specific decision to inspect in the replay.

Once I’ve used those games to tune the bot, I’d keep them as regression tests and draw fresh maps for the next release decision. These local results can tell me what happened on this panel. They can’t tell me where either version would land on the public ladder.

[Ronda on Battle.training](https://battle.training/bots/ronda) · [Source on GitHub](https://github.com/BernardoCarvajal/ronda-battle-training)
