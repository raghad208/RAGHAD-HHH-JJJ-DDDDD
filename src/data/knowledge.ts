import { CommandDefinition } from '../types';

export const SLASH_COMMANDS: CommandDefinition[] = [
  { command: '/help', label: 'Help Directory', description: 'Display all available commands and usage notes.', category: 'Workspace' },
  { command: '/menu', label: 'Main Dashboard', description: 'Return to the main Command Center dashboard.', category: 'Navigation', targetView: 'dashboard' },
  { command: '/code', label: 'Code Generator', description: 'Generate organized source code for a specification.', category: 'Engineering', promptTemplate: 'Generate clean, well-structured production code for: ' },
  { command: '/debug', label: 'Debug Assistant', description: 'Analyze error messages, trace causes, and propose fixes.', category: 'Engineering', promptTemplate: 'Debug this error and explain the root cause and fix:\n' },
  { command: '/explain', label: 'Concept Explainer', description: 'Explain technical topics, code, or architectures clearly.', category: 'Engineering', promptTemplate: 'Explain clearly with practical examples: ' },
  { command: '/optimize', label: 'Code Optimizer', description: 'Improve performance, complexity, and memory usage.', category: 'Engineering', promptTemplate: 'Optimize the following code for speed, clarity, and maintainability:\n' },
  { command: '/review', label: 'Code Reviewer', description: 'Review source code for readability, bugs, and security.', category: 'Engineering', promptTemplate: 'Perform a thorough code review covering correctness, maintainability, and security:\n' },
  { command: '/build', label: 'Project Builder', description: 'Plan milestones, folder structure, and implementation steps.', category: 'Engineering', promptTemplate: 'Design a complete build plan, architecture, and implementation roadmap for: ' },
  { command: '/status', label: 'Assistant Status', description: 'Display real backend health and workspace status.', category: 'Workspace' },
  { command: '/security', label: 'Security Lab', description: 'Open the authorized cybersecurity learning laboratory.', category: 'Security', targetView: 'security' },
  { command: '/network', label: 'Network Analysis', description: 'Analyze protocols, DNS, routing, and network concepts.', category: 'Security', promptTemplate: 'Analyze this networking question or configuration defensively:\n' },
  { command: '/python', label: 'Python Mode', description: 'Start Python engineering assistance.', category: 'Platforms', promptTemplate: 'Provide a clean Python 3 solution with type hints and best practices for: ' },
  { command: '/javascript', label: 'JavaScript Mode', description: 'Start modern JavaScript / TypeScript assistance.', category: 'Platforms', promptTemplate: 'Provide a modern ES2022+ JavaScript solution for: ' },
  { command: '/web', label: 'Web Studio', description: 'Open web development assistance and live studio.', category: 'Platforms', targetView: 'webstudio' },
  { command: '/android', label: 'Android Studio', description: 'Open Android, Kotlin, and Flutter guidance.', category: 'Platforms', targetView: 'android' },
  { command: '/api', label: 'API Architect', description: 'Design REST/GraphQL endpoints, auth, and schemas.', category: 'Platforms', promptTemplate: 'Design a secure REST API specification (endpoints, schemas, auth, error codes) for: ' },
  { command: '/database', label: 'Database Architect', description: 'Design relational/NoSQL schemas, indexes, and queries.', category: 'Platforms', promptTemplate: 'Design a normalized database schema, relationships, indexes, and key queries for: ' },
  { command: '/reset', label: 'Reset Workspace', description: 'Reset the active command workspace (asks confirmation).', category: 'Workspace' },
];

export const PROGRAMMING_LANGUAGES = [
  'Python',
  'JavaScript',
  'TypeScript',
  'C',
  'C++',
  'C#',
  'Java',
  'PHP',
  'Kotlin',
  'Dart',
  'SQL',
  'HTML',
  'CSS',
] as const;

export const DEV_FRAMEWORKS = [
  'None / Vanilla',
  'React',
  'Next.js',
  'Node.js',
  'Flutter',
  'Django',
  'Flask',
  '.NET',
  'Unity',
] as const;

export interface CodeLabAction {
  id: string;
  label: string;
  description: string;
  instruction: string;
}

export const CODE_LAB_ACTIONS: CodeLabAction[] = [
  { id: 'generate', label: 'Generate Code', description: 'Create complete source code from requirements', instruction: 'Generate complete, clean, production-ready source code following idiomatic conventions.' },
  { id: 'explain', label: 'Explain Line by Line', description: 'Walk through code behavior step by step', instruction: 'Explain the provided code line by line in clear, accessible language, noting data flow and edge cases.' },
  { id: 'syntax', label: 'Find Syntax Errors', description: 'Spot parser errors and typos', instruction: 'Carefully inspect the code for syntax errors, missing imports, type mismatches, and typos. Provide corrected code.' },
  { id: 'logic', label: 'Detect Logic Issues', description: 'Uncover bugs and edge-case flaws', instruction: 'Identify potential logical errors, off-by-one defects, unhandled nulls, race conditions, and edge-case bugs.' },
  { id: 'refactor', label: 'Refactor Code', description: 'Clean structure and reduce duplication', instruction: 'Refactor this code to improve readability, modularity, naming, and separation of concerns while keeping behavior identical.' },
  { id: 'optimize', label: 'Optimize Performance', description: 'Lower complexity and memory overhead', instruction: 'Analyze time and space complexity and provide an optimized version with concrete rationale.' },
  { id: 'reusable', label: 'Reusable Functions', description: 'Extract modular helper utilities', instruction: 'Extract clean, well-typed reusable functions/modules with clear contracts and docstrings.' },
  { id: 'architecture', label: 'Design Architecture', description: 'Plan layers, modules, and interfaces', instruction: 'Design the software architecture, module boundaries, data flow, and folder structure for this feature or snippet.' },
  { id: 'docs', label: 'Generate Documentation', description: 'Write technical docs and usage examples', instruction: 'Generate clear API documentation, parameter descriptions, and practical usage examples in Markdown.' },
  { id: 'testing', label: 'Testing Strategy', description: 'Design unit, integration, and edge tests', instruction: 'Create a comprehensive testing strategy with concrete unit test cases, edge cases, and verification steps. Do not pretend tests were executed.' },
];

