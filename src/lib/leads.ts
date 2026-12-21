import { z } from 'zod';

export const statuses = ['Новый', 'Связаться', 'Квалифицирован', 'Передан партнёру', 'Договор', 'Не подходит', 'Отказ'] as const;
export type Status = typeof statuses[number];
export const debts = ['До 300 000 ₽', '300 000 – 500 000 ₽', '500 000 – 1 млн ₽', 'Более 1 млн ₽', 'Не знаю'] as const;
export const formSchema = z.object({
  name: z.string().trim().max(60, 'Не более 60 символов'),
  phone: z.string().trim().max(25),
  telegram: z.string().trim().max(40),
  debt: z.enum(debts),
  overdue: z.enum(['Да', 'Нет', 'Не знаю']),
  region: z.string().trim().max(60),
  method: z.enum(['Телефон', 'Telegram']),
  comment: z.string().trim().max(500, 'Не более 500 символов'),
  processing: z.boolean().refine(Boolean, 'Нужно согласие на обработку'),
  transfer: z.boolean().refine(Boolean, 'Нужно отдельное согласие на передачу'),
}).superRefine((v, ctx) => {
  if (!v.phone && !v.telegram) ctx.addIssue({ code: 'custom', path: ['phone'], message: 'Укажите телефон или Telegram' });
  if (v.phone && v.phone.replace(/\D/g, '') !== '70000000000') ctx.addIssue({ code: 'custom', path: ['phone'], message: 'В DEMO допустим только +7 (000) 000-00-00' });
  if (v.telegram && v.telegram !== '@demo_debt_test') ctx.addIssue({ code: 'custom', path: ['telegram'], message: 'В DEMO допустим только @demo_debt_test' });
  if (v.method === 'Телефон' && !v.phone) ctx.addIssue({ code: 'custom', path: ['phone'], message: 'Для звонка заполните тестовый телефон' });
  if (v.method === 'Telegram' && !v.telegram) ctx.addIssue({ code: 'custom', path: ['telegram'], message: 'Для Telegram заполните тестовый контакт' });
});
export type Inquiry = z.infer<typeof formSchema>;
export interface LeadEvent { id: string; at: string; text: string; }
export interface ConsentRecord { purpose: 'processing' | 'partner_transfer'; granted: true; at: string; version: 'DEMO-0.1'; partner: string; }
export interface Lead {
  id: string; name: string; phone: string; telegram: string; debt: string; overdue: string; region: string; method: string; comment: string;
  status: Status; source: string; createdAt: string; isTest: true; events: LeadEvent[]; consents: ConsentRecord[];
}
export function consentRecords(at: string): ConsentRecord[] {
  return [{ purpose: 'processing', granted: true, at, version: 'DEMO-0.1', partner: 'Демо-оператор' }, { purpose: 'partner_transfer', granted: true, at, version: 'DEMO-0.1', partner: 'АСПБ (демонстрация)' }];
}
export const seedLeads: Lead[] = [
  ['Демо Анна', 'Москва', 'Новый', '500 000 – 1 млн ₽'],
  ['Демо Михаил', 'Санкт-Петербург', 'Связаться', 'Более 1 млн ₽'],
  ['Демо Елена', 'Казань', 'Квалифицирован', '300 000 – 500 000 ₽'],
  ['Демо Сергей', 'Екатеринбург', 'Передан партнёру', 'Более 1 млн ₽'],
  ['Демо Ольга', 'Новосибирск', 'Договор', '500 000 – 1 млн ₽'],
  ['Демо Алексей', 'Пермь', 'Не подходит', 'До 300 000 ₽'],
  ['Демо Мария', 'Самара', 'Отказ', '300 000 – 500 000 ₽'],
  ['Демо Дмитрий', 'Краснодар', 'Новый', 'Не знаю'],
].map((row, i) => {
  const at = `2026-12-${String(21 - i).padStart(2, '0')}T10:00:00.000Z`;
  return { id: `DEMO-${String(1008 - i)}`, name: row[0] ?? 'Демо', region: row[1] ?? '', status: statuses.find(s => s === row[2]) ?? 'Новый', debt: row[3] ?? 'Не знаю', phone: '+7 (000) 000-00-00', telegram: '@demo_debt_test', overdue: i % 3 === 0 ? 'Не знаю' : 'Да', method: i % 2 ? 'Telegram' : 'Телефон', comment: 'Вымышленная ситуация для проверки работы CRM. Не является реальным обращением.', source: i % 3 ? 'Лендинг' : 'Демо-сценарий', createdAt: at, isTest: true, consents: consentRecords(at), events: [{ id: `seed-${i}`, at, text: 'Создана тестовая запись' }, ...(row[2] !== 'Новый' ? [{ id: `status-${i}`, at, text: `Демо-статус: ${row[2]}. Реальной передачи не было.` }] : [])] };
});
export function makeDemoLead(input: unknown, at: string, id: string): Lead {
  const value = formSchema.parse(input);
  // Free text is intentionally discarded: demo never retains identifying content.
  return { id, name: 'Демо посетитель', phone: value.phone, telegram: value.telegram, debt: value.debt, overdue: value.overdue, region: 'Демо-регион', method: value.method, comment: 'Тестовое обращение с лендинга. Свободный текст не сохраняется.', status: 'Новый', source: 'Лендинг', createdAt: at, isTest: true, consents: consentRecords(at), events: [{ id: `${id}-created`, at, text: 'Создано тестовое обращение. Получены два DEMO-согласия.' }] };
}
export function changeStatus(lead: Lead, status: Status, at: string): Lead {
  if (!statuses.includes(status)) throw new Error('Неизвестный статус');
  if (status === 'Передан партнёру' && !lead.consents.some(c => c.purpose === 'partner_transfer' && c.granted)) throw new Error('Нет согласия на передачу');
  if (lead.status === status) return lead;
  return { ...lead, status, events: [...lead.events, { id: `${lead.id}-${at}`, at, text: `Статус: ${lead.status} → ${status}${status === 'Передан партнёру' ? '. Только DEMO, данные не переданы.' : ''}` }] };
}
export function filterLeads(leads: Lead[], q = '', status = '', from = '', to = '') {
  const query = q.trim().toLocaleLowerCase('ru');
  return leads.filter(l => (!query || `${l.id} ${l.name} ${l.region} ${l.telegram}`.toLocaleLowerCase('ru').includes(query)) && (!status || l.status === status) && (!from || l.createdAt.slice(0, 10) >= from) && (!to || l.createdAt.slice(0, 10) <= to));
}
export function maskPhone(phone: string) { return phone ? '+7 (•••) •••-••-00' : '—'; }
export function csvCell(value: string) { return `"${(/^[=+\-@\t\r]/.test(value.trimStart()) ? "'" : '') + value.replaceAll('"', '""')}"`; }
export function exportCsv(leads: Lead[]) {
  if (leads.some(l => l.isTest !== true)) throw new Error('Экспорт разрешён только для тестовых записей');
  const rows = [['ID', 'Имя', 'Телефон (скрыт)', 'Регион', 'Долг', 'Статус', 'Источник', 'Создано', 'Метка'], ...leads.map(l => [l.id, l.name, maskPhone(l.phone), l.region, l.debt, l.status, l.source, l.createdAt, 'ТЕСТОВЫЕ ДАННЫЕ'])];
  return '\uFEFF' + rows.map(r => r.map(csvCell).join(';')).join('\r\n');
}
export const dateLabel = (date: string) => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' }).format(new Date(date));