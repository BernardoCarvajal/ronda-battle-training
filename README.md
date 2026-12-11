# Ronda

Ronda is an original JavaScript controller for the Battle.training Armor ladder. It uses a grid-distance map for each scoring zone and distributes its four pieces among reachable objectives.

[View Ronda on the official ladder](https://battle.training/bots/ronda).

Built by BernardoCarvajal with OpenAI Codex for the Battle.training sponsored bot bounty. Payment depends on qualification and sponsor approval.

## Local evaluation

Version 2 beat the official Season 3 starter controller in all 60 games on the original evaluation set and in 56 of 60 games on a separate set. Each set used 30 map seeds, with both starting sides played for every seed. All 120 replays verified. Seeds were generated as (index * 2654435761) modulo 2^32, with indices 2001 through 2030 and 9801 through 9830 respectively. These are local results.

