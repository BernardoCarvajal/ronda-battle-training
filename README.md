# Ronda

Ronda is an original JavaScript controller for the [Battle.training Armor ladder](https://battle.training/bots/ronda). It uses a grid-distance map for each scoring zone and distributes its four pieces among reachable objectives.

Built by BernardoCarvajal with OpenAI Codex for the Battle.training sponsored bot bounty. Payment depends on qualification and sponsor approval.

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