export const CODE_STARTER_SNIPPETS: Record<string, string> = {
  Python: `def normalize_log_line(line: str) -> dict | None:
    parts = line.strip().split(" ", 3)
    if len(parts) < 4:
        return None
    timestamp, level, service, message = parts
    return {
        "timestamp": timestamp,
        "level": level.upper(),
        "service": service,
        "message": message,
    }`,
  TypeScript: `export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<ApiResult<T>> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    return { ok: false, error: \`HTTP \${response.status}\` };
  }
  const data = (await response.json()) as T;
  return { ok: true, data };
}`,
  JavaScript: `export function debounce(fn, delayMs = 200) {
  let timerId = null;
  return (...args) => {
    if (timerId !== null) clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delayMs);
  };
}`,
  SQL: `SELECT
  p.id,
  p.name,
  COUNT(t.id) AS total_tasks,
  SUM(CASE WHEN t.completed THEN 1 ELSE 0 END) AS done_tasks
FROM projects p
LEFT JOIN project_tasks t ON t.project_id = p.id
GROUP BY p.id, p.name
ORDER BY p.updated_at DESC;`,
};

export interface SecurityLesson {
  id: string;
  title: string;
  focus: string;
  summary: string;
  concepts: string[];
  checklist: string[];
  prompt: string;
}

