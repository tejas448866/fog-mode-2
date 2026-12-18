export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

export function logStructured(
  level: LogLevel,
  message: string,
  meta: Record<string, unknown> = {}
): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'fogmode-backend',
    message,
    ...meta,
  };
  if (level === 'ERROR') {
    console.error(JSON.stringify(entry));
  } else {
    console.log(JSON.stringify(entry));
  }
}
