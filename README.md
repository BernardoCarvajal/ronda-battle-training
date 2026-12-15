# Ronda

Ronda is an original JavaScript controller for the [Battle.training Armor ladder](https://battle.training/bots/ronda). It uses a grid-distance map for each scoring zone and distributes its four pieces among reachable objectives.

Built by BernardoCarvajal with OpenAI Codex for the Battle.training sponsored bot bounty. Payment depends on qualification and sponsor approval.

## Version 8

When Ronda trails after the first 50 seconds, it compares up to 81 ways to assign four pieces to three zones. It estimates arrival times, accounts for the central zone opening and counts overlapping scoring intervals only once. It gives full weight to the next 45 seconds and 4% weight to later points. A change requires a projected gain above 25%. That threshold applies to the estimate, not the win rate.

### Local evaluation

Each series plays one map twice with starting positions swapped. The table shows wins / losses / draws under the simulator's s3.0.1 rules. Each row uses the same seeds for every candidate in that batch.

| Test | v4 | v7 | v8 |
| --- | --- | --- | --- |
| Directly against v4, 150 maps | — | — | 174 / 100 / 26 |
| Directly against v7, 150 maps | — | — | 163 / 95 / 42 |
| Five reference controllers, 20 maps | 193 / 7 / 0 | 194 / 6 / 0 | 195 / 5 / 0 |
| Five older Ronda variants, 20 new maps | 95 / 93 / 12 | 108 / 86 / 6 | 119 / 75 / 6 |

The older variants are v2, v3, P14, D06 and E05. They share code with v8, so performance against them is not an estimate of public rank. The reference controllers were the starter, Hunter, Holder, Brawler and Random.

[Download paired results for all 1,800 games](evaluation-v8.csv). Each row records two results from the candidate's perspective. A win is 1, a loss is -1 and a draw is 0. All replays verified locally. The seed is generated with `Math.imul(index, 2654435761) >>> 0`. The direct, reference and older-variant batches start at indices 630158, 640003 and 710032 respectively.

[View the previous public controller](https://github.com/BernardoCarvajal/ronda-battle-training/blob/18ef535156fe4331a804c71a6b5e85b7e768851e/ronda.js).

## Version 4

Ronda v4 keeps moving through wider turns. It was selected from 50 local variants. The previous public controller is available at [363a3d7](https://github.com/BernardoCarvajal/ronda-battle-training/blob/363a3d72188a67157fa2cf89c40c1567d67ea582/ronda.js). Version 3 was a local baseline.

### Local results on unseen maps

The simulator used Season 3 rules s3.0.1. Each map was played twice with starting sides swapped. All replays in these tests passed verification. Results are wins / losses / draws.

| Test | v4 | v2 |
| --- | --- | --- |
| Head to head, 120 maps | 143 / 97 / 0 | 97 / 143 / 0 |
| Reference panel, first 20 maps | 189 / 10 / 1 | 180 / 20 / 0 |
| Reference panel, 40 additional maps | 369 / 31 / 0 | 377 / 23 / 0 |

The panel included the starter controller, Hunter, Brawler, Holder and Random. The lead reversed on the second batch. Across both batches the versions were within one win of each other. Official performance depends on the live opponent pool.

For reproduction, generate each seed with `Math.imul(index, 2654435761) >>> 0`. Use indices 150043–150162 for head-to-head games, 180039–180058 for the first panel and 205001–205040 for the second. The simulator and starter are available in the [Battle.training developer guide](https://battle.training/llms.txt).

[Download the paired results](evaluation-v4.csv) for all 1,440 games in the table. Each row contains both starting sides for the same candidate, opponent and seed. The values are 1 for a win, 0 for a draw and -1 for a loss from the candidate's perspective. The CSV uses the simulator name controller for the starter.
