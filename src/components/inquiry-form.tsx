import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2, LockKeyhole, FlaskConical } from 'lucide-react';
import { formSchema, debts, type Inquiry } from '@/lib/leads';
import { useDemo } from './demo-store';
import { Choice } from './shared';
const initial: Inquiry = { name: '', phone: '', telegram: '', debt: 'Не знаю', overdue: 'Не знаю', region: '', method: 'Телефон', comment: '', processing: false, transfer: false };
export function InquiryForm() {
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState('');
  const [busy, setBusy] = useState(false);
  const demo = useDemo();
  function field<K extends keyof Inquiry>(key: K, v: Inquiry[K]) { setValue(p => ({ ...p, [key]: v })); setErrors(p => ({ ...p, [key]: '' })); }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = formSchema.safeParse(value);
    if (!parsed.success) { const next: Record<string, string> = {}; parsed.error.issues.forEach(i => { const key = String(i.path[0]); if (!next[key]) next[key] = i.message; }); setErrors(next); return; }
    setBusy(true);
    try { await new Promise<void>(resolve => requestAnimationFrame(() => resolve())); setSent(demo.add(parsed.data)); setValue(initial); } catch { setErrors({ submit: 'Не удалось создать DEMO-запись. Попробуйте ещё раз.' }); } finally { setBusy(false); }
  }
  const input = (key: 'name' | 'phone' | 'telegram' | 'region', label: string, placeholder: string, maxLength: number) => <label className="field">{label}<input value={value[key]} onChange={e => field(key, e.target.value)} placeholder={placeholder} maxLength={maxLength} autoComplete="off" aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `error-${key}` : undefined}/>{errors[key] && <span className="field-error" id={`error-${key}`}>{errors[key]}</span>}</label>;
  if (sent) return <div className="form-success" role="status"><CheckCircle2 size={48}/><h3>Тестовое обращение создано</h3><p>{sent} доступно в демонстрационной CRM. Мы никому не отправляли данные и не будем с вами связываться.</p><Link to="/admin" className="btn primary">Открыть CRM <ArrowRight size={17}/></Link><button className="text-button" onClick={() => setSent('')}>Проверить форму ещё раз</button></div>;
  return <form onSubmit={submit} noValidate className="inquiry-form">
    <div className="form-heading"><span className="eyebrow">ПЕРВЫЙ ШАГ К ЯСНОСТИ</span><h3>Обсудить ситуацию</h3><p>В рабочем сервисе специалист сможет оценить ваши обстоятельства. Сейчас — только демонстрация.</p></div>
    <div className="form-demo"><FlaskConical size={19}/><div><strong>Не вводите реальные данные</strong><p>Разрешены только тестовые контакты. Имя, регион и комментарий при создании записи заменяются вымышленными.</p><button type="button" className="text-button" onClick={() => { setValue(p => ({ ...p, name: 'Демо посетитель', phone: '+7 (000) 000-00-00', telegram: '@demo_debt_test', region: 'Демо-регион', comment: 'Тестовая ситуация' })); setErrors({}); }}>Заполнить тестовый пример <ArrowRight size={13}/></button></div></div>
    <div className="form-grid">{input('name', 'Как к вам обращаться · необязательно', 'Демо посетитель', 60)}{input('region', 'Регион · необязательно', 'Демо-регион', 60)}{input('phone', 'Телефон', '+7 (000) 000-00-00', 25)}{input('telegram', 'Telegram', '@demo_debt_test', 40)}<label className="field">Примерная сумма долга<Choice label="Примерная сумма долга" value={value.debt} options={debts} onChange={v => field('debt', debts.find(d => d === v) ?? 'Не знаю')}/></label><label className="field">Есть ли просрочки?<Choice label="Есть ли просрочки?" value={value.overdue} options={['Да', 'Нет', 'Не знаю']} onChange={v => field('overdue', v === 'Да' ? 'Да' : v === 'Нет' ? 'Нет' : 'Не знаю')}/></label></div>
    <fieldset className="method"><legend>Удобный способ связи</legend>{(['Телефон', 'Telegram'] as const).map(v => <label key={v}><input type="radio" name="method" value={v} checked={value.method === v} onChange={() => field('method', v)}/>{v}</label>)}</fieldset>
    <label className="field">Короткий комментарий · необязательно<textarea rows={3} value={value.comment} maxLength={500} placeholder="Только вымышленная ситуация. Не указывайте документы и личные сведения." onChange={e => field('comment', e.target.value)}/><span className="field-hint">{value.comment.length}/500</span></label>
    <div className="consents"><label><input type="checkbox" checked={value.processing} onChange={e => field('processing', e.target.checked)}/><span>Даю <Link to="/documents" search={{ doc: 'processing' }}>согласие на обработку персональных данных</Link> и ознакомлен(а) с <Link to="/documents" search={{ doc: 'policy' }}>политикой</Link>.</span></label>{errors['processing'] && <p className="field-error">{errors['processing']}</p>}<label><input type="checkbox" checked={value.transfer} onChange={e => field('transfer', e.target.checked)}/><span>Отдельно даю <Link to="/documents" search={{ doc: 'transfer' }}>согласие на передачу контактных данных партнёру АСПБ</Link> для обсуждения ситуации.</span></label>{errors['transfer'] && <p className="field-error">{errors['transfer']}</p>}</div>
    <p className="legal-small">Тексты согласий — DEMO-заглушки, требующие проверки юристом. Отметки не запускают реальную передачу.</p>
    {errors['submit'] && <p role="alert" className="field-error">{errors['submit']}</p>}{Object.values(errors).some(Boolean) && <p role="alert" className="field-error">Проверьте поля и оба согласия выше.</p>}
    <button className="btn primary form-submit" disabled={busy || !demo.ready}>{busy ? 'Создаём DEMO-запись…' : 'Создать тестовое обращение'}<ArrowRight size={18}/></button><div className="form-footnote"><LockKeyhole size={13}/>Без отправки данных и реальных звонков</div>
  </form>;
}