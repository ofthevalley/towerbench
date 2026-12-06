# TowerBench

**An Elo leaderboard for open bots in the Clash Royale simulator [crforge](https://github.com/voonhous/crforge).**

**Leaderboard: https://ofthevalley.cc/towerbench/** · 中文：https://ofthevalley.cc/towerbench/zh/

This repository holds the built pages of the TowerBench site. The evaluation code is in [ofthevalley/towerbench-eval](https://github.com/ofthevalley/towerbench-eval).

## What it is

Many people train AI agents in Clash Royale simulators, but each project measures its agent against its own scripted bot or its own older checkpoints, so the results can't be compared. TowerBench plays open agents from different projects against each other, in one frozen engine, under one set of rules, and rates them all on one scale.

- **Open models only.** Every entrant is a public checkpoint on GitHub or Hugging Face, and each listing links to it.
- **Simulator only.** Every game runs in crforge. Nothing touches the real game or any account.
- **Generalists.** Decks are dealt at random from a pool of 200 meta decks, so a bot has to play any deck.
- **Fair seeds.** Seeds are fixed by commit-reveal with a public drand round before a run, so they can't be chosen after the fact.
- **Reproducible.** Every game replays bit for bit in crforge from its recorded actions, without the bots.

## How bots are rated

| | |
|---|---|
| Engine | crforge, commit `1f4243c`, game data 16.635.8 |
| Schedule | full round robin, 50 matchups per pair; each matchup is two games on one seed, with seats and decks swapped |
| Time limit | 250 ms of wall time per decision; a bot late on more than 5% of its decisions isn't listed |
| Card and tower level | 11 |
| Rating | Bradley-Terry maximum likelihood, Elo scale (400, base 10), anchored to Lily Baseline at 1000, bootstrap confidence intervals |

Full rules: https://ofthevalley.cc/towerbench/evaluation.html#rules

## Get a bot on the board

1. Release its weights publicly on GitHub or Hugging Face.
2. It must be a generalist that can play any deck.
3. Post it in `#submissions` on the [TowerBench Discord](https://discord.gg/BrkqUmnV3x), or use the contact on the [Get started](https://ofthevalley.cc/towerbench/getstarted.html) page.

Bots built for another engine (for example RoyaleSim or a project's own engine) can still enter. We write an adapter that only translates what the bot sees and does, and it is listed as "adapted".

## 中文简介

TowerBench 是皇室战争模拟器 crforge 中开源 AI 的 Elo 评分排行榜。所有对局只在模拟器里进行，不碰真实游戏，也不涉及任何账号。参赛模型必须公开权重（GitHub 或 Hugging Face），并且能用任意卡组对战。每对 AI 打 50 组对局，卡组从 200 套常用卡组中随机抽取，用 Bradley-Terry 模型计算 Elo 评分。欢迎提交你的模型：https://ofthevalley.cc/towerbench/zh/

---

Fan project. Not affiliated with or endorsed by Supercell. Clash Royale is a trademark of Supercell.
