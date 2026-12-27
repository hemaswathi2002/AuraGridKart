export type Fields = Record<string, unknown>;
export interface Logger {
  info(msg: string, fields?: Fields): void;
  warn(msg: string, fields?: Fields): void;
  error(msg: string, fields?: Fields): void;
}

export function createLogger(service: string): Logger {
  const write = (level: string, msg: string, fields: Fields = {}) =>
    process.stdout.write(
      JSON.stringify({ time: new Date().toISOString(), level, service, msg, ...fields }) + '\n',
    );
  return {
    info: (m, f) => write('info', m, f),
    warn: (m, f) => write('warn', m, f),
    error: (m, f) => write('error', m, f),
  };
}
