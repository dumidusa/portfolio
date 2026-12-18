import { CONFIG } from '../config';

export type Repo = {
  name: string;
  lang: string | null;
  /** last push, YYYY-MM-DD */
  pushed: string;
  /** full ISO timestamp (live data only) */
  pushedAt?: string;
  desc: string;
  url: string;
  stars: number;
  forks?: number;
  topics: string[];
  home: string;
  branch: string | null;
};

export const SNAPSHOT_DATE = '17 Dec 2026';

/** Saved copy of my public repos, used until the live GitHub list loads.
 *  name|language|last push|description */
const ROWS = `flipguard|Go|2026-12-17|Metric-driven automated rollback for blue/green deployments. Docker and nginx, no Kubernetes. Built for small teams.
l1-verifiable-server-docs|HTML|2026-12-17|
dumidusa|-|2026-12-17|Profile README.
onchain-avatar|Solidity|2026-12-15|On-chain pixel-art ERC-721 avatars on Base.
mev-forge|Go|2026-12-15|Research and execution framework for EVM MEV.
lfs-build-log|Shell|2026-12-11|Linux From Scratch 13.1 (systemd) built on an Ubuntu 24.04.3 host, step by step.
disqueue|TypeScript|2026-10-13|Distributed, fault-tolerant job queue.
Front_End_Mini_Projects|CSS|2026-10-12|
mev-sim|Go|2026-10-07|Go simulator measuring Ethereum flash-loan arbitrage on real mainnet history. Exact math, validated against an archive node.
sui-arb-scanner|Python|2026-10-04|Research tool that measures Sui arbitrage profit, bot competition and gap speed from real on-chain data. Read-only.
testing_code_coverege|JavaScript|2026-09-28|
crud_node|TypeScript|2026-09-26|
shipwright|JavaScript|2026-08-29|Webhook-triggered blue/green deployer: pulls the image, health-checks, swaps the nginx upstream, zero downtime.
chunk-file-upload-server-no-express-|TypeScript|2026-08-25|
GH_action_adv_testing-learning|Go|2026-08-11|
ci-triage|Python|2026-08-02|CLI tool that triages failed GitHub Actions runs using Claude.
bluegreen-deploy|Shell|2026-07-29|Zero-downtime Docker deployments using blue/green traffic swaps, health checks and automatic rollback.
ai-faq-documentation-generator|TypeScript|2026-07-28|
ShellScript_Mini_Projects|TypeScript|2026-07-22|Collection of practical Bash scripting mini-projects.
Node_mini_projects|TypeScript|2026-07-22|
db-backup-rotation|Shell|2026-07-18|
Long2Short|TypeScript|2026-07-10|URL shortener on Express and MongoDB.
testing_code_coverage_pkg_with_docker|JavaScript|2026-07-06|
lesson2|Shell|2026-06-27|
GH-Action|JavaScript|2026-06-27|
gh-cli-repo|-|2026-06-20|Test repo for the GitHub CLI.
simple-CICD-Workflow|-|2026-06-20|
lesson2-Destop|-|2026-06-20|
system-health-monitor|Shell|2026-05-31|Bash-based Linux system monitoring with alerts, logging and cron automation.
Blind_Match_PAS|HTML|2026-04-17|Blind project allocation system on ASP.NET Core 9 MVC.
greeting-app|JavaScript|2026-03-13|
learning|-|2025-12-16|Where I learned git.`;

export const SNAPSHOT_REPOS: Repo[] = ROWS.split('\n')
  .map((r) => {
    const [name, lang, pushed, desc] = r.split('|');
    return {
      name,
      lang: lang === '-' ? null : lang,
      pushed,
      desc: desc || '',
      url: `https://github.com/${CONFIG.handle}/${name}`,
      stars: name === 'mev-sim' ? 10 : 0,
      topics: [],
      home: '',
      branch: null,
    };
  })
  .filter((r) => !CONFIG.hide.includes(r.name));
