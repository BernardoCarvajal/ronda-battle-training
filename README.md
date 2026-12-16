![Ronda v17. The candidate lost 17 previously won games and gained none in a 300-game control panel.](assets/ronda.png)

# Ronda

A JavaScript bot for the [Battle.training Armor ladder](https://battle.training/bots/ronda). Four pieces share three scoring zones. Ronda estimates when each piece can arrive and how long its side could hold a zone before changing course.

[Read the controller](ronda.js) · [Inspect the release decision](experiments/decision.md) · [Watch an official series](https://battle.training/watch?match=m_af7a87654d35)

## What changes when you swap sides?

![Animated trajectories of Ronda v17 on a bridge map against Hunter, losing from side zero and winning from side one.](assets/sides.gif)

The same bot lost on the left and won on the right. Each line tracks one of Ronda's pieces, sampled twice a second in the local simulator. Circles mark scoring zones. Opponents are omitted. Both runs use bridge seed `2503231965` against Hunter. That's why every map in the tests below gets two games.

## Why v17 is still playing

I ran a genetic search over 100 variants. The finalist, [v18](experiments/v18.js), won 23 paired series against v17 and lost 12. The other 265 were ties. Then I checked whether the candidate could still win the games v17 had won against five other bots.

![Of 300 matched games, v18 gave up six wins against Brawler, five against Starter, four against Hunter and two against Holder.](assets/panel.png)

**All 17 reversals favored v17.** They clustered on just four nature maps. On seed `681784055`, v17 beat Brawler from both starting sides and v18 lost from both. You can replay that case locally.

| Candidate | Opponent | Series won | Lost | Tied |
| --- | --- | ---: | ---: | ---: |
| v17 | v9 | 81 | 36 | 183 |
| v17 | v15 | 21 | 12 | 267 |
| v17 | v16 | 18 | 12 | 270 |
| v18 | v17 | 23 | 12 | 265 |

The first three rows share 300 maps. The fourth uses a fresh set of 300. The separate control panel used another 30 maps, five opponents and both starting sides. These are local results under Armor s3.0.1. The live ladder has its own pool of opponents.

## Check the results

With Node.js 22, clone the repository and run the following commands. No packages or account needed.

```sh
git clone https://github.com/BernardoCarvajal/ronda-battle-training.git
cd ronda-battle-training
node check.mjs --list
```

The script checks the paired outcomes and prints each regression by opponent, seed and starting side (`l` for side 0, `r` for side 1). The [v17](evaluation-v17.csv) and [v18](evaluation-v18.csv) files contain the final duels and control games. A win scores 1, a draw 0 and a loss −1. The sign of the two-game sum determines the series. Compare versions within the same panel, since each release used different control seeds.

### Replay six games

Download the official [simulator](https://api.battle.training/sdk/arena-sim.mjs) and [rules](https://api.battle.training/api/rules?version=s3.0.1) as `arena-sim.mjs` and `league-rules.json`. Inspect the simulator before running it. The tested simulator SHA-256 was `e1bb4b8845628237f9a420ae9f248d3b99ba227094936a4769385b6d78c8184a`. The upstream file can change.

```sh
node replay.mjs arena-sim.mjs league-rules.json
```

This runs the two Hunter games above and four Brawler games, checks the rules hash, verifies each replay and compares each outcome with its CSV row.

[Earlier releases and datasets](history.md) · [Battle.training developer guide](https://battle.training/llms.txt)

## Contributing

If you find a map that breaks a routing decision, open an issue with the seed, opponent and starting side. If you use the paired tests in your own bot project, a GitHub star helps other developers find them.

Built by Bernardo Carvajal with OpenAI Codex for the [Battle.training bot bounty](https://promotedby.ai/opportunities/battle-training-b13h). Payment depends on qualification and sponsor approval.
