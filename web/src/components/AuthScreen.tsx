import { useState, type FormEvent } from 'react';
import { api, token } from '../api';
import { Avatar } from './Avatar';

export function AuthScreen({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res = mode === 'register' ? await api.register(email, password, name) : await api.login(email, password);
      token.set(res.token);
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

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
        {mode === 'register' && <>
          <label htmlFor="a-name">Имя героя</label>
          <input id="a-name" type="text" required maxLength={40} autoComplete="nickname" value={name} onChange={e => setName(e.target.value)} />
        </>}
        <label htmlFor="a-email">Email</label>
        <input id="a-email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} />
        <label htmlFor="a-pass">Пароль</label>
        <input id="a-pass" type="password" required minLength={mode === 'register' ? 6 : 1}
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} />
        {error && <p className="err">{error}</p>}
        <button className="btn" disabled={busy}>{mode === 'register' ? 'Начать приключение' : 'Войти'}</button>
        <button type="button" className="switch" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'register' ? 'Уже есть герой? Войти' : 'Нет аккаунта? Создать героя'}
        </button>
      </form>
    </div>
  );
}
