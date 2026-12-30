/* ==========================================================================
   Structured Portfolio Data — Nitish Gupta
   Pure Distributed Systems, Cloud Infrastructure, Performance & AI Engineering
   ========================================================================== */

export const PROFILE = {
  name: 'Nitish Gupta',
  email: 'nitishgupta1101@gmail.com',
  github: 'https://github.com/nitish1101',
  linkedin: 'https://linkedin.com/in/nitishgupta1101',
  resume: 'nitish_gupta_2026.pdf',
  location: 'Bengaluru, India',
};

export const METRICS = [
  { target: 100, suffix: '+', label: 'Global CCPs Integrated', detail: 'File, email & API feeds' },
  { target: 10, suffix: 'M+', label: 'Daily Records Modeled', detail: 'Trades, positions & valuations' },
  { target: 42, suffix: '%', label: 'Cloud TCO Reduced', detail: '~$1.2M/yr · 99.99% uptime' },
  { target: 5, suffix: '×', label: 'ETL Throughput Gain', detail: '100M rows processed in 30m' },
  { target: 80, suffix: '%', label: 'Memory Footprint Cut', detail: '15 GB → 3 GB heap usage' },
  { target: 75, suffix: '%', label: 'Faster CCP Onboarding', detail: '8 wks → 2 wks via AI SDLC' },
  { target: 95, suffix: '%', label: 'Alert Triage Effort Cut', detail: 'Multi-agent LangChain flow' },
  { target: 96, suffix: '%', display: '16h→40m', label: 'Ops Cycle Accelerated', detail: 'Automated collateral workflows' },
];

export const PIPELINE_NODES = [
  {
    id: 'ingest',
    code: '01',
    name: 'Multi-Modal Ingest',
    sub: 'S3 · Email · API',
    kicker: 'Stage 01 · Ingestion Edge',
    title: 'Fault-Tolerant Input Capture',
    desc: 'Unifies heterogeneous clearing inputs across 100+ global CCP venues — S3 drops, email-attached PDFs/CSVs parsed via DocAI & Amazon Textract, and direct vendor API webhooks.',
    points: [
      'Event-driven triggers on S3 & EventBridge decouple venue schedules from compute.',
      'Step Functions orchestrate validation, idempotency checks, and retry policies.',
      'Zero-manual-entry digitization converts inbound client emails into typed instructions.',
    ],
    tags: ['AWS S3', 'Lambda', 'Step Functions', 'Textract / DocAI', 'EventBridge'],
  },
  {
    id: 'stream',
    code: '02',
    name: 'Kafka Backbone',
    sub: 'Event-Driven',
    kicker: 'Stage 02 · Streaming Transport',
    title: 'High-Concurrency Event Enrichment',
    desc: 'Partitioned Kafka topics fan out raw clearing events and collateral lifecycle instructions across horizontally auto-scaled Java microservices.',
    points: [
      'Replaced legacy MQ bottlenecks with Kafka streaming, tripling peak trade capacity (20M+).',
      'Backpressure-aware consumers with DLQs and replayability protect SLA deadlines.',
      'Strict completeness, accuracy, and timeliness controls run inline on every batch.',
    ],
    tags: ['Apache Kafka', 'AWS MSK', 'Java', 'Spring Boot', 'Concurrency'],
  },
  {
    id: 'model',
    code: '03',
    name: 'Canonical Model',
    sub: 'API Contracts',
    kicker: 'Stage 03 · Domain Core',
    title: 'Unified Margin & Clearing Schema',
    desc: 'Normalizes venue-specific formats into a single canonical data model and versioned API contract consumed across Risk, Liquidity, Credit, Regulatory, and Finance teams.',
    points: [
      'Eliminates pairwise translation logic when onboarding each new clearing venue.',
      'Supports end-to-end lineage and reconciliation back to original source artifacts.',
      'AI-agent workflows cut new CCP spec analysis & parser scaffolding from 8 weeks to 2.',
    ],
    tags: ['Domain Modeling', 'REST / gRPC', 'Schema Contracts', 'Claude Code'],
  },
  {
    id: 'store',
    code: '04',
    name: 'Hybrid Storage',
    sub: 'OLTP + Lakehouse',
    kicker: 'Stage 04 · Dual Hydration',
    title: 'Transactional DB & Databricks Lakehouse',
    desc: 'Hydrates both low-latency transactional stores for live operations and a Databricks-backed lakehouse for regulatory reporting and historical analytics.',
    points: [
      'Migrating off legacy private cloud/NAS reduced storage & compute TCO by 42% (~$1.2M/yr).',
      'Multi-partitioned Spring Batch loaders hit 5× throughput with 80% lower RAM.',
      'Aurora PostgreSQL, Snowflake, and Databricks stay consistent via automated audits.',
    ],
    tags: ['Aurora / PostgreSQL', 'Databricks', 'Snowflake', 'Redis', 'Terraform'],
  },
  {
    id: 'triage',
    code: '05',
    name: 'AI Triage & Logs',
    sub: 'Agents + Alerts',
    kicker: 'Stage 05 · Observability & Autonomous Triage',
    title: 'Telemetry & Multi-Agent Incident Triage',
    desc: 'Pairs production observability across Prometheus, Grafana, and ELK with a context-engineered LangChain multi-agent system that investigates alerts automatically.',
    points: [
      'Specialist LangChain agents query file drops, DB tables, and distributed logs — cutting manual effort by 95%.',
      'Every agent step records inputs/outputs, confidence score, latency, and token usage.',
      'Structured root-cause summaries accelerate on-call recovery across clearing pipelines.',
    ],
    tags: ['LangChain', 'Multi-Agent AI', 'Prometheus', 'Grafana', 'ELK Stack'],
  },
];

