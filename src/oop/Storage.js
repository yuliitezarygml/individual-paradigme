// ===== ООП: сохранение в localStorage и в JSON-файл =====
import { Board } from './Board.js';
import { User } from './User.js';

// Пустые поля (null) не записываем — при загрузке конструктор подставит значения по умолчанию
const skipEmpty = (key, value) => (value === null ? undefined : value);

export class Storage {
  constructor(key = 'kanban-v1', backend = globalThis.localStorage) {
    this.key = key;
    this.backend = backend;
  }

  save(board, users) {
    this.backend.setItem(this.key, Storage.serialize(board, users, 0));
  }

  load() {
    const raw = this.backend.getItem(this.key);
    if (!raw) return null;
    try { return Storage.parse(raw); } catch { return null; }
  }

  // Настройки интерфейса (вид и т.п.) — отдельно от данных
  getPref(name, fallback) {
    try { return JSON.parse(this.backend.getItem(`${this.key}:${name}`)) ?? fallback; } catch { return fallback; }
  }
  setPref(name, value) { this.backend.setItem(`${this.key}:${name}`, JSON.stringify(value)); }

  static serialize(board, users, indent = 2) {
    return JSON.stringify({ tasks: board.toJSON(), limits: board.limits, users: users.map(u => u.toJSON()) }, skipEmpty, indent);
  }
  static parse(text) {
    const { tasks, users, limits = {} } = JSON.parse(text);
    if (!Array.isArray(tasks) || !Array.isArray(users)) throw new Error('format');
    return { board: Board.fromJSON(tasks, limits), users: users.map(u => new User(u)) };
  }
}
