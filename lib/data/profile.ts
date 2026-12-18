import { CONFIG } from '../config';

/** Site: Experience section */
export const EXPERIENCE = [
  { when: 'Oct 2026 to now', what: 'Software engineering intern', where: 'Raxwo Pvt Ltd, Gampaha', note: 'Working on production web projects with the team.' },
  { when: 'Final year', what: 'BSc (Hons) Computer Science', where: 'NSBM Green University, awarded by the University of Plymouth', note: 'Final-year project: zero-downtime deployment orchestration.' },
  { when: 'In progress', what: 'AWS Solutions Architect, Associate', where: 'SAA-C03', note: 'VPC, IAM, EC2, auto scaling, load balancers, S3, Route 53.' },
  { when: 'Dec 2026', what: 'Linux From Scratch 13.1', where: 'Self-directed', note: 'Built a full systemd LFS system from source and logged every step.' },
];

/** Site: Skills section. Level: daily | working | learning | next */
export const SKILL_GROUPS: [string, [string, string][]][] = [
  ['Infrastructure', [['Docker', 'daily'], ['nginx', 'daily'], ['AWS', 'working'], ['Terraform', 'working'], ['systemd', 'working'], ['Linux (LFS)', 'working']]],
  ['Delivery', [['GitHub Actions', 'daily'], ['Blue/green deploys', 'daily'], ['Bash', 'daily'], ['Prometheus', 'working']]],
  ['Languages', [['Go', 'working'], ['TypeScript', 'working'], ['Python', 'working'], ['Rust', 'learning']]],
  ['Data and security', [['Redis', 'working'], ['SSH hardening', 'working'], ['SELinux', 'learning'], ['Kubernetes', 'next']]],
];

/** Terminal: `skills` (level out of 3) */
export const TERM_SKILLS: [string, [string, number][]][] = [
  ['Linux', [['Bash', 2.5], ['systemd', 2], ['users, perms, storage', 2], ['SSH hardening', 2], ['networking, SELinux', 1]]],
  ['Containers', [['Docker', 3], ['nginx', 3], ['Docker Compose', 2.5]]],
  ['Cloud and IaC', [['AWS', 2], ['Terraform', 2], ['GitHub Actions + OIDC', 2.5]]],
  ['Observability', [['Prometheus', 2], ['Grafana', 2]]],
  ['Backend', [['Node.js / Express', 2.5], ['TypeScript', 2], ['Go', 2], ['Redis / BullMQ', 2], ['MongoDB, PostgreSQL', 2]]],
  ['Also', [['Rust', 1.5], ['Python', 1.5], ['Solidity', 1], ['Kubernetes', 0.5]]],
];

/** Terminal: `experience` */
export const TIMELINE: [string, string, string][] = [
  ['Oct 2026 – now', 'Software engineering intern', 'Raxwo Pvt Ltd, Gampaha · production web projects with the team'],
  ['Dec 2026', 'Linux From Scratch 13.1', 'Built a full systemd LFS system from source and logged every step'],
  ['Final year', 'BSc (Hons) Computer Science', 'NSBM Green University · University of Plymouth · FYP: zero-downtime deployment orchestration'],
  ['In progress', 'AWS Solutions Architect Associate', 'SAA-C03 · VPC, IAM, EC2, auto scaling, load balancers, S3, Route 53'],
];

/** Terminal: `now` */
export const NOW: [string, string][] = [
  ['Final-year research project', 'Adaptive zero-downtime deployment: metric-driven rollback for blue/green (Go, nginx, Prometheus, Raft)'],
  ['Linux From Scratch 13.1', 'Built a systemd LFS system from source on Ubuntu, every step logged in lfs-build-log'],
  ['AWS SAA-C03', 'Studying for Solutions Architect Associate'],
  ['Learning next', 'Kubernetes, Ansible, SELinux, networking'],
];

/** Terminal: ~/about.md */
export const ABOUT_MD = `I am **${CONFIG.name}**, a final-year Computer Science student at NSBM Green University (University of Plymouth) and a software engineering intern at Raxwo Pvt Ltd. I live in ${CONFIG.location}.

## What I care about
- How systems fail, and how to make them fail safely
- Linux internals: I am building Linux From Scratch to learn every layer
- Infrastructure as code, observability and zero-downtime delivery
- Distributed consensus (Raft) and fast backends in Go

## Looking for
DevOps and backend internships, and Linux / DevOps freelance work.`;