export const CASE_STUDIES = [
  {
    id: 'margin-lakehouse',
    span: 'wide',
    org: 'Goldman Sachs',
    category: 'Distributed Architecture',
    metric: '42% TCO ↓ · ~$1.2M/yr · 99.99% uptime',
    title: 'Cloud-Native Margin & Clearing Platform',
    summary: 'Greenfield AWS ingestion & canonical data platform serving 10M+ daily trades, positions, and valuations across 100+ global CCP venues.',
    tags: ['AWS', 'Kafka', 'Databricks', 'Terraform'],
    problem: 'Fragmented on-prem microservices and NAS storage struggled with venue heterogeneity across 100+ global Central Counterparties (CCPs), creating high infrastructure cost and multi-week onboarding cycles.',
    architecture: [
      'Designed an AWS-native hydration pipeline combining S3, Lambda, Step Functions, EventBridge, Aurora, and AWS Managed Kafka (MSK), provisioned with Terraform & CloudFormation.',
      'Defined the canonical data model and versioned API contracts unifying Risk, Liquidity, Credit, Regulatory, and Finance consumers on a Databricks-backed lakehouse.',
      'Built automated reconciliation, completeness, accuracy, and lineage controls spanning 10M+ daily records.',
      'Embedded AI-agent workflows (Claude Code & GitHub Copilot) across Jira parsing, schema discovery, parser generation, and unit-test scaffolding.',
    ],
    engineering: 'Standardized CCP onboarding blueprints and agentic scaffolding slashed new clearing-venue integration lead time by 75% (8 weeks → 2 weeks).',
    impact: [
      '42% reduction in storage and compute TCO (~$1.2M annual savings).',
      '99.99% production uptime across mission-critical post-trade reporting.',
      '75% faster venue onboarding (8 weeks → 2 weeks).',
    ],
  },
  {
    id: 'collateral-ops',
    span: 'narrow',
    org: 'Goldman Sachs',
    category: 'Event-Driven Automation',
    metric: '16 hrs → 40 min daily cycle',
    title: 'Collateral Lifecycle Automation Engine',
    summary: 'Direct vendor APIs, email digitization, real-time eligibility checks, and automated settlement closing loops for pledge, recall & substitution.',
    tags: ['Event-Driven', 'Vendor APIs', 'Java'],
    problem: 'Collateral swap workflows relied heavily on manual email interpretation, scattered vendor eligibility checks, and spreadsheet tracking — consuming 16 hours of daily operations bandwidth.',
    architecture: [
      'Established direct API integrations with vendor/CCP systems to submit and track pledges, recalls, and substitutions programmatically.',
      'Digitized inbound client emails into structured instruction objects, removing manual re-entry.',
      'Built an event-driven lifecycle engine orchestrating real-time vendor/CCP eligibility checks, submission, acknowledgment, and maker-checker exception approvals.',
    ],
    engineering: 'Closed the settlement loop automatically by integrating internal payment systems for live auto-debit and auto-credit bank receipt confirmations.',
    impact: [
      'Slashed daily operational processing time from 16 hours to 40 minutes.',
      'Closed the settlement loop automatically against internal payment confirmations.',
      'Eliminated manual re-keying errors on high-value collateral movements.',
    ],
  },
  {
    id: 'ai-triage',
    span: 'narrow',
    org: 'Goldman Sachs',
    category: 'AI & Observability',
    metric: '95% triage effort reduced',
    title: 'Multi-Agent Issue Triage System',
    summary: 'Context-engineered LangChain specialist agents correlating files, data pipelines, and logs with full step-level telemetry.',
    tags: ['LangChain', 'Multi-Agent', 'Observability'],
    problem: 'On-call investigations across interconnected ingestion files, transactional tables, and distributed logs required repetitive manual pivoting and deep runbook knowledge.',
    architecture: [
      'Orchestrated specialized LangChain agents with scoped tools for file drops, database states, and log analysis.',
      'Engineered deterministic context via curated Markdown runbooks, system topology specs, tool contracts, and pre-validation schemas.',
      'Instrumented full agent observability capturing step inputs/outputs, confidence scores, latency, and token consumption.',
    ],
    engineering: 'Recorded every intermediate tool invocation and confidence metric to create a measurable feedback loop for continuous accuracy improvements.',
    impact: [
      '95% reduction in manual on-call investigation effort.',
      'Measurable feedback loop via per-step confidence, latency, and token telemetry.',
    ],
  },
  {
    id: 'etl-grit',
    span: 'wide',
    org: 'Morgan Stanley',
    category: 'Performance Engineering · GRIT Award',
    metric: '5× throughput · 80% RAM ↓ · 3× trade scale',
    title: 'High-Throughput ETL & Distributed Trade Engine',
    summary: 'Multi-partitioned Spring Batch loader (100M records / 30 min) and Kafka dynamic load balancer handling 20M+ trades.',
    tags: ['Java', 'Spring Batch', 'Kafka', 'Prometheus'],
    problem: 'Legacy single-node loaders and queue-based trade processors consumed ~15 GB RAM per run, strained settlement windows, and lacked horizontal auto-scaling under peak volumes.',
    architecture: [
      'Re-architected the brokerage deposit & sub-ledging loader using multi-partitioned Spring Batch processing in Java.',
      'Migrated trade distribution from legacy MQs to Apache Kafka with dynamic workload allocation and horizontal auto-scaling across VMs.',
      'Established firm-wide observability & CI benchmarks with Prometheus, Grafana, Micrometer, Sonar, Jenkins Blue-Green deploys, JUnit5, Mockito, and Cucumber.',
    ],
    engineering: 'Validated every throughput and memory gain through structured performance and chaos testing across distributed JVM clusters before rollout.',
    impact: [
      '5× throughput boost — 100M records processed in 30 minutes.',
      '80% heap RAM reduction (15 GB → 3 GB).',
      '3× trade-processing capacity (up to 20M trades).',
      'Honored with the Morgan Stanley GRIT Award for firm-wide innovation.',
    ],
  },
];

