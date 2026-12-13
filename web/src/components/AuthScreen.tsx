import { useEffect, useState, type FormEvent } from 'react';
import { api, appConfig, token } from '../api';
import { Avatar } from './Avatar';

export function AuthScreen({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [open, setOpen] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Если администратор закрыл регистрацию — сразу показываем вход.
  useEffect(() => {
    appConfig().then(c => { setOpen(c.registration); if (!c.registration) setMode('login'); }).catch(() => {});
  }, []);

  const register = mode === 'register';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (register && password !== repeat) return setError('Пароли не совпадают');
    setBusy(true); setError('');
    try {
      const res = register ? await api.register(email, password, name) : await api.login(email, password);
      token.set(res.token);
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  const switchTo = (m: 'login' | 'register') => { setMode(m); setError(''); setRepeat(''); };

  return (
    <div className="auth">
      <header className="top">
        <div className="wrap">
          <div className="ava"><Avatar hero="knight" level={1} progress={0.15} /></div>
          <h1>Квест-лист</h1>
          <p className="lead">Ставь цели, выполняй квесты, получай опыт и прокачивай своего героя.</p>
        </div>
      </header>
      <form className="wrap" onSubmit={submit}>
        <h2 className="auth-title">{register ? 'Регистрация' : 'Вход'}</h2>
        {register && <>
          <label htmlFor="a-name">Имя героя</label>
          <input id="a-name" type="text" required maxLength={40} autoComplete="nickname" value={name} onChange={e => setName(e.target.value)} />
        </>}
        <label htmlFor="a-email">Email</label>
        <input id="a-email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} />
        <label htmlFor="a-pass">Пароль</label>
        <div className="pass">
          <input id="a-pass" type={show ? 'text' : 'password'} required minLength={register ? 6 : 1}
            autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} />
          <button type="button" className="pass-eye" aria-label={show ? 'Скрыть пароль' : 'Показать пароль'} aria-pressed={show} onClick={() => setShow(!show)}>
            {show ? 'Скрыть' : 'Показать'}
          </button>
        </div>
        {register && <>
          <label htmlFor="a-pass2">Повторите пароль</label>
          <input id="a-pass2" type={show ? 'text' : 'password'} required minLength={6} autoComplete="new-password" value={repeat} onChange={e => setRepeat(e.target.value)} />
          <p className="hint">Минимум 6 символов.</p>
        </>}
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{register ? 'Начать приключение' : 'Войти'}</button>
        {!register && <p className="hint center-text">Забыли пароль? Попросите администратора сбросить его.</p>}
        {open
          ? <button type="button" className="switch" onClick={() => switchTo(register ? 'login' : 'register')}>
            {register ? 'Уже есть герой? Войти' : 'Нет аккаунта? Создать героя'}
          </button>
          : <p className="hint center-text">Регистрация новых игроков сейчас закрыта.</p>}
      </form>
    </div>
  );
}
