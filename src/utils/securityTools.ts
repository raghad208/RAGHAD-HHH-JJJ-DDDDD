export interface HeaderCheckResult {
  name: string;
  present: boolean;
  value?: string;
  status: 'Pass' | 'Warning' | 'Missing';
  guidance: string;
}

export interface ParsedHttpRequest {
  method: string;
  target: string;
  version: string;
  headers: Array<{ key: string; value: string }>;
  queryParams: Array<{ key: string; value: string }>;
  body: string;
  findings: string[];
}

export function parseHttpRequest(raw: string): ParsedHttpRequest {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    throw new Error('Paste a raw HTTP request to analyze.');
  }
  const [headPart, ...bodyParts] = normalized.split('\n\n');
  const lines = headPart.split('\n').map((l) => l.trimEnd());
  const requestLine = lines[0] ?? '';
  const match = requestLine.match(/^([A-Z]+)\s+(\S+)\s+(HTTP\/[0-9.]+)$/i);
  if (!match) {
    throw new Error('Invalid request line. Expected format: GET /path HTTP/1.1');
  }

  const [, method, target, version] = match;
  const headers: Array<{ key: string; value: string }> = [];
  for (let i = 1; i < lines.length; i++) {
    const idx = lines[i].indexOf(':');
    if (idx > 0) {
      headers.push({
        key: lines[i].slice(0, idx).trim(),
        value: lines[i].slice(idx + 1).trim(),
      });
    }
  }

  const queryParams: Array<{ key: string; value: string }> = [];
  const qIndex = target.indexOf('?');
  if (qIndex >= 0) {
    const params = new URLSearchParams(target.slice(qIndex + 1));
    params.forEach((value, key) => {
      queryParams.push({ key, value });
    });
  }

  const findings: string[] = [];
  const sensitiveParamRe = /(pass|pwd|secret|token|apikey|api_key|jwt|session|auth)/i;
  for (const p of queryParams) {
    if (sensitiveParamRe.test(p.key)) {
      findings.push(`Sensitive-looking query parameter "${p.key}" detected. Avoid sending secrets in URLs (they get logged).`);
    }
  }
  if (!headers.some((h) => h.key.toLowerCase() === 'host')) {
    findings.push('Missing Host header (required in HTTP/1.1 requests).');
  }
  if (headers.some((h) => h.key.toLowerCase() === 'authorization' && h.value.toLowerCase().startsWith('basic '))) {
    findings.push('HTTP Basic authentication detected. Ensure the request is strictly protected by TLS (HTTPS).');
  }
  const hasOrigin = headers.some((h) => h.key.toLowerCase() === 'origin');
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase()) && !hasOrigin) {
    findings.push('State-changing request has no Origin header; verify CSRF protections on cookie-authenticated APIs.');
  }

  return {
    method: method.toUpperCase(),
    target,
    version: version.toUpperCase(),
    headers,
    queryParams,
    body: bodyParts.join('\n\n'),
    findings,
  };
}

export interface ParsedHttpResponse {
  version: string;
  statusCode: number;
  statusText: string;
  headers: Array<{ key: string; value: string }>;
  cookieNotes: string[];
  body: string;
}

export function parseHttpResponse(raw: string): ParsedHttpResponse {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    throw new Error('Paste a raw HTTP response to analyze.');
  }
  const [headPart, ...bodyParts] = normalized.split('\n\n');
  const lines = headPart.split('\n');
  const statusLine = lines[0]?.trim() ?? '';
  const match = statusLine.match(/^(HTTP\/[0-9.]+)\s+(\d{3})(?:\s+(.*))?$/i);
  if (!match) {
    throw new Error('Invalid status line. Expected format: HTTP/1.1 200 OK');
  }

  const headers: Array<{ key: string; value: string }> = [];
  const cookieNotes: string[] = [];
  for (let i = 1; i < lines.length; i++) {
    const idx = lines[i].indexOf(':');
    if (idx > 0) {
      const key = lines[i].slice(0, idx).trim();
      const value = lines[i].slice(idx + 1).trim();
      headers.push({ key, value });
      if (key.toLowerCase() === 'set-cookie') {
        const lower = value.toLowerCase();
        const name = value.split('=')[0]?.trim() || 'cookie';
        const missing: string[] = [];
        if (!lower.includes('httponly')) missing.push('HttpOnly');
        if (!lower.includes('secure')) missing.push('Secure');
        if (!lower.includes('samesite=')) missing.push('SameSite');
        cookieNotes.push(
          missing.length === 0
            ? `Cookie "${name}" includes HttpOnly, Secure, and SameSite flags.`
            : `Cookie "${name}" is missing attribute(s): ${missing.join(', ')}.`
        );
      }
    }
  }

  return {
    version: match[1].toUpperCase(),
    statusCode: Number(match[2]),
    statusText: (match[3] || '').trim() || 'Status',
    headers,
    cookieNotes,
    body: bodyParts.join('\n\n'),
  };
}

