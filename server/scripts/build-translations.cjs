const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..', '..');
const langDir = path.join(projectRoot, 'lang');
const outputDir = path.resolve(__dirname, '..', 'src', 'i18n');

function stripPhpComments(source) {
  let result = '';
  let index = 0;
  let quote = null;

  while (index < source.length) {
    const char = source[index];

    if (quote) {
      result += char;

      if (char === '\\') {
        result += source[index + 1] ?? '';
        index += 2;
        continue;
      }

      if (char === quote) {
        quote = null;
      }

      index += 1;
      continue;
    }

    if (char === "'" || char === '"') {
      quote = char;
      result += char;
      index += 1;
      continue;
    }

    if (char === '/' && source[index + 1] === '/') {
      while (index < source.length && source[index] !== '\n') {
        index += 1;
      }
      continue;
    }

    if (char === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2);
      index = end === -1 ? source.length : end + 2;
      continue;
    }

    result += char;
    index += 1;
  }

  return result;
}

function parsePhpArray(rawSource) {
  const source = stripPhpComments(rawSource);
  let index = source.indexOf('return');

  if (index === -1) {
    return {};
  }

  index += 'return'.length;

  const skipWhitespace = () => {
    while (index < source.length && /\s/.test(source[index])) {
      index += 1;
    }
  };

  const parseString = () => {
    const quote = source[index];
    index += 1;
    let value = '';

    while (index < source.length) {
      const char = source[index];

      if (char === '\\') {
        index += 1;
        const next = source[index];
        const escapes = { n: '\n', r: '\r', t: '\t', '\\': '\\', "'": "'", '"': '"' };
        value += escapes[next] ?? next;
        index += 1;
        continue;
      }

      if (char === quote) {
        index += 1;
        break;
      }

      value += char;
      index += 1;
    }

    return value;
  };

  const parseScalar = () => {
    if (source[index] === "'" || source[index] === '"') {
      return parseString();
    }

    let value = '';

    while (index < source.length && !/[,\]\)]/.test(source[index])) {
      value += source[index];
      index += 1;
    }

    return value.trim();
  };

  const parseKey = () => {
    if (source[index] === "'" || source[index] === '"') {
      return parseString();
    }

    let value = '';

    while (index < source.length && /[0-9]/.test(source[index])) {
      value += source[index];
      index += 1;
    }

    return Number(value);
  };

  const parseArray = (closing) => {
    const result = {};
    let autoIndex = 0;

    while (index < source.length) {
      skipWhitespace();

      if (source[index] === closing) {
        index += 1;
        break;
      }

      if (source[index] === ',') {
        index += 1;
        continue;
      }

      const keyStart = index;
      const key = parseKey();

      skipWhitespace();

      if (source[index] === '=' && source[index + 1] === '>') {
        index += 2;
        skipWhitespace();

        if (source[index] === '[') {
          index += 1;
          result[key] = parseArray(']');
          continue;
        }

        if (source.startsWith('array', index)) {
          index += 5;
          skipWhitespace();
          index += 1;
          result[key] = parseArray(')');
          continue;
        }

        result[key] = parseScalar();
        continue;
      }

      index = keyStart;
      const value = parseScalar();
      result[autoIndex] = value;
      autoIndex += 1;
    }

    return result;
  };

  skipWhitespace();

  if (source[index] === '[') {
    index += 1;
    return parseArray(']');
  }

  if (source.startsWith('array', index)) {
    index += 5;
    skipWhitespace();
    index += 1;
    return parseArray(')');
  }

  return {};
}

function loadLocale(locale) {
  const localeDir = path.join(langDir, locale);
  const messages = {};

  const flatten = (value, pathPrefix) => {
    for (const [key, nested] of Object.entries(value)) {
      const composed = `${pathPrefix}.${key}`;

      if (nested && typeof nested === 'object') {
        flatten(nested, composed);
      } else {
        messages[composed] = nested;
      }
    }
  };

  const walk = (currentDir, prefix) => {
    for (const entry of fs.readdirSync(currentDir)) {
      const fullPath = path.join(currentDir, entry);

      if (fs.statSync(fullPath).isDirectory()) {
        walk(fullPath, `${prefix}${entry}.`);
        continue;
      }

      if (!entry.endsWith('.php')) {
        continue;
      }

      const group = entry.replace(/\.php$/, '');
      const parsed = parsePhpArray(fs.readFileSync(fullPath, 'utf8'));

      flatten(parsed, `${prefix}${group}`);
    }
  };

  walk(localeDir, '');

  return messages;
}

fs.mkdirSync(outputDir, { recursive: true });

const locales = fs
  .readdirSync(langDir)
  .filter((entry) => fs.statSync(path.join(langDir, entry)).isDirectory());

const combined = {};

for (const locale of locales) {
  const messages = loadLocale(locale);

  fs.writeFileSync(path.join(outputDir, `${locale}.json`), JSON.stringify(messages, null, 2));
  combined[locale] = messages;
}

fs.writeFileSync(
  path.join(outputDir, 'index.ts'),
  `export const translations = ${JSON.stringify(combined)} as const;\n\nexport type TranslationLocale = keyof typeof translations;\n`,
);

console.log(`locales=${locales.length}`);
