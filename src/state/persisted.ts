import { useEffect, useState } from 'react';

/** Lê do localStorage. `parse` recebe JSON desconhecido e devolve null se não servir. */
export function readStored<T>(key: string, parse: (value: unknown) => T | null, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    let value: unknown = raw;
    try {
      value = JSON.parse(raw);
    } catch {
      // Versões antigas gravavam texto puro ("pt", "starforged").
    }
    return parse(value) ?? fallback;
  } catch {
    return fallback;
  }
}

export function usePersisted<T>(key: string, parse: (value: unknown) => T | null, fallback: T) {
  const [value, setValue] = useState<T>(() => readStored(key, parse, fallback));
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Sem espaço ou armazenamento bloqueado: segue só em memória.
    }
  }, [key, value]);
  return [value, setValue] as const;
}

export const oneOf = <T extends string>(...options: T[]) => (v: unknown): T | null => (options.includes(v as T) ? (v as T) : null);
export const bool = (v: unknown) => (typeof v === 'boolean' ? v : null);
