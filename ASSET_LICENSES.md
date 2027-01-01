# Реестр материалов

| Путь | Происхождение | Условия |
|---|---|---|
| src/engine/architecture.ts | Собственные процедурные дома, стены, башни, знамёна, мельница и сцена строительства | Исходный материал проекта |
| src/engine/nature.ts, terrain.ts, paint.ts | Собственные примитивы Canvas, шум, рельеф, растительность, тени и вода | Исходный материал проекта |
| src/ui/icons.ts | Оригинальные контуры и цветные SVG ресурсов, герб и свиток | Исходный материал проекта |
| src/ui/style.css | Локальные системные шрифты с запасными семействами serif и sans-serif | Файлы шрифтов не распространяются |
| Скриншоты | Захват собственного клиента в Playwright | Исходный материал проекта |

Нет фотографий, портретов, изображений животных, импортированных наборов тайлов, музыки или удалённых ассетов. Изображения не взяты из других игр. Распространение оригинальной графики регулируется владельцем проекта. Отдельная публичная лицензия на игру не назначена.

## Инструменты

В сборке используются [TypeScript](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) (Apache-2.0), [esbuild](https://github.com/evanw/esbuild/blob/main/LICENSE.md) (MIT), при проверках — [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) (Apache-2.0). Браузер и тестовые инструменты в клиент не включаются. Версии зафиксированы в package-lock.json.

Инженерные файлы .agents/skills не попадают в клиент. Набор [Addy Osmani Agent Skills](https://github.com/addyosmani/agent-skills) поставляется по MIT. [Unslop](https://github.com/heydamir/unslop), Damir Sokolovsky, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Оригинальные файлы и сведения об авторстве сохранены.

Для форматирования исходников используется [Prettier](https://github.com/prettier/prettier/blob/main/LICENSE) (MIT), только в разработке.
