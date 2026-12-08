// ===== ООП: доска. Неизменяемая: каждый метод возвращает НОВУЮ доску =====
import { Task } from './Task.js';

export class Board {
  #tasks;
  #limits; // WIP-лимиты колонок: { doing: 3 }

  constructor(tasks = [], limits = {}) {
    this.#tasks = Object.freeze([...tasks]);
    this.#limits = Object.freeze({ ...limits });
  }

  get tasks() { return this.#tasks; }
  get limits() { return this.#limits; }

  // Все изменения проходят через один приватный метод — лимиты сохраняются
  #next(tasks, limits = this.#limits) { return new Board(tasks, limits); }

  find(id) { return this.#tasks.find(t => t.id === id); }
  add(task) { return this.#next([...this.#tasks, task]); }
  remove(id) { return this.#next(this.#tasks.filter(t => t.id !== id)); }
  removeWhere(predicate) { return this.#next(this.#tasks.filter(t => !predicate(t))); }

  // Если статус не меняется — возвращаем ту же доску (в истории не появится лишний шаг)
  move(id, status) {
    const task = this.find(id);
    return !task || task.status === status ? this : this.update(id, { status });
  }
  update(id, changes) {
    return this.#next(this.#tasks.map(t => (t.id === id ? t.with(changes) : t)));
  }
  // Изменить все задачи, подходящие под условие (напр. снять удалённого человека)
  updateWhere(predicate, changes) {
    return this.#next(this.#tasks.map(t => (predicate(t) ? t.with(changes) : t)));
  }
  // Заменить задачу целиком (результат её собственного метода, напр. toggleCheck)
  replace(task) {
    return this.#next(this.#tasks.map(t => (t.id === task.id ? task : t)));
  }
  duplicate(id) {
    const task = this.find(id);
    return task ? this.add(task.duplicate()) : this;
  }

  setLimit(status, limit) {
    const { [status]: _, ...rest } = this.#limits;
    return this.#next(this.#tasks, limit > 0 ? { ...rest, [status]: limit } : rest);
  }
  // Колонка переполнена?
  isOverLimit(status) {
    const limit = this.#limits[status];
    return Boolean(limit) && this.#tasks.filter(t => t.status === status).length > limit;
  }

  toJSON() { return this.#tasks.map(t => t.toJSON()); }
  static fromJSON(list, limits = {}) { return new Board(list.map(Task.fromJSON), limits); }
}