export const SECURITY_LESSONS: SecurityLesson[] = [
  {
    id: 'fundamentals',
    title: 'Cybersecurity Fundamentals',
    focus: 'Core principles',
    summary: 'Confidentiality, Integrity, and Availability (CIA triad), defense-in-depth, least privilege, and risk management.',
    concepts: ['CIA Triad', 'Attack surface & threat vectors', 'Zero Trust principles', 'Least privilege & separation of duties'],
    checklist: ['Inventory assets and data sensitivity', 'Apply least privilege to every identity', 'Layer preventive, detective, and recovery controls', 'Keep software and dependencies patched'],
    prompt: 'Explain the CIA triad and defense-in-depth with practical examples for a small web application.',
  },
  {
    id: 'networking',
    title: 'Networking Fundamentals',
    focus: 'Protocols & traffic',
    summary: 'OSI vs TCP/IP models, IPv4/IPv6 addressing, routing, NAT, TCP three-way handshake, UDP, DNS, and TLS.',
    concepts: ['TCP vs UDP trade-offs', 'Subnetting & CIDR notation', 'DNS resolution chain', 'TLS 1.3 handshake overview'],
    checklist: ['Document exposed ports and services', 'Segment management interfaces from public networks', 'Require encrypted transit (TLS) for sensitive traffic', 'Verify firewall default-deny rules'],
    prompt: 'Walk through how DNS resolution, TCP handshake, and TLS negotiation work together when opening an HTTPS website.',
  },
  {
    id: 'linux',
    title: 'Linux Fundamentals',
    focus: 'OS hardening',
    summary: 'Filesystem hierarchy, POSIX permissions, systemd services, SSH hardening, audit logs, and package integrity.',
    concepts: ['rwx permissions & sticky bit', 'systemd units & journalctl', 'SSH key-based authentication', 'AppArmor / SELinux basics'],
    checklist: ['Disable root SSH password logins', 'Audit sudoers privileges regularly', 'Review listening sockets with ss -tulnp', 'Enable automatic security updates where suitable'],
    prompt: 'Provide a practical defensive checklist for hardening a fresh Ubuntu/Debian Linux server.',
  },
  {
    id: 'windows',
    title: 'Windows Security',
    focus: 'Enterprise endpoints',
    summary: 'Active Directory concepts, Windows Event Viewer IDs, PowerShell execution policies, Defender, and BitLocker.',
    concepts: ['ACL & NTFS permissions', 'Security Event Log IDs (4624, 4625, 4688)', 'UAC & credential isolation', 'Full-disk encryption (BitLocker)'],
    checklist: ['Use standard accounts for daily work', 'Enable multi-factor authentication on admin accounts', 'Centralize Windows Event Logs', 'Audit startup items and scheduled tasks'],
    prompt: 'Explain the most important Windows Security Event IDs defenders should monitor for authentication anomalies.',
  },
  {
    id: 'webapp',
    title: 'Web Application Security',
    focus: 'Full-stack defense',
    summary: 'Browser Same-Origin Policy, CORS, CSRF protections, output encoding, input validation, and secure cookies.',
    concepts: ['Same-Origin Policy & CORS', 'HttpOnly / Secure / SameSite cookies', 'Content Security Policy (CSP)', 'Server-side validation'],
    checklist: ['Validate and type-check all inputs server-side', 'Encode untrusted output in templates', 'Set strict security headers on responses', 'Scope CORS allowlists explicitly'],
    prompt: 'Explain how Same-Origin Policy, CORS, and CSRF tokens work together to protect browser applications.',
  },
  {
    id: 'owasp',
    title: 'OWASP Top 10',
    focus: 'Web risk taxonomy',
    summary: 'Systematic breakdown of the ten most critical web application security risks and how to engineer them out.',
    concepts: ['Broken Access Control', 'Cryptographic Failures', 'Injection (SQL, Command, XSS)', 'Security Misconfiguration & SSRF'],
    checklist: ['Enforce authorization on every server route', 'Use parameterized queries everywhere', 'Keep secrets out of source code and client bundles', 'Log and alert on security-relevant failures'],
    prompt: 'Summarize the OWASP Top 10 with concrete secure coding mitigations for a TypeScript/Node.js web application.',
  },
  {
    id: 'auth',
    title: 'Authentication & Authorization',
    focus: 'Identity controls',
    summary: 'Password hashing (Argon2id/scrypt), OAuth 2.0 + PKCE, OIDC, RBAC/ABAC models, and session lifecycle management.',
    concepts: ['Salted slow password hashes', 'RBAC vs ABAC authorization', 'OAuth 2.0 Authorization Code + PKCE', 'Session revocation & rotation'],
    checklist: ['Never store plaintext or reversible passwords', 'Rate-limit authentication endpoints', 'Validate token issuer, audience, and expiry', 'Verify resource ownership server-side'],
    prompt: 'Compare session cookies vs JWT access tokens and explain best practices for secure logout and rotation.',
  },
  {
    id: 'encryption',
    title: 'Encryption Fundamentals',
    focus: 'Cryptography basics',
    summary: 'Symmetric encryption (AES-GCM), asymmetric cryptography (RSA/ECDSA/Ed25519), cryptographic hashes, and key management.',
    concepts: ['Confidentiality vs integrity vs authenticity', 'AES-256-GCM authenticated encryption', 'SHA-256 vs password hashing', 'Key rotation & KMS practices'],
    checklist: ['Never roll custom cryptographic algorithms', 'Use CSPRNGs for tokens and nonces', 'Separate encryption keys from encrypted data', 'Rotate compromised or expiring keys promptly'],
    prompt: 'Explain the difference between encoding, hashing, symmetric encryption, and asymmetric encryption with real-world examples.',
  },
  {
    id: 'forensics',
    title: 'Digital Forensics',
    focus: 'Evidence & triage',
    summary: 'Evidence preservation, chain of custody, hash verification, timeline reconstruction, and log correlation.',
    concepts: ['Order of volatility', 'Cryptographic hashing for integrity', 'Artifact timelines (MAC times)', 'Read-only imaging workflow'],
    checklist: ['Preserve volatile memory before powering off when applicable', 'Compute SHA-256 hashes immediately on acquired copies', 'Document every handling step for chain of custody', 'Analyze copies rather than original evidence'],
    prompt: 'Outline a beginner-friendly digital forensics triage workflow for investigating a suspected unauthorized login on a server.',
  },
  {
    id: 'vuln',
    title: 'Vulnerability Assessment',
    focus: 'Discovery & prioritization',
    summary: 'Asset inventory, dependency scanning, CVSS scoring fundamentals, false-positive verification, and remediation tracking.',
    concepts: ['CVE / CWE identifiers', 'CVSS severity vectors', 'SAST vs DAST vs SCA', 'Risk-based patch prioritization'],
    checklist: ['Run automated dependency audits on CI', 'Verify exploitability in context before panic-patching', 'Track remediation owners and target dates', 'Retest patched systems to confirm closure'],
    prompt: 'Explain how to triage vulnerability scan results effectively using CVSS score, exposure, and asset criticality.',
  },
  {
    id: 'pentest',
    title: 'Penetration Testing Methodology',
    focus: 'Authorized assessments',
    summary: 'Structured lifecycle for authorized assessments: scoping, rules of engagement, discovery, validation, reporting, and retesting.',
    concepts: ['Written authorization & scope', 'Rules of engagement', 'Passive vs active reconnaissance', 'Executive & technical reporting'],
    checklist: ['Obtain signed written authorization before starting', 'Confirm out-of-scope systems and testing windows', 'Document reproducible proof safely without disruption', 'Deliver clear remediation steps and retest findings'],
    prompt: 'Walk through the standard phases of an authorized penetration test and what belongs in the final report.',
  },
  {
    id: 'bugbounty',
    title: 'Bug Bounty Fundamentals',
    focus: 'Responsible disclosure',
    summary: 'Reading program scope, avoiding duplicate submissions, writing high-signal reports, and ethical disclosure standards.',
    concepts: ['In-scope vs out-of-scope assets', 'Impact-focused reporting', 'Responsible disclosure timelines', 'Severity estimation'],
    checklist: ['Read every program rule and rate limit before testing', 'Never access or modify other users private data', 'Write concise reproduction steps with minimal proof', 'Communicate respectfully with triage teams'],
    prompt: 'Give a practical checklist for writing an effective, ethical bug bounty report that triagers can validate quickly.',
  },
  {
    id: 'ctf',
    title: 'Capture The Flag (CTF) Challenges',
    focus: 'Safe practice labs',
    summary: 'Learning paths for legal sandboxed CTF categories: web, crypto, forensics, reverse engineering, and Linux privilege concepts.',
    concepts: ['Jeopardy vs Attack-Defense formats', 'Structured note-taking during labs', 'Decoding & inspection fundamentals', 'Post-challenge writeups'],
    checklist: ['Practice strictly on legal training platforms or local VMs', 'Keep a clean lab notebook of hypotheses and commands', 'Learn the underlying root cause behind every flag', 'Write defensive takeaways after solving a challenge'],
    prompt: 'Design a beginner 4-week legal CTF practice plan covering Linux, web fundamentals, basic cryptography, and log forensics.',
  },
];