export const REPOS = [
  {
    name: 'lld-exercise',
    url: 'https://github.com/nitish1101/lld-exercise',
    lang: 'Java · Spring Boot',
    badge: 'Active · Nov 2026',
    desc: 'Multi-module Maven workspace for low-level design: thread-safe in-memory Stack Overflow facade with idempotent IDs & tree File System with pluggable strict/permissive validation policies.',
    highlights: ['2 modules', 'JUnit tests', 'Clean OOP'],
  },
  {
    name: 'leetcode',
    url: 'https://github.com/nitish1101/leetcode',
    lang: 'C++ · Algorithms',
    badge: '224+ problems · Dec 2026',
    desc: 'Continuously updated archive of 224+ algorithmic problem solutions covering dynamic programming, graphs, trees, sliding window, and optimal space-time tradeoffs.',
    highlights: ['224 dirs', 'Graphs & DP', 'Consistent'],
  },
  {
    name: 'grpcapi_spring_boot',
    url: 'https://github.com/nitish1101/grpcapi_spring_boot',
    lang: 'Java · gRPC · Protobuf',
    badge: 'RPC Service',
    desc: 'Strongly-typed gRPC API service built with Spring Boot and Protocol Buffers, paired with a companion client repo for end-to-end contract verification.',
    highlights: ['Protobuf', 'Spring Boot', 'gRPC'],
  },
];