export function inspectSecurityHeaders(rawHeaders: string): HeaderCheckResult[] {
  const map = new Map<string, string>();
  rawHeaders
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line) => {
      const idx = line.indexOf(':');
      if (idx > 0) {
        map.set(line.slice(0, idx).trim().toLowerCase(), line.slice(idx + 1).trim());
      }
    });

  if (map.size === 0) {
    throw new Error('Enter at least one header line in "Header-Name: value" format.');
  }

  const results: HeaderCheckResult[] = [];
  const check = (name: string, key: string, evaluate: (val: string) => { status: 'Pass' | 'Warning'; guidance: string }, missingGuidance: string) => {
    const val = map.get(key);
    if (!val) {
      results.push({ name, present: false, status: 'Missing', guidance: missingGuidance });
    } else {
      const out = evaluate(val);
      results.push({ name, present: true, value: val, status: out.status, guidance: out.guidance });
    }
  };

  check(
    'Content-Security-Policy',
    'content-security-policy',
    (v) =>
      v.includes('unsafe-inline') || v.includes('unsafe-eval')
        ? { status: 'Warning', guidance: 'CSP is present, but includes unsafe-inline or unsafe-eval. Consider nonces or hashes.' }
        : { status: 'Pass', guidance: 'CSP is set and restricts script/resource sources.' },
    'Add a Content-Security-Policy header to reduce XSS and unwanted resource injection.'
  );

  check(
    'Strict-Transport-Security',
    'strict-transport-security',
    (v) => {
      const maxAgeMatch = v.match(/max-age=(\d+)/i);
      const maxAge = maxAgeMatch ? Number(maxAgeMatch[1]) : 0;
      return maxAge >= 31536000
        ? { status: 'Pass', guidance: 'HSTS enforces HTTPS for at least one year.' }
        : { status: 'Warning', guidance: 'Consider increasing max-age to 31536000 (1 year) once HTTPS is verified.' };
    },
    'Enable HSTS on HTTPS origins to prevent protocol downgrade attacks.'
  );

  check(
    'X-Content-Type-Options',
    'x-content-type-options',
    (v) =>
      v.toLowerCase() === 'nosniff'
        ? { status: 'Pass', guidance: 'Prevents MIME-type sniffing.' }
        : { status: 'Warning', guidance: 'Expected exact value "nosniff".' },
    'Set X-Content-Type-Options: nosniff.'
  );

  check(
    'Referrer-Policy',
    'referrer-policy',
    () => ({ status: 'Pass', guidance: 'Controls how much referrer information is shared across origins.' }),
    'Set Referrer-Policy (e.g., strict-origin-when-cross-origin).'
  );

  check(
    'Permissions-Policy',
    'permissions-policy',
    () => ({ status: 'Pass', guidance: 'Restricts browser hardware and API features.' }),
    'Define Permissions-Policy to disable unused browser features like camera or geolocation.'
  );

  check(
    'X-Frame-Options',
    'x-frame-options',
    (v) =>
      ['deny', 'sameorigin'].includes(v.toLowerCase())
        ? { status: 'Pass', guidance: 'Mitigates legacy clickjacking framing.' }
        : { status: 'Warning', guidance: 'Prefer DENY, SAMEORIGIN, or CSP frame-ancestors.' },
    'Use X-Frame-Options or CSP frame-ancestors to prevent clickjacking where embedding is unintended.'
  );

  const acao = map.get('access-control-allow-origin');
  if (acao) {
    results.push({
      name: 'Access-Control-Allow-Origin',
      present: true,
      value: acao,
      status: acao === '*' ? 'Warning' : 'Pass',
      guidance:
        acao === '*'
          ? 'Wildcard "*" allows any origin to read responses; never combine with credentials or sensitive private data.'
          : 'Explicit origin allowlist configured.',
    });
  }

  return results;
}

