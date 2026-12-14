import { useState } from 'react';
import { friends as api, type Friend, type FriendsState } from '../api';
import type { Profile } from '../types';
import { play } from '../sound';
import { Avatar } from './Avatar';
import { Sheet } from './Sheet';

const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 10, b = n % 100;
  return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many}`;
};
const quests = (n: number) => plural(n, 'квест', 'квеста', 'квестов');

function ago(ts: number | null) {
  if (!ts) return 'давно';
  const m = Math.round((Date.now() - ts) / 60_000);
  if (m < 10) return 'сейчас в игре';
  if (m < 60) return `был ${m} мин назад`;
  const h = Math.round(m / 60);
  if (h < 24) return `был ${h} ч назад`;
  const d = Math.round(h / 24);
  return d === 1 ? 'был вчера' : `был ${plural(d, 'день', 'дня', 'дней')} назад`;
}

/** Мои квесты за последние 7 дней — так же, как считаются у друзей. */
export const myWeek = (p: Profile) => p.activity.slice(-7).reduce((a, d) => a + d.count, 0);

function Ava({ f }: { f: Pick<Friend, 'hero' | 'level' | 'equipped' | 'petStage'> }) {
  return <span className="ul-ava"><Avatar hero={f.hero} level={f.level} progress={0} ring={false} equipped={f.equipped} petStage={f.petStage as 0 | 1 | 2} /></span>;
}

interface Props {
  p: Profile;
  state: FriendsState | null;
  error: string;
  off: boolean;
  onReload: () => Promise<void>;
  toast: (t: string) => void;
}

/** Блок на вкладке «Герой»: рейтинг недели среди друзей. */
export function FriendsBlock(props: Props) {
  const { p, state, error, off } = props;
  const [open, setOpen] = useState(false);
  const board = state ? [...state.friends.map(f => ({ ...f, me: false })), {
    id: 'me', name: 'Вы', hero: p.user.hero ?? 'knight', equipped: p.user.equipped as Record<string, string>, petStage: p.petStage,
    level: p.level, xp: p.xp, week: myWeek(p), me: true,
  }].sort((a, b) => b.week - a.week || b.xp - a.xp) : [];
  const requests = state?.incoming.length ?? 0;

  return (
    <div className="friends-block">
      <div className="shead">
        <h2>Друзья</h2>
        {!off && <button className="btn ghost" onClick={() => setOpen(true)}>
          {state?.friends.length ? 'Все друзья' : 'Добавить'}{requests > 0 && <i className="count">{requests}</i>}
        </button>}
      </div>
      {off ? <p className="note">Друзья появятся, когда игра открыта в Claude и вы вошли в свой аккаунт.</p>
        : error && !state ? <p className="note">{error} <button className="link" onClick={props.onReload}>Повторить</button></p>
          : !state ? <p className="note">Загрузка…</p>
            : state.friends.length === 0 ? (
              <button type="button" className="friends-empty" onClick={() => setOpen(true)}>
                <b>Вместе веселее</b>
                <span>Добавь друзей по коду, соревнуйтесь в рейтинге недели и подбадривайте друг друга.{requests > 0 && ` Заявок: ${requests}.`}</span>
              </button>
            ) : (
              <>
                <p className="note">Рейтинг недели — квесты за последние 7 дней</p>
                <ol className="board">
                  {board.map((f, i) => (
                    <li key={f.id} className={f.me ? 'me' : ''}>
                      <span className={`place p${i + 1}`}>{i + 1}</span>
                      <Ava f={f} />
                      <span className="ul-main"><b>{f.name}</b><small>Ур. {f.level}</small></span>
                      <span className="score">{f.week}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
      {open && state && <FriendsSheet {...props} state={state} onClose={() => setOpen(false)} />}
    </div>
  );
}

function FriendsSheet({ state, onReload, toast, onClose }: Props & { state: FriendsState; onClose: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<Friend | null>(null);

  const act = async (key: string, fn: () => Promise<unknown>, done?: string) => {
    setBusy(key); setErr('');
    try { await fn(); await onReload(); if (done) toast(done); return true; }
    catch (e) { setErr((e as Error).message); return false; }
    finally { setBusy(null); }
  };

  const copy = async () => {
    const text = `Добавь меня в друзья в «Квест-листе»: мой код ${state.code}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(state.code); toast('Код скопирован'); }
    } catch { /* отменили */ }
  };

  if (open) {
    const f = [...state.friends].find(x => x.id === open.id) ?? open;
    return (
      <Sheet onClose={onClose}>
        <button type="button" className="back" onClick={() => setOpen(null)}>‹ Друзья</button>
        <div className="friend-head">
          <div className="picked-ava"><Avatar hero={f.hero} level={f.level} progress={0} ring={false} equipped={f.equipped} petStage={f.petStage as 0 | 1 | 2} /></div>
          <div><h3>{f.name}</h3><p className="note">{f.rank ? `${f.rank} · ` : ''}{ago(f.lastSeen)}</p></div>
        </div>
        <div className="grid2">
          <div className="st"><small>Уровень</small><b>{f.level}</b></div>
          <div className="st"><small>За неделю</small><b>{f.week}</b></div>
          <div className="st"><small>Серия</small><b>{f.streak} дн.</b></div>
          <div className="st"><small>Всего квестов</small><b>{f.quests}</b></div>
        </div>
        {f.cheeredMe && <p className="cheered-me">{f.name} подбадривает вас сегодня</p>}
        {err && <p className="err">{err}</p>}
        <button className="btn wide" disabled={f.cheered || !!busy} onClick={() => act('cheer', () => api.cheer(f.id), `Вы подбодрили: ${f.name}`).then(ok => ok && play('complete'))}>
          {f.cheered ? 'Уже подбодрили сегодня' : 'Подбодрить'}
        </button>
        <button className="btn ghost wide" disabled={!!busy} onClick={async () => {
          if (!confirm(`Убрать ${f.name} из друзей?`)) return;
          if (await act('remove', () => api.remove(f.id), 'Друг удалён')) setOpen(null);
        }}>Убрать из друзей</button>
      </Sheet>
    );
  }

  return (
    <Sheet onClose={onClose}>
      <h3>Друзья</h3>
      <div className="mycode">
        <div><small>Ваш код друга</small><b>{state.code}</b></div>
        <button type="button" className="btn ghost" onClick={copy}>{typeof navigator.share === 'function' ? 'Поделиться' : 'Скопировать'}</button>
      </div>
      <form className="addfriend" onSubmit={async e => {
        e.preventDefault();
        setBusy('add'); setErr('');
        try {
          const r = await api.add(code);
          setCode('');
          await onReload();
          toast(r.mutual ? `Теперь вы друзья: ${r.name}` : `Заявка отправлена: ${r.name}`);
        } catch (e2) { setErr((e2 as Error).message); }
        finally { setBusy(null); }
      }}>
        <input type="text" value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="Код друга" aria-label="Код друга"
          maxLength={12} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
        <button className="btn" disabled={!code.trim() || !!busy}>Добавить</button>
      </form>
      {err && <p className="err">{err}</p>}

      {state.incoming.length > 0 && <>
        <h4 className="fsub">Заявки в друзья</h4>
        <ul className="flist">
          {state.incoming.map(f => (
            <li key={f.id}>
              <Ava f={f} />
              <span className="ul-main"><b>{f.name}</b><small>Ур. {f.level} · хочет дружить</small></span>
              <span className="fact">
                <button className="btn" disabled={!!busy} onClick={() => act(`a${f.id}`, () => api.accept(f.id), `Теперь вы друзья: ${f.name}`)}>Принять</button>
                <button className="btn ghost x" aria-label={`Отклонить заявку ${f.name}`} disabled={!!busy} onClick={() => act(`r${f.id}`, () => api.remove(f.id))}>×</button>
              </span>
            </li>
          ))}
        </ul>
      </>}

      <h4 className="fsub">Мои друзья{state.friends.length > 0 && ` · ${state.friends.length}`}</h4>
      {state.friends.length === 0 ? <p className="note">Пока никого. Отправьте свой код другу или введите его код.</p> : (
        <ul className="flist">
          {state.friends.map(f => (
            <li key={f.id}>
              <button type="button" className="fmain" onClick={() => { setErr(''); setOpen(f); }}>
                <Ava f={f} />
                <span className="ul-main">
                  <b>{f.name}{f.cheeredMe && <em className="tag gold">подбадривает вас</em>}</b>
                  <small>Ур. {f.level} · {quests(f.week)} за неделю{f.streak > 1 ? ` · серия ${f.streak}` : ''}</small>
                  <small>{ago(f.lastSeen)}</small>
                </span>
              </button>
              <span className="fact">
                <button className={`btn${f.cheered ? ' ghost' : ''} cheer`} disabled={f.cheered || !!busy} aria-label={`Подбодрить ${f.name}`}
                  onClick={() => act(`c${f.id}`, () => api.cheer(f.id), `Вы подбодрили: ${f.name}`).then(ok => ok && play('complete'))}>
                  {f.cheered ? '✓' : '🔥'}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {state.outgoing.length > 0 && <>
        <h4 className="fsub">Ждут ответа</h4>
        <ul className="flist">
          {state.outgoing.map(f => (
            <li key={f.id}>
              <Ava f={f} />
              <span className="ul-main"><b>{f.name}</b><small>Заявка отправлена</small></span>
              <span className="fact"><button className="btn ghost" disabled={!!busy} onClick={() => act(`o${f.id}`, () => api.remove(f.id))}>Отменить</button></span>
            </li>
          ))}
        </ul>
      </>}

      {state.suggestions.length > 0 && <>
        <h4 className="fsub">Тоже играют</h4>
        <ul className="flist">
          {state.suggestions.map(f => (
            <li key={f.id}>
              <Ava f={f} />
              <span className="ul-main"><b>{f.name}</b><small>Ур. {f.level} · {ago(f.lastSeen)}</small></span>
              <span className="fact"><button className="btn ghost" disabled={!!busy} onClick={() => act(`s${f.id}`, () => api.addById(f.id), `Заявка отправлена: ${f.name}`)}>Добавить</button></span>
            </li>
          ))}
        </ul>
      </>}
    </Sheet>
  );
}
