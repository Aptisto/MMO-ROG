import { ru } from './ru.ts'

const locales: Record<string, typeof ru> = { ru }
export const t = locales[document.documentElement.lang] ?? ru
