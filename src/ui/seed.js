import { Board } from '../oop/Board.js';
import { Task, BugTask, FeatureTask } from '../oop/Task.js';
import { User } from '../oop/User.js';

const DAY = 864e5;
const day = offset => new Date(Date.now() + offset * DAY).toLocaleDateString('sv');
const ago = days => Date.now() - days * DAY;
const list = (...items) => items.map(([text, done]) => ({ text, done }));

export function seed() {
  const users = [
    new User({ id: 'u1', name: 'Ion Popescu', color: '#4f46e5' }),
    new User({ id: 'u2', name: 'Maria Rusu', color: '#db2777' }),
    new User({ id: 'u3', name: 'Alex Cojocaru', color: '#0d9488' }),
  ];
  const board = new Board([
    new FeatureTask({ title: 'Pagina de autentificare', status: 'doing', priority: 1, assigneeId: 'u1', estimate: 5, dueDate: day(3),
      tags: ['frontend', 'auth'], createdAt: ago(9),
      description: 'Formular cu email și parolă, validare și mesaje de eroare clare.',
      checklist: list(['Macheta formularului', true], ['Validare câmpuri', true], ['Mesaje de eroare', false], ['Test pe mobil', false]) }),
    new BugTask({ title: 'Butonul Salvează nu răspunde', status: 'todo', priority: 1, assigneeId: 'u2', severity: 'critical', dueDate: day(-1),
      tags: ['frontend'], createdAt: ago(2), description: 'Pe Safari, clicul pe „Salvează” nu face nimic. În Chrome funcționează.' }),
    new FeatureTask({ title: 'Mod întunecat', status: 'todo', priority: 3, assigneeId: 'u3', estimate: 3, dueDate: day(10),
      tags: ['design'], createdAt: ago(6) }),
    new BugTask({ title: 'Text tăiat pe mobil', status: 'doing', priority: 2, assigneeId: 'u2', severity: 'minor', dueDate: day(0),
      tags: ['mobil', 'design'], createdAt: ago(4) }),
    new FeatureTask({ title: 'Notificări prin email', status: 'todo', priority: 2, assigneeId: 'u1', estimate: 8, dueDate: day(6),
      tags: ['backend'], createdAt: ago(3),
      checklist: list(['Alege serviciul de email', false], ['Șablon mesaj', false], ['Setări utilizator', false]) }),
    new Task({ title: 'Întâlnire cu clientul', status: 'todo', priority: 2, dueDate: day(1), tags: ['planificare'], createdAt: ago(1) }),
    new BugTask({ title: 'Eroare 500 la export', status: 'doing', priority: 1, assigneeId: 'u3', severity: 'major', dueDate: day(2),
      tags: ['backend'], createdAt: ago(5) }),
    new Task({ title: 'Actualizare documentație', status: 'done', priority: 2, assigneeId: 'u1', tags: ['docs'],
      createdAt: ago(12), completedAt: ago(8) }),
    new FeatureTask({ title: 'Export CSV', status: 'done', priority: 2, assigneeId: 'u3', estimate: 2, tags: ['backend'],
      createdAt: ago(13), completedAt: ago(6) }),
    new BugTask({ title: 'Logo neclar pe ecrane Retina', status: 'done', priority: 3, assigneeId: 'u2', severity: 'minor', tags: ['design'],
      createdAt: ago(10), completedAt: ago(4) }),
    new FeatureTask({ title: 'Căutare în listă', status: 'done', priority: 1, assigneeId: 'u1', estimate: 3, tags: ['frontend'],
      createdAt: ago(8), completedAt: ago(2) }),
    new Task({ title: 'Configurare server de test', status: 'done', priority: 2, assigneeId: 'u3', tags: ['backend'],
      createdAt: ago(5), completedAt: ago(1) }),
  ], { doing: 4 });
  return { board, users };
}