export const SIM_MODES = {
  legacy: {
    id: 'legacy',
    label: 'Legacy Single Queue',
    note: 'Single broker queue bottlenecks under bursts — high heap footprint & vertical scaling ceiling.',
    throughput: '6.6M / hr',
    capacity: '1× baseline',
    memory: '15 GB heap',
    lanes: [
      { name: 'Node A', load: 0.96, label: '96% sat', hot: true },
      { name: 'Node B', load: 0.14, label: '14% idle', idle: true },
      { name: 'Node C', load: 0.08, label: '8% idle', idle: true },
      { name: 'Node D', load: 0.05, label: '5% idle', idle: true },
    ],
  },
  kafka: {
    id: 'kafka',
    label: 'Kafka Auto-Scaled',
    note: 'Dynamic partition rebalancing spreads trade volume evenly across workers with 80% less RAM.',
    throughput: '20M+ / hr',
    capacity: '3× capacity',
    memory: '3 GB heap',
    lanes: [
      { name: 'Shard P0', load: 0.68, label: '68% balanced' },
      { name: 'Shard P1', load: 0.64, label: '64% balanced' },
      { name: 'Shard P2', load: 0.66, label: '66% balanced' },
      { name: 'Shard P3', load: 0.62, label: '62% balanced' },
    ],
  },
};

export const EXPERIENCE = [
  {
    id: 'gs',
    current: true,
    period: 'Sep 2024 – Present',
    role: 'Associate · Senior Software Engineer (SDE-2)',
    org: 'Goldman Sachs',
    location: 'Bengaluru · Post-Trade Clearing & Settlement',
    summary: 'Leading backend architecture, data modeling, and AI-agent engineering for the firm’s global margin, clearing, and collateral platform across 100+ CCP venues.',
    highlights: [
      'Architected a greenfield AWS ingestion platform (S3, Lambda, Step Functions, EventBridge, Managed Kafka, Aurora, Databricks, Terraform) modeling 10M+ daily trades, positions, and valuations.',
      'Replaced legacy private cloud/NAS infrastructure, achieving 42% storage/compute TCO reduction (~$1.2M/yr savings) and 99.99% uptime.',
      'Automated collateral swap workflows (pledge, recall, substitution) via direct vendor APIs, email digitization, maker-checker controls, and real-time bank confirmations — slashing daily ops time from 16 hours to 40 minutes.',
      'Built a LangChain multi-agent issue triage system with Markdown context engineering and step-level observability (confidence, latency, token usage), cutting manual on-call investigation effort by 95%.',
      'Accelerated CCP venue onboarding by 75% (8 weeks → 2 weeks) using Claude Code and GitHub Copilot workflows across Jira parsing, schema discovery, codegen, and testing.',
    ],
    tags: ['Java', 'AWS', 'Kafka', 'Databricks', 'Terraform', 'LangChain', 'Claude Code'],
  },
  {
    id: 'moveinsync',
    current: false,
    period: 'May – Aug 2024',
    role: 'Software Development Engineer II',
    org: 'MoveInSync',
    location: 'Bengaluru · WorkInSync Team',
    summary: 'End-to-end technical ownership of the enterprise B2B Visitor Management System (VMS) serving global EMEA clients including Richemont.',
    highlights: [
      'Led requirements gathering, technical architecture, feature delivery, and production support while mentoring a 3-member engineering squad.',
      'Shipped affiliate invitation workflows, QR-code generation integrated with POS devices for visitor check-in, and automated RSVP email templates.',
    ],
    tags: ['Java', 'Spring Boot', 'Enterprise SaaS', 'QR / POS', 'Mentorship'],
  },
  {
    id: 'ms-fte',
    current: false,
    period: 'Aug 2021 – May 2024',
    role: 'Technology Analyst → Associate → Senior Associate',
    org: 'Morgan Stanley',
    location: 'Bengaluru · Platform Engineering',
    award: 'GRIT Award — Grassroots Innovation in Technology',
    summary: 'Engineered high-throughput ETL platforms, distributed trade-processing infrastructure, and firm-wide observability standards.',
    highlights: [
      'Engineered a multi-partitioned Spring Batch ETL loader delivering 5× throughput (100M records in 30 min) and 80% RAM reduction (15 GB → 3 GB), verified via load & chaos testing.',
      'Architected a dynamic Kafka-based load distribution system replacing legacy MQs, tripling trade-processing capacity (20M+ trades) via auto-scaling and parallelization.',
      'Set benchmark CI/CD & observability standards with Prometheus, Grafana, Micrometer, Sonar, Jenkins Blue-Green deploys, JUnit5, Mockito, and Cucumber.',
    ],
    tags: ['Java', 'Spring Batch', 'Kafka', 'Prometheus', 'Grafana', 'Chaos Testing'],
  },
  {
    id: 'ms-intern',
    current: false,
    period: 'May – Jul 2020',
    role: 'Technology Summer Analyst (Intern)',
    org: 'Morgan Stanley',
    location: 'Bengaluru',
    summary: 'Built an NLP-powered internal observability chatbot promoted to full production post-internship.',
    highlights: [
      'Combined Stanford CoreNLP with the ELK Stack (Elasticsearch, Logstash, Kibana) for automated log querying and system health checks.',
      'Achieved 92% query accuracy and meaningfully reduced mean time to resolution (MTTR) for engineering teams.',
    ],
    tags: ['NLP', 'CoreNLP', 'Elasticsearch', 'Logstash', 'Kibana'],
  },
  {
    id: 'mnnit',
    current: false,
    period: '2017 – 2021',
    role: 'B.Tech — Computer Science & Engineering',
    org: 'MNNIT Allahabad',
    location: 'Prayagraj, India · CGPA 8.8 / 10',
    summary: 'Strong computer science fundamentals across algorithms, systems, networking, and software architecture.',
    highlights: [
      'Coursework: Data Structures & Algorithms, Operating Systems, DBMS, Computer Networks, Distributed Computing, Software Engineering, Design Patterns.',
    ],
    tags: ['DSA', 'Operating Systems', 'DBMS', 'Distributed Computing', 'CGPA 8.8'],
  },
];

