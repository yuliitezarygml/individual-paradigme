// ===== ООП: сущность «Задача» + наследование =====

export const STATUSES = ['todo', 'doing', 'done'];
export const STATUS_LABELS = { todo: 'De făcut', doing: 'În lucru', done: 'Gata' };

export class Task {
  #id; #title; #status; #priority; #assigneeId; #createdAt; #dueDate;
  #description; #tags; #checklist; #completedAt;

  constructor({
    id, title, status = 'todo', priority = 2, assigneeId = null, createdAt = Date.now(), dueDate = null,
    description = '', tags = [], checklist = [], completedAt = null,
  }) {
    this.#id = id ?? crypto.randomUUID();
    this.#title = title;
    this.#status = status;
    this.#priority = Number(priority); // 1 = высокий, 3 = низкий
    this.#assigneeId = assigneeId || null;
    this.#createdAt = createdAt;
    this.#dueDate = dueDate || null; // 'YYYY-MM-DD'
    this.#description = description ?? '';
    // Метки: без пробелов, в нижнем регистре, без повторов
    this.#tags = Object.freeze([...new Set(tags.map(t => String(t).trim().toLowerCase().replace(/^#/, '')).filter(Boolean))]);
    this.#checklist = Object.freeze(checklist.map(i => Object.freeze({ id: i.id ?? crypto.randomUUID(), text: i.text, done: Boolean(i.done) })));
    this.#completedAt = status === 'done' ? (completedAt ?? Date.now()) : null;
  }

  get id() { return this.#id; }
  get title() { return this.#title; }
  get status() { return this.#status; }
  get priority() { return this.#priority; }
  get assigneeId() { return this.#assigneeId; }
  get createdAt() { return this.#createdAt; }
  get dueDate() { return this.#dueDate; }
  get description() { return this.#description; }
  get tags() { return this.#tags; }
  get checklist() { return this.#checklist; }
  get completedAt() { return this.#completedAt; }
  get type() { return 'task'; }

  // Прогресс чек-листа: { done, total }
  get progress() {
    return { done: this.#checklist.filter(i => i.done).length, total: this.#checklist.length };
  }

  // Полиморфизм: наследники переопределяют
  describe() { return 'Task'; }
  // Вес для статистики (story points / срочность)
  get weight() { return 1; }

  toJSON() {
    return {
      type: this.type, id: this.#id, title: this.#title, status: this.#status,
      priority: this.#priority, assigneeId: this.#assigneeId, createdAt: this.#createdAt, dueDate: this.#dueDate,
      description: this.#description, tags: [...this.#tags], checklist: this.#checklist.map(i => ({ ...i })),
      completedAt: this.#completedAt,
    };
  }

  // Неизменяемость: вместо изменения возвращаем НОВЫЙ объект.
  // Правило предметной области: при переходе в «Gata» запоминаем время завершения.
  with(changes) {
    const next = { ...this.toJSON(), ...changes };
    if ('status' in changes && changes.status !== this.#status)
      next.completedAt = changes.status === 'done' ? Date.now() : null;
    return Task.fromJSON(next);
  }

  // Копия с новым id (для «Дублировать»)
  duplicate() {
    const { id, createdAt, completedAt, ...rest } = this.toJSON();
    return Task.fromJSON({ ...rest, title: `${this.#title} (copie)`, status: 'todo', checklist: rest.checklist.map(({ text }) => ({ text, done: false })) });
  }

  toggleCheck(itemId) {
    return this.with({ checklist: this.#checklist.map(i => (i.id === itemId ? { ...i, done: !i.done } : i)) });
  }

  // Фабрика: по полю type создаёт нужный подкласс
  static fromJSON(data) {
    const classes = { task: Task, bug: BugTask, feature: FeatureTask };
    const Cls = classes[data.type] ?? Task;
    return new Cls(data);
  }
}

export class BugTask extends Task {
  #severity;
  constructor(data) {
    super(data);
    this.#severity = data.severity ?? 'minor'; // minor | major | critical
  }
  get type() { return 'bug'; }
  get severity() { return this.#severity; }
  get weight() { return { minor: 1, major: 3, critical: 5 }[this.#severity] ?? 1; }
  describe() { return `Bug · ${this.#severity}`; }
  toJSON() { return { ...super.toJSON(), severity: this.#severity }; }
}

export class FeatureTask extends Task {
  #estimate;
  constructor(data) {
    super(data);
    this.#estimate = Number(data.estimate ?? 1); // story points
  }
  get type() { return 'feature'; }
  get estimate() { return this.#estimate; }
  get weight() { return this.#estimate; }
  describe() { return `Feature · ${this.#estimate} SP`; }
  toJSON() { return { ...super.toJSON(), estimate: this.#estimate }; }
}
