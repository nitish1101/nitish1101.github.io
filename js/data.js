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

export const PIPELINE_NODES = [
  {
    id: 'ingest',
    code: '01',
    name: 'Multi-Modal Ingest',
    sub: 'S3 · Email · API',
    kicker: 'Stage 01 · Ingestion Edge',
    title: 'Fault-Tolerant Input Capture',
    desc: 'Captures heterogeneous clearing feeds across S3 drops, DocAI/Textract PDF & email parsing, and direct vendor webhooks.',
    points: [
      'EventBridge decouples venue delivery schedules from compute.',
      'Step Functions handle validation, idempotency, and retries.',
    ],
    tags: ['AWS S3', 'Lambda', 'Step Functions', 'Textract'],
  },
  {
    id: 'stream',
    code: '02',
    name: 'Kafka Backbone',
    sub: 'Event-Driven',
    kicker: 'Stage 02 · Streaming Transport',
    title: 'High-Concurrency Event Enrichment',
    desc: 'Partitioned Kafka topics fan out clearing events and lifecycle instructions across auto-scaled Java microservices.',
    points: [
      'Backpressure-aware consumers with DLQs and replayability.',
      'Inline completeness, accuracy, and timeliness controls.',
    ],
    tags: ['Apache Kafka', 'AWS MSK', 'Java', 'Spring Boot'],
  },
  {
    id: 'model',
    code: '03',
    name: 'Canonical Model',
    sub: 'API Contracts',
    kicker: 'Stage 03 · Domain Core',
    title: 'Unified Margin & Clearing Schema',
    desc: 'Normalizes venue formats into one canonical model and versioned API contract for Risk, Liquidity, Credit, and Regulatory teams.',
    points: [
      'End-to-end lineage and reconciliation back to source artifacts.',
      'AI-assisted spec analysis speeds new venue parser scaffolding.',
    ],
    tags: ['Domain Modeling', 'REST / gRPC', 'Claude Code'],
  },
  {
    id: 'store',
    code: '04',
    name: 'Hybrid Storage',
    sub: 'OLTP + Lakehouse',
    kicker: 'Stage 04 · Dual Hydration',
    title: 'Transactional DB & Lakehouse',
    desc: 'Hydrates low-latency Aurora PostgreSQL for live operations alongside Databricks and Snowflake for regulatory reporting.',
    points: [
      'Partitioned Spring Batch loaders tuned for low heap pressure.',
      'Automated consistency checks between OLTP and OLAP layers.',
    ],
    tags: ['PostgreSQL', 'Databricks', 'Snowflake', 'Terraform'],
  },
  {
    id: 'triage',
    code: '05',
    name: 'AI Triage & RCA',
    sub: 'LangGraph Agents',
    kicker: 'Stage 05 · Autonomous Triage',
    title: 'LangGraph Multi-Agent Issue Investigation',
    desc: 'Each prod alert opens a stateful LangGraph session with memory lookup, Planner & Orchestrator LLMs, 5 isolated specialist agents (log search, DB, filesystem, Kafka, K8s pod), MCP tools, and human approval before sending the RCA.',
    points: [
      'Permission policy gates Teams/email dispatch; full step telemetry captures confidence, latency & tokens.',
      'Unknown issues run through a daily job; dev-approved RCA steps join the eval suite.',
    ],
    tags: ['LangGraph', 'MCP', 'Memory', 'Eval Suite'],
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
    featured: true,
    span: 'wide',
    org: 'Goldman Sachs',
    category: 'Flagship · LangGraph Multi-Agent',
    metric: '95% triage effort reduced',
    title: 'LangGraph Multi-Agent Issue Triage & RCA',
    summary: 'Triggered on monitoring alerts: opens a stateful LangGraph session with incident memory, Planner + Orchestrator LLMs leading 5 isolated specialist agents over a shared filesystem, custom backend tools & MCP, and human approval before posting the RCA to Teams or email — plus a daily eval loop for unknown issues.',
    tags: ['LangGraph', '5 Specialist Agents', 'MCP', 'Memory', 'Approval Gate', 'Eval Suite'],
    problem: 'On-call investigations across logs, transactional databases, ingestion files, Kafka topics, and Kubernetes pods required repetitive manual pivoting, lacked institutional memory across recurring outages, and forced support engineers to dig before applying fixes.',
    architecture: [
      'Alert payloads from the monitoring stack trigger a new stateful LangGraph session on the backend; custom backend tool calls fetch fresh telemetry and return results into the same session.',
      'Before diagnosing, the coordinator checks the incident memory store to flag recurring failure patterns — starting from prior context instead of diagnosing from scratch — and writes resolved RCAs back when done.',
      'Planner LLM drafts the structured investigation plan; Orchestrator LLM delegates to 5 specialist agents (Log Search Agent, DB Agent, Filesystem Agent, Kafka Agent, and K8s Pod Agent), each running in its own isolated context window over a shared filesystem inside sandboxed environments.',
      'Integrates external collaboration and ticketing workflows (Teams, Slack, Jira) via MCP connectors, while synthesizing specialist findings into one actionable RCA summary.',
      'Enforces a permission policy that pauses sensitive outbound actions — displaying the RCA draft for human approval before anything goes out to Teams or email — with full per-step confidence, latency, and token telemetry.',
    ],
    engineering: 'For unknown issues, a separate daily job runs against the incident and drafts the expected RCA investigation steps — developers review and approve them into the eval test suite to continuously expand outcome graders and regression coverage.',
    impact: [
      '95% reduction in manual on-call investigation effort.',
      'Zero blind outbound notifications — human approval gates Teams/email dispatch on every RCA.',
      'Compounding institutional memory + developer-approved eval suite built from real production incidents.',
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
    location: 'Bengaluru · Post-Trade Clearing',
    summary: 'Backend architecture, canonical data modeling, and multi-agent AI for the firm’s global margin & clearing platform.',
    highlights: [
      'Owned AWS hydration services (S3, Lambda, Step Functions, MSK, Aurora, Databricks) across 100+ CCPs.',
      'Automated collateral pledge/recall/swap APIs and live bank confirmations (16h → 40m daily ops).',
      'Built LangGraph multi-agent prod-issue RCA (Planner + Orchestrator LLMs + daily eval suite) and Copilot/Claude Code onboarding workflows (75% faster venue setup).',
    ],
    tags: ['Java', 'AWS', 'Kafka', 'LangGraph'],
  },
  {
    id: 'moveinsync',
    current: false,
    period: 'May – Aug 2024',
    role: 'Software Development Engineer II',
    org: 'MoveInSync',
    location: 'Bengaluru · WorkInSync',
    summary: 'Owned the enterprise B2B Visitor Management System for EMEA clients including Richemont.',
    highlights: [
      'Led requirements, architecture, delivery, and production support while mentoring 3 engineers.',
      'Shipped affiliate invitations, QR/POS visitor check-in, and automated RSVP workflows.',
    ],
    tags: ['Java', 'Spring Boot', 'QR / POS'],
  },
  {
    id: 'ms-fte',
    current: false,
    period: 'Aug 2021 – May 2024',
    role: 'Technology Analyst → Associate → Senior Associate',
    org: 'Morgan Stanley',
    location: 'Bengaluru · Platform Engineering',
    award: 'GRIT Award — Grassroots Innovation in Technology',
    summary: 'Built high-throughput ETL loaders, distributed Kafka trade processors, and CI/observability benchmarks.',
    highlights: [
      'Multi-partitioned Spring Batch loader: 5× speed (100M rows / 30m) and 80% less RAM (15 GB → 3 GB).',
      'Replaced legacy MQs with auto-scaled Kafka processing up to 20M+ trades (3× capacity).',
      'Standardized Prometheus, Grafana, Micrometer, Sonar, and Jenkins Blue-Green pipelines.',
    ],
    tags: ['Java', 'Spring Batch', 'Kafka', 'Prometheus'],
  },
  {
    id: 'ms-intern',
    current: false,
    period: 'May – Jul 2020',
    role: 'Technology Summer Analyst (Intern)',
    org: 'Morgan Stanley',
    location: 'Bengaluru',
    summary: 'Built an NLP observability chatbot promoted to production post-internship (92% query accuracy).',
    highlights: [
      'Integrated Stanford CoreNLP with the ELK Stack for automated log querying and faster MTTR.',
    ],
    tags: ['CoreNLP', 'ELK Stack'],
  },
  {
    id: 'mnnit',
    current: false,
    period: '2017 – 2021',
    role: 'B.Tech — Computer Science & Engineering',
    org: 'MNNIT Allahabad',
    location: 'Prayagraj · CGPA 8.8 / 10',
    summary: 'Foundations in algorithms, operating systems, DBMS, networking, and distributed computing.',
    highlights: [
      'Coursework: DSA, OS, DBMS, Computer Networks, Distributed Computing, Design Patterns.',
    ],
    tags: ['DSA', 'OS', 'DBMS', 'CGPA 8.8'],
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
    items: ['LangGraph', 'LangChain', 'Multi-Agent Systems', 'Planner / Orchestrator LLMs', 'MCP', 'Agent Memory', 'Agent Eval Suites', 'Context Engineering', 'Claude Code', 'GitHub Copilot', 'Amazon Textract / DocAI'],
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
