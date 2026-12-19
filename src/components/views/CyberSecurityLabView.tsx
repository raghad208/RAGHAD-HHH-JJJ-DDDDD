import React, { useMemo, useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, Download, Loader2, Shield, Search } from 'lucide-react';
import { COMMON_PORTS, DNS_RECORDS, SECURITY_LESSONS } from '../../data/knowledge';
import { ActivityCategory, WorkspaceSettings } from '../../types';
import { ApiErrorInfo, runToolRequest } from '../../utils/api';
import {
  analyzeLogs,
  analyzeUrl,
  calculateIpv4Subnet,
  generateVulnReportMarkdown,
  inspectSecurityHeaders,
  parseHttpRequest,
  parseHttpResponse,
  VulnReportInput,
} from '../../utils/securityTools';
import { downloadTextFile } from '../../utils/storage';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface CyberSecurityLabViewProps {
  settings: WorkspaceSettings;
  onLogActivity: (category: ActivityCategory, action: string, detail: string) => void;
  onNotify: (kind: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type SecurityTab = 'learn' | 'tools';
type SecurityToolId =
  | 'http-req'
  | 'http-res'
  | 'headers'
  | 'url'
  | 'dns'
  | 'ip'
  | 'ports'
  | 'logs'
  | 'report';

const TOOL_TABS: Array<{ id: SecurityToolId; label: string }> = [
  { id: 'headers', label: 'Security Headers' },
  { id: 'http-req', label: 'HTTP Request' },
  { id: 'http-res', label: 'HTTP Response' },
  { id: 'url', label: 'URL Analyzer' },
  { id: 'ip', label: 'IPv4 / CIDR' },
  { id: 'dns', label: 'DNS Reference' },
  { id: 'ports', label: 'Ports & Protocols' },
  { id: 'logs', label: 'Log Analyzer' },
  { id: 'report', label: 'Vuln Report' },
];

export function CyberSecurityLabView({
  settings,
  onLogActivity,
  onNotify,
}: CyberSecurityLabViewProps) {
  const [tab, setTab] = useState<SecurityTab>('learn');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(SECURITY_LESSONS[0].id);
  const [activeTool, setActiveTool] = useState<SecurityToolId>('headers');

  // AI deep-dive state
  const [aiOutput, setAiOutput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<ApiErrorInfo | null>(null);

  // Tool input states
  const [headersInput, setHeadersInput] = useState(
    `Content-Security-Policy: default-src 'self'; script-src 'self'\nStrict-Transport-Security: max-age=31536000; includeSubDomains\nX-Content-Type-Options: nosniff\nReferrer-Policy: strict-origin-when-cross-origin\nAccess-Control-Allow-Origin: *`
  );
  const [httpReqInput, setHttpReqInput] = useState(
    `POST /api/login?debug=true HTTP/1.1\nHost: app.example.test\nContent-Type: application/json\nUser-Agent: DemoClient/1.0\n\n{"email":"dev@example.test"}`
  );
  const [httpResInput, setHttpResInput] = useState(
    `HTTP/1.1 200 OK\nContent-Type: application/json\nSet-Cookie: session_id=demo_token; Path=/; HttpOnly\nX-Content-Type-Options: nosniff\n\n{"ok":true}`
  );
  const [urlInput, setUrlInput] = useState('https://app.example.test:8443/api/v1/items?sort=asc#results');
  const [ipInput, setIpInput] = useState('192.168.10.25/24');
  const [dnsQuery, setDnsQuery] = useState('SPF, DKIM, and DMARC TXT records');
  const [portSearch, setPortSearch] = useState('');
  const [logsInput, setLogsInput] = useState(
    `2026-12-19T08:01:02Z INFO 198.51.100.12 GET /index.html 200\n2026-12-19T08:01:05Z WARN 203.0.113.44 POST /login 401 failed password\n2026-12-19T08:01:06Z WARN 203.0.113.44 POST /login 401 failed password\n2026-12-19T08:01:07Z WARN 203.0.113.44 POST /login 401 failed password\n2026-12-19T08:01:12Z ERROR 192.0.2.88 GET /files?name=../../etc/passwd 403`
  );
  const [report, setReport] = useState<VulnReportInput>({
    title: 'Missing Rate Limiting on Login Endpoint',
    severity: 'Medium',
    asset: 'https://staging.example.test/api/login',
    summary: 'Authentication endpoint accepts repeated unsuccessful attempts without backoff or rate limiting.',
    steps: '1. Submit multiple invalid login requests against staging environment.\n2. Observe HTTP 401 responses without 429 throttling.',
    impact: 'Increases exposure to automated credential stuffing against authorized test accounts.',
    remediation: 'Apply per-IP and per-account rate limiting (HTTP 429), exponential backoff, and MFA support.',
  });

  const [toolError, setToolError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<unknown>(null);

  const activeLesson = SECURITY_LESSONS.find((l) => l.id === selectedLessonId) ?? SECURITY_LESSONS[0];

  const filteredPorts = useMemo(() => {
    const q = portSearch.trim().toLowerCase();
    if (!q) return COMMON_PORTS;
    return COMMON_PORTS.filter(
      (p) =>
        String(p.port).includes(q) ||
        p.protocol.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q)
    );
  }, [portSearch]);

  const askAi = async (task: string, prompt: string) => {
    setAiLoading(true);
    setAiError(null);
    setAiOutput('');
    try {
      const res = await runToolRequest({
        task,
        prompt: `${prompt}\n\nKeep all guidance strictly defensive, legal, and focused on authorized systems.`,
        language: settings.language,
        thinkingLevel: settings.thinkingLevel,
        context: 'Authorized Cybersecurity Education Lab',
      });
      setAiOutput(res.output);
      onLogActivity('Security', task, 'Generated educational guide');
    } catch (err) {
      const e = err as Error & ApiErrorInfo;
      setAiError({ message: e.message, suggestion: e.suggestion });
      onNotify('error', 'Security Lab AI error', e.message);
    } finally {
      setAiLoading(false);
    }
  };

  const runLocalTool = (toolId: SecurityToolId) => {
    setToolError(null);
    try {
      if (toolId === 'headers') {
        setAnalysisResult(inspectSecurityHeaders(headersInput));
      } else if (toolId === 'http-req') {
        setAnalysisResult(parseHttpRequest(httpReqInput));
      } else if (toolId === 'http-res') {
        setAnalysisResult(parseHttpResponse(httpResInput));
      } else if (toolId === 'url') {
        setAnalysisResult(analyzeUrl(urlInput));
      } else if (toolId === 'ip') {
        setAnalysisResult(calculateIpv4Subnet(ipInput));
      } else if (toolId === 'logs') {
        setAnalysisResult(analyzeLogs(logsInput));
      }
      onLogActivity('Security', `Local analyzer: ${toolId}`, 'Inspected user-supplied sample');
      onNotify('success', 'Inspection complete');
    } catch (err) {
      setAnalysisResult(null);
      setToolError((err as Error).message);
    }
  };

  const reportMarkdown = useMemo(() => generateVulnReportMarkdown(report), [report]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">
            Cybersecurity Laboratory
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Educational defensive workspace. Only analyze traffic, logs, and systems you own or have explicit written permission to test.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0">
          <button
            type="button"
            onClick={() => setTab('learn')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'learn'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Learning Curriculum (13)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('tools');
              setAnalysisResult(null);
              setToolError(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'tools'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Analysis Tools (9)
          </button>
        </div>
      </div>

      {tab === 'learn' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden max-h-[680px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {SECURITY_LESSONS.map((lesson, idx) => {
              const active = lesson.id === selectedLessonId;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    setSelectedLessonId(lesson.id);
                    setAiOutput('');
                    setAiError(null);
                  }}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                    active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`text-sm font-medium ${active ? 'text-[var(--accent-secondary)]' : 'text-[var(--text-primary)]'}`}>
                      {String(idx + 1).padStart(2, '0')}. {lesson.title}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--text-muted)]">{lesson.focus}</div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
              <div>
                <div className="text-xs font-mono text-[var(--accent-secondary)]">
                  Module · {activeLesson.focus}
                </div>
                <h2 className="mt-1 text-xl font-display font-bold text-[var(--text-primary)]">
                  {activeLesson.title}
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {activeLesson.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--border-subtle)]">
                <div>
                  <h3 className="text-sm font-display font-semibold text-[var(--text-primary)] mb-2.5">
                    Key Concepts
                  </h3>
                  <ul className="space-y-1.5 text-sm text-[var(--text-secondary)] list-disc ml-5">
                    {activeLesson.concepts.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-display font-semibold text-[var(--text-primary)] mb-2.5">
                    Defensive Checklist
                  </h3>
                  <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                    {activeLesson.checklist.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent-secondary)] mt-0.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => askAi(`Cybersecurity Guide — ${activeLesson.title}`, activeLesson.prompt)}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {aiLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Generate Deep-Dive Guide
                </button>
              </div>
            </div>

            {(aiLoading || aiError || aiOutput) && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                {aiLoading && (
                  <p className="text-sm text-[var(--text-secondary)] font-mono">
                    Generating educational breakdown...
                  </p>
                )}
                {aiError && (
                  <div className="flex items-start gap-2.5 text-sm text-red-400">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium">{aiError.message}</p>
                      {aiError.suggestion && <p className="text-xs text-[var(--text-secondary)] mt-1">{aiError.suggestion}</p>}
                    </div>
                  </div>
                )}
                {aiOutput && <MarkdownRenderer content={aiOutput} />}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {TOOL_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTool(t.id);
                  setAnalysisResult(null);
                  setToolError(null);
                  setAiOutput('');
                  setAiError(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTool === t.id
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
            {activeTool === 'headers' && (
              <>
                <div>
                  <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">
                    Security Header Inspector
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    Paste response headers locally to evaluate CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, X-Frame-Options, and CORS.
                  </p>
                </div>
                <textarea
                  rows={6}
                  value={headersInput}
                  onChange={(e) => setHeadersInput(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 font-mono text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => runLocalTool('headers')}
                  className="px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-sm font-medium cursor-pointer"
                >
                  Inspect Headers
                </button>
                {Array.isArray(analysisResult) && (
                  <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
                    {analysisResult.map((r: { name: string; status: string; value?: string; guidance: string }) => (
                      <div key={r.name} className="p-3.5 bg-[var(--bg-input)]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-semibold text-[var(--text-primary)]">{r.name}</div>
                          {r.value && <div className="font-mono text-[11px] text-[var(--text-muted)] truncate">{r.value}</div>}
                          <div className="text-xs text-[var(--text-secondary)] mt-0.5">{r.guidance}</div>
                        </div>
                        <span
                          className={`text-xs font-mono font-medium shrink-0 ${
                            r.status === 'Pass'
                              ? 'text-emerald-400'
                              : r.status === 'Warning'
                                ? 'text-amber-400'
                                : 'text-red-400'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {activeTool === 'http-req' && (
              <>
                <div>
                  <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">HTTP Request Analyzer</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">Parse method, path, headers, query parameters, and potential hygiene findings offline.</p>
                </div>
                <textarea rows={7} value={httpReqInput} onChange={(e) => setHttpReqInput(e.target.value)} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 font-mono text-xs text-[var(--text-primary)]" />
                <button type="button" onClick={() => runLocalTool('http-req')} className="px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-sm font-medium cursor-pointer">
                  Analyze Request
                </button>
                {analysisResult && typeof analysisResult === 'object' && 'method' in analysisResult && (() => {
                  const req = analysisResult as ReturnType<typeof parseHttpRequest>;
                  return (
                    <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)] text-xs">
                      <div className="flex flex-wrap gap-6 font-mono">
                        <div><span className="text-[var(--text-muted)]">Method:</span> <span className="text-[var(--accent-secondary)] font-semibold">{req.method}</span></div>
                        <div><span className="text-[var(--text-muted)]">Target:</span> <span className="text-[var(--text-primary)]">{req.target}</span></div>
                        <div><span className="text-[var(--text-muted)]">Version:</span> <span className="text-[var(--text-primary)]">{req.version}</span></div>
                      </div>
                      {req.findings.length > 0 && (
                        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-1 text-amber-200">
                          {req.findings.map((f, i) => <div key={i}>• {f}</div>)}
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-[var(--text-primary)] mb-1.5">Headers ({req.headers.length})</div>
                        <div className="rounded-lg border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] font-mono">
                          {req.headers.map((h, i) => (
                            <div key={i} className="px-3 py-2 flex gap-4"><span className="text-[var(--text-secondary)] w-40 shrink-0">{h.key}</span><span className="break-all text-[var(--text-primary)]">{h.value}</span></div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

            {activeTool === 'http-res' && (
              <>
                <div>
                  <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">HTTP Response Analyzer</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">Inspect status code, headers, and Set-Cookie security attributes (HttpOnly, Secure, SameSite).</p>
                </div>
                <textarea rows={7} value={httpResInput} onChange={(e) => setHttpResInput(e.target.value)} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 font-mono text-xs text-[var(--text-primary)]" />
                <button type="button" onClick={() => runLocalTool('http-res')} className="px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-sm font-medium cursor-pointer">
                  Analyze Response
                </button>
                {analysisResult && typeof analysisResult === 'object' && 'statusCode' in analysisResult && (() => {
                  const res = analysisResult as ReturnType<typeof parseHttpResponse>;
                  return (
                    <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)] text-xs">
                      <div className="font-mono"><span className="text-[var(--text-muted)]">Status:</span> <span className="text-[var(--accent-secondary)] font-semibold">{res.version} {res.statusCode} {res.statusText}</span></div>
                      {res.cookieNotes.length > 0 && (
                        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 space-y-1 text-[var(--text-primary)]">
                          {res.cookieNotes.map((n, i) => <div key={i}>• {n}</div>)}
                        </div>
                      )}
                      <div className="rounded-lg border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] font-mono">
                        {res.headers.map((h, i) => (
                          <div key={i} className="px-3 py-2 flex gap-4"><span className="text-[var(--text-secondary)] w-44 shrink-0">{h.key}</span><span className="break-all text-[var(--text-primary)]">{h.value}</span></div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

            {activeTool === 'url' && (
              <>
                <div>
                  <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">URL Analyzer</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">Decompose URL schemes, hosts, ports, paths, query parameters, and basic hygiene checks.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 h-10 font-mono text-xs text-[var(--text-primary)]" />
                  <button type="button" onClick={() => runLocalTool('url')} className="px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-sm font-medium whitespace-nowrap cursor-pointer">
                    Analyze URL
                  </button>
                </div>
                {analysisResult && typeof analysisResult === 'object' && 'protocol' in analysisResult && (() => {
                  const u = analysisResult as ReturnType<typeof analyzeUrl>;
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-[var(--border-subtle)] text-xs font-mono">
                      <div><span className="text-[var(--text-muted)] block">Protocol</span><span className="text-[var(--text-primary)]">{u.protocol}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Hostname</span><span className="text-[var(--text-primary)]">{u.hostname}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Port</span><span className="text-[var(--text-primary)]">{u.port}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Pathname</span><span className="text-[var(--text-primary)] break-all">{u.pathname}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Fragment</span><span className="text-[var(--text-primary)]">{u.hash || 'None'}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Query Params</span><span className="text-[var(--text-primary)]">{u.params.map((p) => `${p.key}=${p.value}`).join(', ') || 'None'}</span></div>
                      {u.notes.length > 0 && (
                        <div className="sm:col-span-2 lg:col-span-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 font-sans text-amber-200 space-y-1">
                          {u.notes.map((n, i) => <div key={i}>• {n}</div>)}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </>
            )}

            {activeTool === 'ip' && (
              <>
                <div>
                  <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">IPv4 / CIDR Subnet Analyzer</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">Real local subnet math: network, broadcast, usable host range, and RFC 1918 classification.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input value={ipInput} onChange={(e) => setIpInput(e.target.value)} placeholder="192.168.10.25/24" className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 h-10 font-mono text-xs text-[var(--text-primary)]" />
                  <button type="button" onClick={() => runLocalTool('ip')} className="px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-sm font-medium whitespace-nowrap cursor-pointer">
                    Calculate Subnet
                  </button>
                </div>
                {analysisResult && typeof analysisResult === 'object' && 'subnetMask' in analysisResult && (() => {
                  const s = analysisResult as ReturnType<typeof calculateIpv4Subnet>;
                  return (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[var(--border-subtle)] text-xs font-mono tabular-nums">
                      <div><span className="text-[var(--text-muted)] block">Classification</span><span className="text-[var(--accent-secondary)] font-sans font-medium">{s.classification}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Subnet Mask</span><span className="text-[var(--text-primary)]">{s.subnetMask} (/{s.cidr})</span></div>
                      <div><span className="text-[var(--text-muted)] block">Network Address</span><span className="text-[var(--text-primary)]">{s.networkAddress}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Broadcast Address</span><span className="text-[var(--text-primary)]">{s.broadcastAddress}</span></div>
                      <div><span className="text-[var(--text-muted)] block">First Usable</span><span className="text-[var(--text-primary)]">{s.firstUsable}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Last Usable</span><span className="text-[var(--text-primary)]">{s.lastUsable}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Total Addresses</span><span className="text-[var(--text-primary)]">{s.totalAddresses.toLocaleString()}</span></div>
                      <div><span className="text-[var(--text-muted)] block">Usable Hosts</span><span className="text-[var(--text-primary)]">{s.usableHosts.toLocaleString()}</span></div>
                    </div>
                  );
                })()}
              </>
            )}

            {activeTool === 'dns' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">DNS Record Reference & Explainer</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">No live DNS lookups are performed from the browser sandbox; inspect standard record types or ask for an explanation.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {DNS_RECORDS.map((r) => (
                    <div key={r.type} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5">
                      <div className="font-mono text-sm font-semibold text-[var(--accent-secondary)]">{r.type}</div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">{r.purpose}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-[var(--border-subtle)]">
                  <input value={dnsQuery} onChange={(e) => setDnsQuery(e.target.value)} className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 h-10 text-sm text-[var(--text-primary)]" />
                  <button type="button" onClick={() => askAi('DNS Explanation', `Explain clearly in a defensive context: ${dnsQuery}`)} disabled={aiLoading} className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-sm font-medium whitespace-nowrap cursor-pointer">
                    {aiLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Explain Concept
                  </button>
                </div>
                {aiError && <p className="text-xs text-red-400">{aiError.message}</p>}
                {aiOutput && <MarkdownRenderer content={aiOutput} />}
              </div>
            )}

            {activeTool === 'ports' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">Port & Protocol Education</h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">Searchable defensive reference for common network ports and hardening considerations.</p>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 h-9 sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    <input value={portSearch} onChange={(e) => setPortSearch(e.target.value)} placeholder="Filter port or protocol..." className="flex-1 bg-transparent text-xs text-[var(--text-primary)] focus:outline-none" />
                  </div>
                </div>
                <div className="overflow-x-auto border border-[var(--border-subtle)] rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">Port</th>
                        <th className="py-2.5 px-3 font-medium">Protocol</th>
                        <th className="py-2.5 px-3 font-medium">Transport</th>
                        <th className="py-2.5 px-3 font-medium">Category</th>
                        <th className="py-2.5 px-3 font-medium">Defensive Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredPorts.map((p) => (
                        <tr key={p.port} className="hover:bg-[var(--bg-elevated)]/40">
                          <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-[var(--accent-secondary)]">{p.port}</td>
                          <td className="py-2.5 px-3 font-medium text-[var(--text-primary)] whitespace-nowrap">{p.protocol}</td>
                          <td className="py-2.5 px-3 font-mono text-[var(--text-secondary)]">{p.transport}</td>
                          <td className="py-2.5 px-3 text-[var(--text-secondary)] whitespace-nowrap">{p.category}</td>
                          <td className="py-2.5 px-3 text-[var(--text-secondary)]">{p.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTool === 'logs' && (
              <>
                <div>
                  <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">Local Log Analyzer</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">Summarizes counts, IPs, HTTP status codes, and basic anomaly patterns strictly inside your browser.</p>
                </div>
                <textarea rows={7} value={logsInput} onChange={(e) => setLogsInput(e.target.value)} className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 font-mono text-xs text-[var(--text-primary)]" />
                <button type="button" onClick={() => runLocalTool('logs')} className="px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-sm font-medium cursor-pointer">
                  Summarize Logs
                </button>
                {analysisResult && typeof analysisResult === 'object' && 'totalLines' in analysisResult && (() => {
                  const s = analysisResult as ReturnType<typeof analyzeLogs>;
                  return (
                    <div className="space-y-4 pt-3 border-t border-[var(--border-subtle)] text-xs">
                      <div className="grid grid-cols-3 gap-4 font-mono tabular-nums">
                        <div><span className="text-[var(--text-muted)] block">Total Lines</span><span className="text-lg font-semibold text-[var(--text-primary)]">{s.totalLines}</span></div>
                        <div><span className="text-[var(--text-muted)] block">Error Lines</span><span className="text-lg font-semibold text-red-400">{s.errorLines}</span></div>
                        <div><span className="text-[var(--text-muted)] block">Warning Lines</span><span className="text-lg font-semibold text-amber-400">{s.warningLines}</span></div>
                      </div>
                      {s.flags.length > 0 && (
                        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-1 text-amber-200">
                          {s.flags.map((f, i) => <div key={i}>• {f}</div>)}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <div className="font-medium text-[var(--text-primary)] mb-1.5">Top IP Addresses</div>
                          <div className="rounded-lg border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
                            {s.topIps.length === 0 ? <div className="p-3 text-[var(--text-muted)]">No IPv4 literals found.</div> : s.topIps.map((x) => (
                              <div key={x.ip} className="px-3 py-2 flex justify-between"><span>{x.ip}</span><span>{x.count}</span></div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="font-medium text-[var(--text-primary)] mb-1.5">HTTP Status Codes</div>
                          <div className="rounded-lg border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
                            {s.statusCounts.length === 0 ? <div className="p-3 text-[var(--text-muted)]">No status codes detected.</div> : s.statusCounts.map((x) => (
                              <div key={x.code} className="px-3 py-2 flex justify-between"><span>{x.code}</span><span>{x.count}</span></div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

            {activeTool === 'report' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">Vulnerability Report Builder</h2>
                  <input value={report.title} onChange={(e) => setReport({ ...report, title: e.target.value })} placeholder="Finding title" className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]" />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={report.severity} onChange={(e) => setReport({ ...report, severity: e.target.value as VulnReportInput['severity'] })} className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]">
                      {['Critical', 'High', 'Medium', 'Low', 'Informational'].map((sev) => <option key={sev} value={sev}>{sev}</option>)}
                    </select>
                    <input value={report.asset} onChange={(e) => setReport({ ...report, asset: e.target.value })} placeholder="Affected asset" className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]" />
                  </div>
                  <textarea rows={2} value={report.summary} onChange={(e) => setReport({ ...report, summary: e.target.value })} placeholder="Summary" className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 text-xs text-[var(--text-primary)]" />
                  <textarea rows={3} value={report.steps} onChange={(e) => setReport({ ...report, steps: e.target.value })} placeholder="Reproduction steps" className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 text-xs text-[var(--text-primary)]" />
                  <textarea rows={2} value={report.impact} onChange={(e) => setReport({ ...report, impact: e.target.value })} placeholder="Impact" className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 text-xs text-[var(--text-primary)]" />
                  <textarea rows={2} value={report.remediation} onChange={(e) => setReport({ ...report, remediation: e.target.value })} placeholder="Remediation" className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 text-xs text-[var(--text-primary)]" />
                  <button
                    type="button"
                    onClick={() => {
                      downloadTextFile(`vulnerability-report-${Date.now()}.md`, reportMarkdown, 'text/markdown');
                      onLogActivity('Security', 'Exported vulnerability report', report.title);
                      onNotify('success', 'Report downloaded');
                    }}
                    className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-sm font-medium cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Export Markdown Report
                  </button>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 overflow-y-auto max-h-[520px]">
                  <MarkdownRenderer content={reportMarkdown} />
                </div>
              </div>
            )}

            {toolError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {toolError}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
