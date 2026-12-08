// ===== ООП: пользователь =====
export class User {
  constructor({ id, name, color }) {
    this.id = id ?? crypto.randomUUID();
    this.name = name;
    this.color = color;
  }
  get initials() { return this.name.split(' ').map(w => w[0]).join('').toUpperCase(); }
  toJSON() { return { id: this.id, name: this.name, color: this.color }; }
}
