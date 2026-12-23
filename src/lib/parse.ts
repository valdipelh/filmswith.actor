import { z } from 'zod';
import { PersonSchema, TitleSchema, type Person, type Title } from './schemas.ts';

/**
 * Разбор и валидация данных — общий код для сайта и для скриптов.
 * Сайт грузит данные через import.meta.glob (см. load.ts),
 * скрипты — через fs (см. scripts/*). Валидация одна и та же.
 */

export interface ParseIssue {
  /** Источник данных: путь файла */
  file: string;
  /** Человекочитаемый путь до поля */
  path: string;
  message: string;
}

export interface ParseResult<T> {
  data: T[];
  issues: ParseIssue[];
}

/** Собирает путь поля из zod-issues. */
function issuePath(issue: z.core.$ZodIssue): string {
  const parts = issue.path.map((part) => String(part));
  return parts.length ? parts.join('.') : '(корень)';
}

function parseAll<T>(
  schema: z.ZodType<T>,
  entries: Array<{ file: string; raw: unknown }>,
): ParseResult<T> {
  const data: T[] = [];
  const issues: ParseIssue[] = [];

  for (const { file, raw } of entries) {
    const result = schema.safeParse(raw);
    if (result.success) {
      data.push(result.data);
    } else {
      for (const issue of result.error.issues) {
        issues.push({
          file,
          path: issuePath(issue),
          message: issue.message,
        });
      }
    }
  }

  return { data, issues };
}

/** Разбор файлов людей. */
export function parsePeople(entries: Array<{ file: string; raw: unknown }>): ParseResult<Person> {
  return parseAll(PersonSchema, entries);
}

/** Разбор файлов произведений. */
export function parseTitles(entries: Array<{ file: string; raw: unknown }>): ParseResult<Title> {
  return parseAll(TitleSchema, entries);
}

/** Формат ошибки для консоли и лога. */
export function formatIssue(issue: ParseIssue): string {
  return `${issue.file} → ${issue.path}: ${issue.message}`;
}
