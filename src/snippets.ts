export const languages = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  java: 'Java',
  cpp: 'C++',
  c: 'C',
  swift: 'Swift',
  rust: 'Rust',
  go: 'Go',
  css: 'CSS',
  markup: 'HTML',
  sql: 'SQL',
  bash: 'Bash',
  yaml: 'YAML',
  docker: 'Dockerfile',
  text: 'Plain text',
}

export type Source = {
  language: keyof typeof languages
  code: string
}

export type PracticeFile = Source & { id: string; name: string }

export type Snippet = { id: string; title: string; question?: string } & (
  | (Source & { files?: never })
  | { files: PracticeFile[] }
)

const fileLanguages: Partial<Record<string, Source['language']>> = {
  py: 'python',
  js: 'javascript',
  ts: 'typescript',
  java: 'java',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  swift: 'swift',
  rs: 'rust',
  go: 'go',
  css: 'css',
  html: 'markup',
  sql: 'sql',
  sh: 'bash',
  yaml: 'yaml',
  yml: 'yaml',
}

export function fileLanguage(path: string): Source['language'] {
  const name = path.trim().split('/').at(-1)?.toLowerCase() ?? ''
  if (name === 'dockerfile' || name.startsWith('dockerfile.') || name.endsWith('.dockerfile'))
    return 'docker'
  const extension = name.match(/\.([a-z]+)$/)?.[1]
  return extension && Object.hasOwn(fileLanguages, extension) ? fileLanguages[extension]! : 'text'
}

export const samples = [
  {
    id: 'binary',
    title: 'Binary Search',
    language: 'javascript',
    code: `function binarySearch(arr, target) {
  let lo = 0;
  let hi = arr.length - 1;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);

    if (arr[mid] === target) return mid;

    if (arr[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return -1;
}`,
  },
  {
    id: 'two',
    title: 'Two Sum',
    language: 'python',
    code: `def two_sum(nums, target):
    seen = {}

    for i, num in enumerate(nums):
        diff = target - num
        if diff in seen:
            return [seen[diff], i]
        seen[num] = i

    return []`,
  },
  {
    id: 'debounce',
    title: 'Debounce',
    language: 'javascript',
    code: `function debounce(fn, delay) {
  let timer;

  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      fn.apply(this, args);
    }, delay);
  };
}`,
  },
  {
    id: 'factorial',
    title: 'Factorial',
    language: 'python',
    code: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)`,
  },
  {
    id: 'reverse',
    title: 'Reverse a String',
    language: 'swift',
    code: `func reverse(_ input: String) -> String {
    return String(input.reversed())
}`,
  },
] satisfies Snippet[]
