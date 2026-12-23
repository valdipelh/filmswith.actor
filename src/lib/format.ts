/** Форматирование: склонения, возраст, даты, типы произведений. */

type Forms = [string, string, string];

/** Русское склонение: plural(5, ['фильм', 'фильма', 'фильмов']) → 'фильмов' */
export function plural(count: number, forms: Forms): string {
  const n = Math.abs(count) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return forms[2];
  if (n1 > 1 && n1 < 5) return forms[1];
  if (n1 === 1) return forms[0];
  return forms[2];
}

/** «12 фильмов и сериалов», «1 фильм и сериал» */
export function worksLabel(count: number): string {
  const word = plural(count, ['фильм и сериал', 'фильма и сериала', 'фильмов и сериалов']);
  return `${count} ${word}`;
}

/** «Фильм» / «Сериал» */
export function typeLabel(type: 'film' | 'series'): string {
  return type === 'series' ? 'Сериал' : 'Фильм';
}

/** «20 октября 2026» */
export function formatDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** Возраст на дату (по дате рождения), null — если дата неизвестна. */
export function ageAt(birthDate: string | null, at = new Date()): number | null {
  if (!birthDate) return null;
  const born = new Date(`${birthDate}T00:00:00Z`);
  if (Number.isNaN(born.getTime())) return null;
  let age = at.getUTCFullYear() - born.getUTCFullYear();
  const beforeBirthday =
    at.getUTCMonth() < born.getUTCMonth() ||
    (at.getUTCMonth() === born.getUTCMonth() && at.getUTCDate() < born.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age >= 0 && age < 130 ? age : null;
}

/** «35 лет», «32 года», «27 лет» */
export function ageLabel(age: number): string {
  return `${age} ${plural(age, ['год', 'года', 'лет'])}`;
}

/** Год или null в виде строки. */
export function yearLabel(year: number | null): string | null {
  return year ? String(year) : null;
}

/** Обрезает описание до целого предложения. */
export function truncate(text: string, max = 200): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastDot = cut.lastIndexOf('. ');
  if (lastDot > max * 0.5) return `${cut.slice(0, lastDot + 1)}`;
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** Инициалы для плейсхолдера фото: «Макар Хлебников» → «МХ» */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Склонение русского имени/фамилии в родительный падеж («кого?»).
 * Используется для конструкций «режиссёра Имени Фамилии».
 */
export function genitiveCase(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return name;

  return parts
    .map((word) => {
      const lower = word.toLowerCase();

      // Фамилии на -ов/-ев/-ёв/-ин/-ын (муж.)
      if (/^(.+)(ов|ев|ёв|ин|ын)$/.test(lower)) {
        return word + 'а';
      }
      // Фамилии на -ова/-ева/-ёва/-ина/-ына (жен.)
      if (/^(.+)(ова|ева|ёва|ина|ына)$/.test(lower)) {
        return word.slice(0, -1) + 'ой';
      }
      // Фамилии на -ский/-ской/-цкий/-цкой (муж.)
      if (/^(.+)(ский|ской|цкий|цкой)$/.test(lower)) {
        return word.replace(/(ский|ской|цкий|цкой)$/i, 'кого');
      }
      // Фамилии на -ская/-цкая (жен.)
      if (/^(.+)(ская|цкая)$/.test(lower)) {
        return word.replace(/(ская|цкая)$/i, 'кой');
      }
      // Мужские на -ий (Виталий → Виталия, Дмитрий → Дмитрия)
      if (/ий$/.test(lower)) {
        return word.slice(0, -2) + 'ия';
      }
      // Мужские на -й (Андрей → Андрея, Сергей → Сергея)
      if (/й$/.test(lower)) {
        return word.slice(0, -1) + 'я';
      }
      // Мужские на согласную (кроме шипящих)
      if (/[^аеёиоуыэюяьъ]$/.test(lower) && !/[жчшщ]$/.test(lower)) {
        return word + 'а';
      }
      // Женские на -а (не -ия)
      if (/а$/.test(lower) && !/ия$/.test(lower)) {
        return word.slice(0, -1) + 'ы';
      }
      // Женские на -ия
      if (/ия$/.test(lower)) {
        return word.slice(0, -2) + 'ии';
      }
      // Женские на -я
      if (/я$/.test(lower)) {
        return word.slice(0, -1) + 'и';
      }
      // Неизменяемые или нераспознанные
      return word;
    })
    .join(' ');
}

/**
 * Склонение русского имени/фамилии в творительный падеж («с кем?»).
 * Обрабатывает типичные окончания мужских и женских имён и фамилий.
 * Если имя не распознаётся как русское — возвращает исходное.
 */
export function instrumentalCase(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return name;

  return parts
    .map((word) => {
      const lower = word.toLowerCase();

      // Фамилии на -ов/-ев/-ёв/-ин/-ын (муж.)
      if (/^(.+)(ов|ев|ёв|ин|ын)$/.test(lower)) {
        return word + 'ым';
      }
      // Фамилии на -ова/-ева/-ёва/-ина/-ына (жен.)
      if (/^(.+)(ова|ева|ёва|ина|ына)$/.test(lower)) {
        return word.slice(0, -1) + 'ой';
      }
      // Фамилии на -ский/-ской/-цкий/-цкой (муж.)
      if (/^(.+)(ский|ской|цкий|цкой)$/.test(lower)) {
        return word.replace(/(ский|ской|цкий|цкой)$/i, 'ким');
      }
      // Фамилии на -ская/-цкая (жен.)
      if (/^(.+)(ская|цкая)$/.test(lower)) {
        return word.replace(/(ская|цкая)$/i, 'кой');
      }
      // Мужские на -ий (Виталий → Виталием, Дмитрий → Дмитрием)
      if (/ий$/.test(lower)) {
        return word.slice(0, -2) + 'ием';
      }
      // Мужские на -й (остальные: Андрей → Андреем, Сергей → Сергеем)
      if (/й$/.test(lower)) {
        return word.slice(0, -1) + 'ем';
      }
      // Мужские имена/фамилии на согласную (кроме шипящих)
      if (/[^аеёиоуыэюяьъ]$/.test(lower) && !/[жчшщ]$/.test(lower)) {
        return word + 'ом';
      }
      // Женские на -а (не -ия)
      if (/а$/.test(lower) && !/ия$/.test(lower)) {
        return word.slice(0, -1) + 'ой';
      }
      // Женские на -я / -ия
      if (/ия$/.test(lower)) {
        return word.slice(0, -2) + 'ией';
      }
      if (/я$/.test(lower)) {
        return word.slice(0, -1) + 'ей';
      }
      // Неизменяемые или нераспознанные
      return word;
    })
    .join(' ');
}
