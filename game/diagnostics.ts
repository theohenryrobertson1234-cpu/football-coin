/** Temporary initialization diagnostics. Never retain request bodies or headers. */
export type InitializationDiagnostic = {
  operation: string;
  endpoint?: string;
  name: string;
  message: string;
  status?: number;
  code?: string;
  kind?: string;
};

export function redactDiagnostic(value: string, sensitiveValues: string[] = []): string {
  let text = value;
  for (const secret of sensitiveValues.filter(Boolean).sort((a, b) => b.length - a.length)) {
    text = text.split(secret).join('[REDACTED]');
    text = text.split(encodeURIComponent(secret)).join('[REDACTED]');
  }
  return text
    .replace(/Bearer\s+[^\s"',;]+/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)?\b/g, '[REDACTED]')
    .replace(/\bsb_(?:publishable|secret)_[A-Za-z0-9_-]+\b/g, '[REDACTED]')
    .replace(/\b\d{6,}:[A-Za-z0-9_-]{20,}\b/g, '[REDACTED]')
    .replace(/((?:["']?)(?:init_?data|tgWebAppData|authorization|access_token|refresh_token|apikey|anon_?key|service_?role(?:_?key)?|password|secret|token)(?:["']?)\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;}]+)/gi, '$1[REDACTED]');
}

export function initializationDiagnostic(error: unknown, operation: string, endpoint?: string): InitializationDiagnostic {
  const record = error && typeof error === 'object' ? error as Record<string, unknown> : {};
  const original = record['cause'] && typeof record['cause'] === 'object'
    ? record['cause'] as Record<string, unknown> : record;
  const message = typeof original['message'] === 'string' ? original['message']
    : typeof error === 'string' ? error : String(error);
  const status = record['status'];
  return {
    operation: redactDiagnostic(typeof record['operation'] === 'string' ? record['operation'] : operation),
    ...(endpoint || typeof record['endpoint'] === 'string' ? { endpoint: redactDiagnostic(String(record['endpoint'] ?? endpoint).split('?')[0]) } : {}),
    name: redactDiagnostic(typeof original['name'] === 'string' ? original['name'] : 'UnknownError'),
    message: redactDiagnostic(message),
    ...(typeof status === 'number' && status > 0 ? { status } : {}),
    ...(typeof record['code'] === 'string' ? { code: redactDiagnostic(record['code']) } : {}),
    ...(typeof record['kind'] === 'string' ? { kind: redactDiagnostic(record['kind']) } : {}),
  };
}

// Subscribers hold only sanitized, explicit diagnostic fields, never the error object.
const listeners = new Set<(diagnostic: InitializationDiagnostic) => void>();
export function subscribeInitializationDiagnostics(listener: (diagnostic: InitializationDiagnostic) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function reportInitializationDiagnostic(error: unknown, operation: string, endpoint?: string) {
  const diagnostic = initializationDiagnostic(error, operation, endpoint);
  listeners.forEach(listener => listener(diagnostic));
  return diagnostic;
}
export function formatInitializationDiagnostics(items: InitializationDiagnostic[]) {
  return items.map(item => [
    `Operation: ${item.operation}`,
    ...(item.endpoint ? [`Endpoint: ${item.endpoint}`] : []),
    `Name: ${item.name}`, `Message: ${item.message}`,
    ...(item.status ? [`HTTP status: ${item.status}`] : []),
    ...(item.code ? [`Backend code: ${item.code}`] : []),
    ...(item.kind ? [`Failure: ${item.kind}`] : []),
  ].join('\n')).join('\n\n');
}