export interface PortEntry {
  port: number;
  protocol: string;
  transport: string;
  category: string;
  notes: string;
}

export const COMMON_PORTS: PortEntry[] = [
  { port: 21, protocol: 'FTP', transport: 'TCP', category: 'File Transfer', notes: 'Unencrypted credentials/data; prefer SFTP (22) or FTPS.' },
  { port: 22, protocol: 'SSH / SFTP', transport: 'TCP', category: 'Remote Admin', notes: 'Use key auth, disable root login, limit source IPs.' },
  { port: 25, protocol: 'SMTP', transport: 'TCP', category: 'Email', notes: 'Mail relay; configure SPF, DKIM, DMARC, and TLS.' },
  { port: 53, protocol: 'DNS', transport: 'UDP/TCP', category: 'Naming', notes: 'Restrict zone transfers (AXFR) and monitor recursion.' },
  { port: 80, protocol: 'HTTP', transport: 'TCP', category: 'Web', notes: 'Cleartext web traffic; redirect permanently to HTTPS (443).' },
  { port: 123, protocol: 'NTP', transport: 'UDP', category: 'Timing', notes: 'Critical for accurate logs and TLS certificate validity.' },
  { port: 143, protocol: 'IMAP', transport: 'TCP', category: 'Email', notes: 'Cleartext mail access; prefer IMAPS (993).' },
  { port: 389, protocol: 'LDAP', transport: 'TCP/UDP', category: 'Directory', notes: 'Prefer LDAPS (636) with certificate validation.' },
  { port: 443, protocol: 'HTTPS', transport: 'TCP/QUIC', category: 'Web', notes: 'TLS-encrypted web and API traffic; enforce strong ciphers.' },
  { port: 445, protocol: 'SMB', transport: 'TCP', category: 'File Sharing', notes: 'Never expose directly to the public internet.' },
  { port: 587, protocol: 'SMTP Submission', transport: 'TCP', category: 'Email', notes: 'Authenticated mail submission using STARTTLS.' },
  { port: 636, protocol: 'LDAPS', transport: 'TCP', category: 'Directory', notes: 'LDAP over TLS for encrypted directory queries.' },
  { port: 993, protocol: 'IMAPS', transport: 'TCP', category: 'Email', notes: 'Encrypted IMAP mailbox retrieval.' },
  { port: 1433, protocol: 'MSSQL', transport: 'TCP', category: 'Database', notes: 'Keep inside private network subnets behind app servers.' },
  { port: 3000, protocol: 'Dev Web Server', transport: 'TCP', category: 'Development', notes: 'Common local Node.js/React development port.' },
  { port: 3306, protocol: 'MySQL / MariaDB', transport: 'TCP', category: 'Database', notes: 'Bind to localhost or private VPC; require strong auth.' },
  { port: 3389, protocol: 'RDP', transport: 'TCP/UDP', category: 'Remote Admin', notes: 'Always protect behind VPN/bastion with MFA.' },
  { port: 5432, protocol: 'PostgreSQL', transport: 'TCP', category: 'Database', notes: 'Restrict pg_hba.conf, use TLS, never expose publicly.' },
  { port: 6379, protocol: 'Redis', transport: 'TCP', category: 'Cache', notes: 'Enable authentication/ACLs and bind to internal interfaces.' },
  { port: 8080, protocol: 'HTTP Alt', transport: 'TCP', category: 'Web / Proxy', notes: 'Common proxy or application server port.' },
  { port: 8443, protocol: 'HTTPS Alt', transport: 'TCP', category: 'Web / Admin', notes: 'Alternate TLS port often used for admin consoles.' },
  { port: 27017, protocol: 'MongoDB', transport: 'TCP', category: 'Database', notes: 'Enable auth and restrict network binding to internal subnet.' },
];

