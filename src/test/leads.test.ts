import { describe, it, expect } from 'vitest';
import { formSchema, makeDemoLead, seedLeads, changeStatus, filterLeads, exportCsv, maskPhone, csvCell, type Inquiry } from '@/lib/leads';
const valid: Inquiry = { name:'Тест', phone:'+7 (000) 000-00-00', telegram:'', debt:'Не знаю', overdue:'Нет', region:'Тест', method:'Телефон', comment:'Тест', processing:true, transfer:true };
describe('Правила демонстрационных обращений', () => {
 it('требует контакт', () => { expect(formSchema.safeParse({...valid,phone:''}).success).toBe(false); });
 it('требует отдельного согласия на обработку', () => { expect(formSchema.safeParse({...valid,processing:false}).success).toBe(false); });
 it('требует отдельного согласия на передачу', () => { expect(formSchema.safeParse({...valid,transfer:false}).success).toBe(false); });
 it('принимает Telegram без телефона', () => { expect(formSchema.safeParse({...valid, phone:'',telegram:'@demo_debt_test',method:'Telegram'}).success).toBe(true); });
 it('отклоняет реальные контакты', () => { expect(formSchema.safeParse({...valid,phone:'+7 (999) 123-45-67'}).success).toBe(false); expect(formSchema.safeParse({...valid,telegram:'@real_user'}).success).toBe(false); });
 it('способ связи требует соответствующий контакт', () => { expect(formSchema.safeParse({...valid,method:'Telegram'}).success).toBe(false); });
 it('свободный текст не переносится в CRM', () => { const l = makeDemoLead(valid,'2026-12-21T10:00:00Z','DEMO-9'); expect(l.name).toBe('Демо посетитель'); expect(l.region).toBe('Демо-регион'); expect(l.comment).not.toBe(valid.comment); expect(l.isTest).toBe(true); expect(l.consents.map(c=>c.purpose)).toEqual(['processing','partner_transfer']); });
 it('изменение статуса оставляет историю и только имитирует передачу', () => { const l=seedLeads[0]; if(!l) throw new Error('Нет seed'); const next=changeStatus(l,'Передан партнёру','2026-12-21T11:00:00Z'); expect(next.status).toBe('Передан партнёру'); expect(next.events.at(-1)?.text).toContain('данные не переданы'); expect(l.status).toBe('Новый'); });
 it('без согласия статус передачи запрещён', () => { const l=seedLeads[0]; if(!l) throw new Error('Нет seed'); expect(()=>changeStatus({...l,consents:[]},'Передан партнёру','2026-12-21T11:00:00Z')).toThrow(); });
 it('фильтрует по тексту, статусу и включительным датам', () => { expect(filterLeads(seedLeads,'анна','Новый','2026-12-21','2026-12-21')).toHaveLength(1); expect(filterLeads(seedLeads,'отсутствует')).toHaveLength(0); });
 it('CSV содержит только тестовые данные и маскирует телефоны', () => { const csv=exportCsv(seedLeads); expect(csv).toContain('ТЕСТОВЫЕ ДАННЫЕ'); expect(csv).not.toContain('+7 (000)'); expect(csv).toContain(maskPhone('+7 (000) 000-00-00')); });
 it('CSV защищает формулы и кавычки', () => { expect(csvCell('=SUM(1)')).toBe('"\'=SUM(1)"'); expect(csvCell('а"б')).toBe('"а""б"'); });
});
describe('Ограничения длины и тестового экспорта', () => {
 it('отклоняет слишком длинный комментарий', () => { expect(formSchema.safeParse({...valid,comment:'а'.repeat(501)}).success).toBe(false); });
 it('отклоняет недемонстрационную запись в CSV даже при обходе типов', () => { const unsafe: unknown = {...seedLeads[0],isTest:false}; expect(() => exportCsv([unsafe as typeof seedLeads[number]])).toThrow('только для тестовых'); });
});