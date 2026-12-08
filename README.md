# Taskboard — POO + Programare funcțională

Lucrare individuală. Pur JavaScript (ES modules), fără biblioteci.

## Structura

```
src/
├── oop/              ← ООП: «КТО есть в программе» (сущности и инструменты)
│   ├── Task.js           Task → BugTask, FeatureTask; чек-лист, метки, дата завершения
│   ├── Board.js          доска: неизменяемая, WIP-лимиты, дублирование
│   ├── User.js           член команды
│   ├── Storage.js        localStorage, JSON-копия, настройки
│   ├── ZipWriter.js      упаковщик ZIP (.xlsx — это ZIP)
│   └── ExcelExporter.js  собирает файл Excel из частей
├── functional/       ← ФУНКЦИОНАЛЬНО: «ЧТО делаем с данными» (чистые функции)
│   ├── core.js           pipe, allOf — композиция
│   ├── filters.js        фильтры-предикаты, сроки (сегодня / 7 дней / просрочено)
│   ├── sorting.js        сортировка копии массива
│   ├── grouping.js       groupBy через reduce
│   ├── stats.js          статистика: по дням, среднее время, метки, нагрузка
│   ├── history.js        undo / redo
│   ├── dates.js          даты, сетка календаря
│   ├── quickadd.js       разбор строки «… #метка @имя !1 ^завтра»
│   ├── text.js           подсветка поиска, цвет метки
│   ├── report.js         задачи → данные отчёта
│   └── xlsx.js           данные отчёта → XML Excel (листы, стили, графики)
└── ui/               ← интерфейс: связывает обе части
    ├── app.js            состояние, события, диалоги
    ├── components.js     общие элементы (чипы, аватары, бейджи)
    └── views/            Tablă, Listă, Calendar, Statistică
```

## Запуск

```
./run.sh   # затем http://localhost:8000
```

## Funcționalități

- **4 vizualizări**: Tablă (kanban), Listă (tabel), Calendar, Statistică (grafice) — și link direct: `#calendar`
- **Scriere rapidă**: `Repară login #ui @maria !1 ^mâine bug:` — cu previzualizare înainte de adăugare
- Sarcini cu **descriere, checklist (progres), etichete, termen, prioritate, responsabil**
- **Limite WIP** pe coloane (clic pe numărul din antetul coloanei)
- Filtre: căutare (cu evidențiere), tip, responsabil, etichetă, termen (Azi / 7 zile / Întârziate / Fără termen)
- Calendar: tragi sarcina pe altă zi → se schimbă termenul; „+” pe o zi → sarcină nouă cu acel termen
- Duplicare, ștergere cu „Anulează”, Undo / Redo, golire coloană „Gata”
- **Export Excel** cu stiluri, filtre, culori și 3 grafice native; backup JSON
- Echipa editabilă, temă luminoasă / întunecată, scurtături de tastatură (`?`)
