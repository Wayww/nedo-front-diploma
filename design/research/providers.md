# Проверка поиска мобильных референсов

Проверено 25 ноября 2026 года. Перед запуском проверены исходники, сетевые адреса и аргументы инструментов на указанных Git-ревизиях. Сборки выполнены во временной папке с `npm ci --ignore-scripts --no-audit --no-fund`, затем `npm run build`. Запросы шли по MCP stdio с Node.js 26.8.1. Проверка ограничена метаданными. Аккаунты, ключи, cookies и загрузка изображений не использовались.

| Провайдер | Проверенная ревизия | Источник |
|---|---|---|
| Design-MCP | `b13d82a8d849e9a6a589a5f7cf90f3844514c20a` | Поиск передаёт текст и фильтр платформы в публичный каталог Refero. Поиск стилистик читает локальный индекс, детали стилистик и другие инструменты могут обращаться к внешним ресурсам. [Клиент Refero на проверенной ревизии](https://github.com/NerdBaba/Design-MCP/blob/b13d82a8d849e9a6a589a5f7cf90f3844514c20a/src/client/refero.ts) |
| Screenshots Design Inspiration | `c2000d1adda5478014ba28b15989bf687eff880c` | По умолчанию читает публичный `https://screenshots.designknowledgebase.com/api/products.json`. Поиск локально сопоставляет имена приложений и теги. Для проверки скачаны только исходники MCP и корневые метаданные, без дерева галереи. [Загрузка каталога](https://github.com/joesteinkamp/screenshots-design-inspiration/blob/c2000d1adda5478014ba28b15989bf687eff880c/mcp-server/src/data.ts) · [Логика поиска](https://github.com/joesteinkamp/screenshots-design-inspiration/blob/c2000d1adda5478014ba28b15989bf687eff880c/mcp-server/src/tools.ts) |

## Выдача

Оба сервера ответили на `tools/list` и три вызова поиска. Design-MCP зарегистрировал 13 инструментов, Screenshots Design Inspiration — 7. Ниже перечислены первые шесть результатов или вся выборка, если она короче. Релевантность оценивалась только по названию приложения и метаданным экрана.

| Сценарий и точный запрос | Design-MCP | Screenshots Design Inspiration |
|---|---|---|
| Сортировка позиций — `mobile investment portfolio holdings sort by weight or return` | Acorns и Copilot. В тегах есть списки и графики. Сортировка по весу или доходности осталась неподтверждённой. | Snag.work, When I Work, AllWork, Apple Shortcuts, Forge и TripAdvisor. Релевантный инвестиционный сценарий в этой выборке не найден. |
| Риск и просадка — `portfolio risk drawdown downside risk chart` | Acorns, UGLYCASH, Copilot и Apple Stocks. Есть графики и панели с деталями. Метаданные не подтверждают график просадки или риск портфеля. | Mimo и Sentieo. Теги Sentieo указывают на плотные таблицы и графики. Конкретный сценарий просадки остался неподтверждённым. |
| Сравнение оптимизации — `portfolio optimization compare allocation before and after rebalance` | Все шесть результатов от Acorns. Есть списки, карточки и круговой график. Сравнение до и после не подтвердилось. | Gig, American Express, Apple Maps, ChowNow, Clarity Money и ComEd. Релевантное сравнение не найдено. |

Refero вернул `pagination.count: 1000` по каждому запросу. Это значение из ответа поставщика, а полнота каталога и релевантность остальных результатов не проверялись. Дополнительный поиск Screenshots Design Inspiration по iOS-тегам `portfolio`, `holdings`, `drawdown`, `allocation`, `rebalancing` в режиме `any` вернул ноль экранов.

## Как воспроизвести

Оба процесса запускаются как `node dist/index.js` после сборки. Для Design-MCP каталог сборки находится в корне исходников, для Screenshots Design Inspiration — в `mcp-server/`. Подставь каждый из трёх точных запросов в аргумент `query` MCP-вызова.

| Сервер | Инструмент | Аргументы |
|---|---|---|
| Design-MCP | `refero_search_screens` | `{"query":"…","platform":"ios","response_format":"json"}` |
| Screenshots Design Inspiration | `search_inspiration` | `{"query":"…","platform":"iOS","form_factor":"phone","limit":6}` |
| Screenshots Design Inspiration | `search_screenshots_by_tags` | `{"tags":["portfolio","holdings","drawdown","allocation","rebalancing"],"match":"any","platform":"iOS","limit":6}` |

## Применение в Diploma

1. Начинай с локального каталога и первичных продуктовых источников. Правила проекта берутся из карты v6 и спецификаций сценариев.
2. Design-MCP пригоден как дополнительное обнаружение UI-приёмов. Перед использованием запиши публичную ссылку и конкретное наблюдение. Считай совпадение по названию продукта или тегу кандидатом на проверку.
3. Screenshots Design Inspiration оставь для общих паттернов мобильных списков, состояний и навигации. Для инвестиционного пилота его поисковая выдача оказалась слабее.
4. У Design-MCP также зарегистрирован `refero_save_design_md` с произвольным путём записи. Для задач поиска достаточно `refero_search_screens`; при постоянном подключении предпочтительна конфигурация, открывающая только нужные инструменты исследования.