export interface UrlAnalysis {
  href: string;
  protocol: string;
  hostname: string;
  port: string;
  pathname: string;
  hash: string;
  params: Array<{ key: string; value: string }>;
  notes: string[];
}

export function analyzeUrl(rawUrl: string): UrlAnalysis {
  const input = rawUrl.trim();
  if (!input) throw new Error('Enter a URL to inspect.');
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new Error('Invalid URL. Include a valid scheme such as https://example.com/path');
  }

  const notes: string[] = [];
  if (parsed.protocol === 'http:') {
    notes.push('Uses unencrypted HTTP. Prefer HTTPS for production endpoints.');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    notes.push(`Non-web scheme "${parsed.protocol}" detected. Reject untrusted javascript: or data: URLs in links.`);
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) {
    notes.push('Uses a raw IPv4 literal instead of a domain name.');
  }
  if (parsed.username || parsed.password) {
    notes.push('Embedded credentials in URL detected. Avoid passing usernames/passwords inside URLs.');
  }
  if (input.includes('%2e%2e') || input.includes('..')) {
    notes.push('Contains path-traversal-like sequence (".."). Ensure server routes normalize and confine file paths.');
  }

  const params: Array<{ key: string; value: string }> = [];
  parsed.searchParams.forEach((value, key) => {
    params.push({ key, value });
  });

  return {
    href: parsed.href,
    protocol: parsed.protocol,
    hostname: parsed.hostname,
    port: parsed.port || (parsed.protocol === 'https:' ? '443 (default)' : parsed.protocol === 'http:' ? '80 (default)' : 'default'),
    pathname: parsed.pathname,
    hash: parsed.hash,
    params,
    notes,
  };
}

export interface SubnetAnalysis {
  ip: string;
  cidr: number;
  subnetMask: string;
  networkAddress: string;
  broadcastAddress: string;
  firstUsable: string;
  lastUsable: string;
  totalAddresses: number;
  usableHosts: number;
  classification: string;
}

function ipToInt(ip: string): number {
  const parts = ip.split('.');
  if (parts.length !== 4) throw new Error('Invalid IPv4 format.');
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) throw new Error('IPv4 octets must be numbers.');
    const oct = Number(part);
    if (oct < 0 || oct > 255) throw new Error(`IPv4 octet out of range: ${oct}`);
    num = (num << 8) + oct;
  }
  return num >>> 0;
}

function intToIp(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join('.');
}

export function calculateIpv4Subnet(input: string): SubnetAnalysis {
  const trimmed = input.trim();
  const [ipPart, cidrPart] = trimmed.split('/');
  const ip = ipPart?.trim() ?? '';
  const cidr = cidrPart === undefined ? 24 : Number(cidrPart.trim());

  if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) {
    throw new Error('CIDR prefix must be an integer between 0 and 32 (example: 192.168.10.5/24).');
  }

  const ipNum = ipToInt(ip);
  const maskNum = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
  const netNum = (ipNum & maskNum) >>> 0;
  const bcastNum = (netNum | (~maskNum >>> 0)) >>> 0;
  const totalAddresses = Math.pow(2, 32 - cidr);
  const usableHosts = cidr >= 31 ? totalAddresses : Math.max(0, totalAddresses - 2);
  const firstUsable = cidr >= 31 ? intToIp(netNum) : intToIp((netNum + 1) >>> 0);
  const lastUsable = cidr >= 31 ? intToIp(bcastNum) : intToIp((bcastNum - 1) >>> 0);

  const [o1, o2] = ip.split('.').map(Number);
  let classification = 'Public / Global Unicast';
  if (o1 === 10 || (o1 === 172 && o2 >= 16 && o2 <= 31) || (o1 === 192 && o2 === 168)) {
    classification = 'Private (RFC 1918)';
  } else if (o1 === 127) {
    classification = 'Loopback (RFC 1122)';
  } else if (o1 === 169 && o2 === 254) {
    classification = 'Link-Local (RFC 3927)';
  } else if (o1 >= 224 && o1 <= 239) {
    classification = 'Multicast';
  }

  return {
    ip: intToIp(ipNum),
    cidr,
    subnetMask: intToIp(maskNum),
    networkAddress: intToIp(netNum),
    broadcastAddress: intToIp(bcastNum),
    firstUsable,
    lastUsable,
    totalAddresses,
    usableHosts,
    classification,
  };
}