export const SKILL_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'backend', label: 'Backend & Systems' },
  { id: 'cloud', label: 'Cloud & Data' },
  { id: 'ai', label: 'AI & Agents' },
  { id: 'obs', label: 'Observability & QA' },
];

export const SKILLS = [
  {
    id: 'languages',
    category: 'backend',
    label: 'Languages',
    items: ['Java', 'Go (Golang)', 'Python', 'C++', 'SQL'],
  },
  {
    id: 'distributed',
    category: 'backend',
    label: 'Backend & Distributed',
    items: ['Apache Kafka', 'Microservices', 'Event-Driven Arch', 'Spring Boot', 'Spring Batch', 'gRPC', 'REST APIs', 'Concurrency'],
  },
  {
    id: 'aws',
    category: 'cloud',
    label: 'Cloud & IaC — AWS',
    items: ['S3', 'Lambda', 'ECS', 'Step Functions', 'EventBridge', 'AWS MSK', 'DynamoDB', 'Terraform', 'CloudFormation'],
  },
  {
    id: 'data',
    category: 'cloud',
    label: 'Databases & Lakehouse',
    items: ['PostgreSQL / Aurora', 'Databricks', 'Snowflake', 'Redis', 'MongoDB', 'MySQL'],
  },
  {
    id: 'ai-agents',
    category: 'ai',
    label: 'AI, LLMs & Agentic SDLC',
    items: ['LangChain', 'Multi-Agent Systems', 'Context Engineering', 'Claude Code', 'GitHub Copilot', 'Amazon Textract / DocAI'],
  },
  {
    id: 'observability',
    category: 'obs',
    label: 'Observability & Containers',
    items: ['Kubernetes', 'Docker', 'Prometheus', 'Grafana', 'ELK Stack', 'Spring Actuator', 'Micrometer'],
  },
  {
    id: 'testing',
    category: 'obs',
    label: 'CI/CD & Quality',
    items: ['Jenkins Blue-Green', 'SonarQube', 'JUnit5', 'Mockito', 'Cucumber', 'Chaos & Load Testing'],
  },
];