export const DNS_RECORDS = [
  { type: 'A', purpose: 'Maps a hostname to an IPv4 address (e.g., 93.184.216.34).' },
  { type: 'AAAA', purpose: 'Maps a hostname to a 128-bit IPv6 address.' },
  { type: 'CNAME', purpose: 'Creates an alias pointing one domain name to another canonical domain.' },
  { type: 'MX', purpose: 'Specifies mail exchange servers responsible for receiving email for a domain.' },
  { type: 'TXT', purpose: 'Stores arbitrary text metadata, commonly used for SPF, DKIM, DMARC, and domain verification.' },
  { type: 'NS', purpose: 'Identifies the authoritative nameservers for the DNS zone.' },
  { type: 'PTR', purpose: 'Reverse DNS record mapping an IP address back to a hostname.' },
  { type: 'CAA', purpose: 'Restricts which Certificate Authorities (CAs) are allowed to issue TLS certificates for the domain.' },
  { type: 'SRV', purpose: 'Defines hostnames and ports for specific services (e.g., VoIP, directory services).' },
];

export interface DevToolSpec {
  id: string;
  name: string;
  description: string;
  inputLabel: string;
  inputPlaceholder: string;
  secondaryLabel?: string;
  secondaryPlaceholder?: string;
  contextOptions?: string[];
  taskPrompt: string;
}

export const DEVELOPER_TOOLS: DevToolSpec[] = [
  {
    id: 'code-gen',
    name: 'Code Generator',
    description: 'Generate clean, structured source code based on technical requirements.',
    inputLabel: 'Feature or module requirements',
    inputPlaceholder: 'Example: Build a TypeScript Express middleware that validates JSON body schemas and returns clean 400 error payloads.',
    secondaryLabel: 'Target language / stack',
    secondaryPlaceholder: 'e.g., TypeScript, Express, Node.js',
    taskPrompt: 'Code Generator: Produce organized, well-commented source code, folder layout, and usage instructions.',
  },
  {
    id: 'bug-analyzer',
    name: 'Bug Analyzer',
    description: 'Diagnose error messages, stack traces, and likely root causes.',
    inputLabel: 'Error message or stack trace',
    inputPlaceholder: 'Paste the compiler error, runtime exception, or failing output here.',
    secondaryLabel: 'Relevant code or environment context',
    secondaryPlaceholder: 'Paste the surrounding function, Node/Python version, or steps that trigger the issue.',
    taskPrompt: 'Bug Analyzer: Identify probable root causes, rank them by likelihood, explain why the failure happens, and propose verified fixes. Never pretend you ran the code.',
  },
  {
    id: 'code-reviewer',
    name: 'Code Reviewer',
    description: 'Evaluate readability, architecture, maintainability, and security hygiene.',
    inputLabel: 'Source code to review',
    inputPlaceholder: 'Paste a module, function, or diff for structured engineering review.',
    secondaryLabel: 'Review focus (optional)',
    secondaryPlaceholder: 'e.g., security, concurrency, React performance, TypeScript strictness',
    taskPrompt: 'Code Reviewer: Review readability, structure, edge cases, maintainability, and security. Present findings by severity with improved code examples.',
  },
  {
    id: 'ui-architect',
    name: 'UI Architect',
    description: 'Design accessible interfaces, layout grids, and component hierarchies.',
    inputLabel: 'Interface or workflow goal',
    inputPlaceholder: 'Example: Design a multi-tenant billing settings view with clear invoice tables, plan comparison, and accessible keyboard navigation.',
    secondaryLabel: 'Platform / design constraints',
    secondaryPlaceholder: 'e.g., React + Tailwind CSS, desktop-first responsive, dark/light themes',
    taskPrompt: 'UI Architect: Provide layout hierarchy, component tree, state model, responsive breakpoints, accessibility requirements, and a starter UI snippet.',
  },
  {
    id: 'api-architect',
    name: 'API Architect',
    description: 'Plan endpoints, authentication flows, request payloads, and error contracts.',
    inputLabel: 'System or service requirements',
    inputPlaceholder: 'Example: Design a REST API for a team issue tracker with projects, issues, comments, pagination, and role-based access.',
    secondaryLabel: 'Auth & protocol preferences',
    secondaryPlaceholder: 'e.g., REST JSON, OAuth2/JWT, cursor pagination',
    taskPrompt: 'API Architect: Design clean endpoints (method + path), request/response JSON schemas, authentication/authorization rules, validation, rate limits, and error codes.',
  },
  {
    id: 'db-architect',
    name: 'Database Architect',
    description: 'Design normalized schemas, relationships, indexes, and key queries.',
    inputLabel: 'Domain entities and access patterns',
    inputPlaceholder: 'Example: Users belong to workspaces, create projects, assign tasks with due dates, and record immutable audit logs.',
    secondaryLabel: 'Database engine',
    secondaryPlaceholder: 'e.g., PostgreSQL, SQLite, MySQL, MongoDB, Firestore',
    taskPrompt: 'Database Architect: Propose tables/collections, column types, constraints, foreign keys, indexing strategy, migration notes, and common queries.',
  },
  {
    id: 'project-planner',
    name: 'Project Planner',
    description: 'Break large software initiatives into milestones and actionable tasks.',
    inputLabel: 'Project goal and scope',
    inputPlaceholder: 'Example: Launch an offline-capable mobile inventory scanner synced to a cloud dashboard within 6 weeks.',
    secondaryLabel: 'Team size / timeline / stack',
    secondaryPlaceholder: 'e.g., 2 developers, 6 weeks, Flutter + PostgreSQL',
    taskPrompt: 'Project Planner: Break the project into phased milestones, concrete tasks, dependencies, technical risks, MVP cutline, and testing gates.',
  },
  {
    id: 'doc-generator',
    name: 'Documentation Generator',
    description: 'Generate README files, setup guides, and API documentation.',
    inputLabel: 'Code, API, or project overview',
    inputPlaceholder: 'Describe your project, CLI commands, environment variables, or paste key module exports.',
    secondaryLabel: 'Documentation type',
    secondaryPlaceholder: 'e.g., README.md, Architecture Decision Record, Onboarding Guide',
    taskPrompt: 'Documentation Generator: Produce crisp, accurate Markdown documentation including overview, prerequisites, installation, configuration, usage examples, and troubleshooting.',
  },
];