export interface LogSummary {
  totalLines: number;
  errorLines: number;
  warningLines: number;
  topIps: Array<{ ip: string; count: number }>;
  statusCounts: Array<{ code: string; count: number }>;
  flags: string[];
}

export function analyzeLogs(rawLogs: string): LogSummary {
  const lines = rawLogs
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    throw new Error('Paste log lines to summarize.');
  }

  const ipMap = new Map<string, number>();
  const statusMap = new Map<string, number>();
  let errorLines = 0;
  let warningLines = 0;
  let sqliHits = 0;
  let traversalHits = 0;
  let authFailHits = 0;

  const ipRe = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
  const statusRe = /\s([1-5]\d{2})(?:\s|$)/;

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.includes('error') || lower.includes('fail') || lower.includes('crit')) errorLines++;
    if (lower.includes('warn')) warningLines++;
    if (/(union\s+select|or\s+1=1|sleep\(|'\s*or\s*')/i.test(line)) sqliHits++;
    if (/\.\.\/|\.\.\\|%2e%2e/i.test(line)) traversalHits++;
    if (/(failed password|invalid user|401 |403 )/i.test(line)) authFailHits++;

    const ips = line.match(ipRe);
    if (ips) {
      for (const ip of ips) {
        ipMap.set(ip, (ipMap.get(ip) ?? 0) + 1);
      }
    }
    const sm = line.match(statusRe);
    if (sm) {
      statusMap.set(sm[1], (statusMap.get(sm[1]) ?? 0) + 1);
    }
  }

  const flags: string[] = [];
  if (sqliHits > 0) flags.push(`${sqliHits} line(s) contain SQL-injection-like string patterns. Verify WAF/parameterized query handling.`);
  if (traversalHits > 0) flags.push(`${traversalHits} line(s) contain path traversal sequences ("../"). Confirm file path confinement.`);
  if (authFailHits >= 3) flags.push(`${authFailHits} repeated authentication failure or 401/403 entries detected. Check rate limiting and account lockout policies.`);

  return {
    totalLines: lines.length,
    errorLines,
    warningLines,
    topIps: Array.from(ipMap.entries())
      .map(([ip, count]) => ({ ip, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    statusCounts: Array.from(statusMap.entries())
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count),
    flags,
  };
}

export interface VulnReportInput {
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';
  asset: string;
  summary: string;
  steps: string;
  impact: string;
  remediation: string;
}

export function generateVulnReportMarkdown(input: VulnReportInput): string {
  const date = new Date().toISOString().split('T')[0];
  return [
    `# Vulnerability Report: ${input.title || 'Untitled Finding'}`,
    '',
    `- **Date:** ${date}`,
    `- **Severity:** ${input.severity}`,
    `- **Affected Asset:** ${input.asset || 'Unspecified'}`,
    '- **Authorization Notice:** Prepared strictly for authorized security remediation.',
    '',
    '## Summary',
    input.summary || 'Describe the security issue concisely.',
    '',
    '## Reproduction Steps',
    input.steps || '1. Document safe, non-destructive verification steps.',
    '',
    '## Impact',
    input.impact || 'Describe the realistic technical and business impact.',
    '',
    '## Remediation',
    input.remediation || 'Describe concrete code, configuration, or architecture fixes and verification criteria.',
  ].join('\n');
}