export interface WebTemplate {
  id: string;
  name: string;
  category: string;
  html: string;
}

export const WEB_TEMPLATES: WebTemplate[] = [
  {
    id: 'landing',
    name: 'Product Landing Page',
    category: 'Marketing',
    html: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Sentinel Docs</title>
<style>
  :root { --bg: #070709; --surface: #121216; --text: #ffffff; --muted: #a1a1aa; --accent: #dc143c; --border: #27272a; }
  body.light { --bg: #f8f9fa; --surface: #ffffff; --text: #111827; --muted: #4b5563; --accent: #dc143c; --border: #e5e7eb; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }
  header { max-width: 1080px; margin: 0 auto; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border); }
  .brand { font-weight: 700; letter-spacing: 0.04em; }
  nav { display: flex; gap: 20px; align-items: center; }
  nav a { color: var(--muted); text-decoration: none; font-size: 14px; }
  button { background: var(--accent); color: #fff; border: none; padding: 10px 18px; border-radius: 6px; font-weight: 600; cursor: pointer; }
  button.ghost { background: transparent; color: var(--text); border: 1px solid var(--border); }
  main { max-width: 1080px; margin: 0 auto; padding: 64px 24px; }
  h1 { font-size: clamp(2rem, 4vw, 3.25rem); line-height: 1.15; max-width: 16ch; margin-bottom: 16px; }
  .lead { color: var(--muted); max-width: 56ch; margin-bottom: 28px; font-size: 1.05rem; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin-top: 56px; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 22px; }
  .card h3 { font-size: 1.05rem; margin-bottom: 8px; }
  .card p { color: var(--muted); font-size: 0.92rem; }
</style>
</head>
<body>
  <header>
    <span class="brand">SENTINEL</span>
    <nav>
      <a href="#features">Features</a>
      <a href="#docs">Docs</a>
      <button class="ghost" onclick="document.body.classList.toggle('light')">Toggle theme</button>
    </nav>
  </header>
  <main>
    <h1>Developer documentation built for clarity.</h1>
    <p class="lead">Ship responsive, accessible technical portals with structured API references and clean versioning.</p>
    <button onclick="this.textContent='Template Ready'">Get Started</button>
    <section id="features" class="grid">
      <div class="card"><h3>Responsive layout</h3><p>Fluid grid architecture that adapts cleanly across mobile, tablet, and desktop screens.</p></div>
      <div class="card"><h3>Accessible defaults</h3><p>High-contrast typography, semantic landmarks, and keyboard-visible focus states.</p></div>
      <div class="card"><h3>Theme switching</h3><p>Switch seamlessly between dark and light palettes using semantic CSS variables.</p></div>
    </section>
  </main>
</body>
</html>`,
  },
  {
    id: 'login',
    name: 'Login & Registration UI',
    category: 'Authentication',
    html: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Account Access</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, sans-serif; min-height: 100vh; background: #070709; color: #fff; display: grid; place-items: center; padding: 20px; }
  .card { width: 100%; max-width: 400px; background: #121216; border: 1px solid #26262c; border-radius: 12px; padding: 28px; }
  h1 { font-size: 1.4rem; margin-bottom: 6px; }
  p { color: #999; font-size: 0.9rem; margin-bottom: 20px; }
  label { display: block; font-size: 0.85rem; margin-bottom: 6px; color: #ddd; }
  input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #303038; background: #0a0a0d; color: #fff; margin-bottom: 14px; font-size: 0.95rem; }
  input:focus { outline: 2px solid #ff3030; border-color: transparent; }
  button { width: 100%; padding: 11px; border: none; border-radius: 8px; background: #dc143c; color: #fff; font-weight: 600; cursor: pointer; font-size: 0.95rem; }
  .msg { margin-top: 12px; font-size: 0.85rem; color: #ff6b6b; min-height: 18px; }
  .toggle { background: none; border: none; color: #ff6b6b; padding: 0; margin-top: 14px; font-size: 0.85rem; cursor: pointer; width: auto; }
</style>
</head>
<body>
  <main class="card">
    <h1 id="title">Sign in</h1>
    <p id="subtitle">Demo client-side form validation only (no backend auth).</p>
    <form id="form" novalidate>
      <div id="nameWrap" style="display:none">
        <label for="name">Full name</label>
        <input id="name" type="text" placeholder="Alex Rivera" />
      </div>
      <label for="email">Email address</label>
      <input id="email" type="email" required placeholder="dev@example.com" />
      <label for="password">Password</label>
      <input id="password" type="password" required minlength="8" placeholder="Minimum 8 characters" />
      <button id="submitBtn" type="submit">Continue</button>
      <div id="msg" class="msg" role="status" aria-live="polite"></div>
    </form>
    <button class="toggle" id="switchMode" type="button">Create an account instead</button>
  </main>
  <script>
    let register = false;
    const form = document.getElementById('form');
    const msg = document.getElementById('msg');
    document.getElementById('switchMode').onclick = (e) => {
      register = !register;
      document.getElementById('title').textContent = register ? 'Create account' : 'Sign in';
      document.getElementById('nameWrap').style.display = register ? 'block' : 'none';
      document.getElementById('submitBtn').textContent = register ? 'Register' : 'Continue';
      e.target.textContent = register ? 'Back to sign in' : 'Create an account instead';
      msg.textContent = '';
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const pw = document.getElementById('password').value;
      if (!email.includes('@')) { msg.style.color = '#ff6b6b'; msg.textContent = 'Enter a valid email address.'; return; }
      if (pw.length < 8) { msg.style.color = '#ff6b6b'; msg.textContent = 'Password must be at least 8 characters.'; return; }
      msg.style.color = '#6ee7b7';
      msg.textContent = 'Validation passed (preview only — no data was transmitted).';
    };
  </script>
</body>
</html>`,
  },
  {
    id: 'dashboard',
    name: 'Admin Dashboard Shell',
    category: 'Workspace',
    html: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Operations Console</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, sans-serif; background: #060607; color: #fff; display: grid; grid-template-columns: 220px 1fr; min-height: 100vh; }
  aside { background: #101012; border-right: 1px solid #222; padding: 20px; }
  aside h2 { font-size: 1rem; margin-bottom: 18px; color: #ff4d4d; }
  aside a { display: block; color: #a1a1aa; text-decoration: none; padding: 8px 10px; border-radius: 6px; font-size: 0.9rem; margin-bottom: 4px; }
  aside a.active, aside a:hover { background: #1c1c21; color: #fff; }
  main { padding: 28px; }
  h1 { font-size: 1.5rem; margin-bottom: 18px; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 24px; }
  .stat { background: #111; border: 1px solid #222; border-radius: 10px; padding: 16px; }
  .stat .label { font-size: 0.8rem; color: #999; }
  .stat .val { font-size: 1.6rem; font-weight: 700; margin-top: 6px; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; background: #111; border: 1px solid #222; border-radius: 10px; overflow: hidden; }
  th, td { text-align: left; padding: 12px 14px; border-bottom: 1px solid #1f1f22; font-size: 0.9rem; }
  th { color: #999; font-weight: 500; }
</style>
</head>
<body>
  <aside>
    <h2>OPS PANEL</h2>
    <a class="active" href="#">Overview</a>
    <a href="#">Users</a>
    <a href="#">Billing</a>
    <a href="#">Audit Logs</a>
  </aside>
  <main>
    <h1>Workspace Overview (Template Data)</h1>
    <div class="stats">
      <div class="stat"><div class="label">Sample Accounts</div><div class="val">142</div></div>
      <div class="stat"><div class="label">Open Tickets</div><div class="val">9</div></div>
      <div class="stat"><div class="label">Monthly Exports</div><div class="val">28</div></div>
    </div>
    <table>
      <thead><tr><th>Account</th><th>Role</th><th>Region</th></tr></thead>
      <tbody>
        <tr><td>Northgate Studio</td><td>Owner</td><td>EU-Central</td></tr>
        <tr><td>Fieldworks Lab</td><td>Editor</td><td>US-East</td></tr>
        <tr><td>Kestrel Systems</td><td>Viewer</td><td>AP-South</td></tr>
      </tbody>
    </table>
  </main>
</body>
</html>`,
  },
];

export const ANDROID_TOPICS = [
  { id: 'kotlin-arch', title: 'Kotlin MVVM + Clean Architecture', stack: 'Kotlin', description: 'StateFlow, ViewModel, Repository pattern, Hilt DI, and unidirectional data flow.', prompt: 'Create a clean Kotlin Android MVVM + Repository boilerplate using StateFlow, ViewModel, and Jetpack Compose for loading a list of items with loading/error states.' },
  { id: 'flutter-arch', title: 'Flutter Architecture & State', stack: 'Flutter', description: 'Feature-first folder structure, Riverpod/Provider patterns, and immutable models.', prompt: 'Design a scalable Flutter feature-first project architecture with Riverpod state management and repository abstraction.' },
  { id: 'auth', title: 'Mobile Authentication System', stack: 'Kotlin / Flutter', description: 'Token storage via EncryptedSharedPreferences / Flutter Secure Storage, biometric prompts, and refresh interceptors.', prompt: 'Provide best-practice architecture and code for mobile authentication including secure token storage, refresh handling, and logout cleanup.' },
  { id: 'database', title: 'Local Database Integration', stack: 'Room / Drift', description: 'Offline-first persistence, schema migrations, indexing, and reactive queries.', prompt: 'Show how to design an offline-first local database with Room (Kotlin) including entities, DAO queries, and safe migration strategy.' },
  { id: 'api', title: 'REST API Integration', stack: 'Retrofit / Dio', description: 'Typed DTOs, timeout configuration, retry policies, and error mapping.', prompt: 'Create a resilient API client layer with typed error handling, timeouts, and clean DTO-to-domain mapping for Android.' },
  { id: 'ui', title: 'Material 3 & Adaptive UI', stack: 'Compose / Flutter', description: 'Dark/light theme tokens, accessible touch targets (48dp+), and tablet layouts.', prompt: 'Design an accessible dark/light Material 3 theme token setup and responsive scaffold layout in Jetpack Compose.' },
  { id: 'performance', title: 'Performance Optimization', stack: 'Kotlin / Flutter', description: 'Reducing recompositions/rebuilds, image caching, startup profiling, and memory leak checks.', prompt: 'Provide a practical checklist for diagnosing UI jank, excessive rebuilds/recompositions, and memory leaks in mobile apps.' },
  { id: 'testing', title: 'Unit & Instrumentation Testing', stack: 'JUnit / Flutter Test', description: 'Testing ViewModels, repositories, fake API layers, and critical UI journeys.', prompt: 'Write a testing strategy and sample unit tests covering loading, success, and error states for an Android feature.' },
  { id: 'apk', title: 'APK & App Bundle Build Guide', stack: 'Gradle / CLI', description: 'Release signing, ProGuard/R8 shrinking, versioning, and build verification.', prompt: 'Explain the exact step-by-step workflow to configure release signing, R8 shrinking, and generate a verified signed APK and AAB.' },
];

export const AI_LAB_TOPICS = [
  { id: 'architecture', title: 'AI Application Architecture', summary: 'Prompt pipelines, server-side orchestration, rate limiting, fallbacks, and evaluation loops.', prompt: 'Design a production architecture for an AI-powered developer web application including API gateway, caching, streaming, and error recovery.' },
  { id: 'ml-fundamentals', title: 'Machine Learning Fundamentals', summary: 'Supervised vs unsupervised learning, train/val/test splits, overfitting, and evaluation metrics.', prompt: 'Explain supervised learning, overfitting, precision vs recall, and cross-validation in clear practical terms.' },
  { id: 'neural-networks', title: 'Neural Networks & Transformers', summary: 'Weights, activation functions, backpropagation, embeddings, and self-attention.', prompt: 'Explain how transformer self-attention works intuitively for a software engineer without heavy calculus.' },
  { id: 'nlp', title: 'Natural Language Processing', summary: 'Tokenization, semantic embeddings, retrieval-augmented generation (RAG), and structured extraction.', prompt: 'Walk through how to build a clean RAG pipeline including chunking, embeddings, retrieval scoring, and citation grounding.' },
  { id: 'vision', title: 'Computer Vision Basics', summary: 'Classification, object detection, OCR, multimodal inputs, and latency optimization.', prompt: 'Compare traditional computer vision pipelines with modern multimodal vision models and explain when to use each.' },
  { id: 'api-integration', title: 'AI API Integration Patterns', summary: 'Server-side proxy endpoints, SSE streaming, structured JSON outputs, and safe secret storage.', prompt: 'Show the recommended pattern for integrating a server-side AI SDK with streaming responses, retries, and clean error states.' },
  { id: 'chatbots', title: 'Chatbot & Agent Engineering', summary: 'Conversation memory strategies, tool/function calling, guardrails, and user feedback loops.', prompt: 'Design a reliable tool-calling assistant architecture with bounded context memory and clear failure fallbacks.' },
  { id: 'prompt-eng', title: 'Prompt Engineering Lab', summary: 'System instructions, few-shot framing, output schemas, constraints, and iterative evaluation.', prompt: 'Provide a structured framework for writing, testing, and refining system prompts for code generation and review tasks.' },
];

export const SYSTEM_ANALYSIS_GUIDES = [
  { id: 'os', title: 'Operating System Fundamentals', prompt: 'Explain how an OS manages processes, threads, virtual memory, syscalls, and permissions across Linux and Windows.' },
  { id: 'hardware', title: 'Hardware Architecture', prompt: 'Explain CPU cores/threads, L1-L3 cache, RAM bandwidth, NVMe vs SATA storage, and how bottlenecks manifest in developer builds.' },
  { id: 'memory', title: 'Memory Usage Concepts', prompt: 'Explain RSS, heap vs stack, garbage collection pauses, virtual memory paging, and how to diagnose memory leaks.' },
  { id: 'storage', title: 'Storage Analysis & Cleanup', prompt: 'Provide safe methods to inspect disk usage, large build caches, and filesystem health on Linux and Windows.' },
  { id: 'network', title: 'Network Configuration Concepts', prompt: 'Explain DNS, DHCP, default gateways, subnet masks, NAT, and safe diagnostic commands (ping, traceroute, dig, ip/ipconfig).' },
  { id: 'processes', title: 'Running Processes & Services', prompt: 'Explain process trees, CPU/IO wait, zombie processes, systemd/Windows Services, and safe inspection tools.' },
  { id: 'windows', title: 'Windows Troubleshooting Guide', prompt: 'Provide a methodical Windows developer troubleshooting checklist for PATH issues, WSL2, port conflicts, and build failures.' },
  { id: 'linux', title: 'Linux Troubleshooting Guide', prompt: 'Provide a methodical Linux troubleshooting guide for permission errors, port binding conflicts, disk full issues, and systemd failures.' },
  { id: 'env', title: 'Environment Configuration', prompt: 'Explain best practices for managing .env files, PATH precedence, Node/Python version managers, and keeping secrets out of git.' },
];
