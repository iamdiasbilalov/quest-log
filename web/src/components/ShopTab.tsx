import { useState } from 'react';
import { api } from '../api';
import { fly, useGame } from '../game';
import { play } from '../sound';
import { SLOT_NAMES, type Slot } from '../types';
import { ItemIcon } from './Avatar';

export function ShopTab() {
  const { s, run, toast, openReward } = useGame();
  const [tab, setTab] = useState<'rewards' | 'gear'>('rewards');
  const gold = s.profile.gold;
  const fz = s.shop.freeze;
  const slots = Object.keys(SLOT_NAMES) as Slot[];

  const buy = async (cost: number, el: HTMLElement, p: () => Promise<any>, label: string) => {
    if (gold < cost) return toast(`Не хватает ${cost - gold} монет — выполни ещё квесты`);
    const r = await run(p());
    if (!r) return;
    play('coin');
    fly(el, `−${cost}`);
    toast(label, () => run(api.cancelPurchase(r.purchaseId)));
  };

  return (
    <section className="sec">
      <div className="shead">
        <h2>Магазин</h2>
        {tab === 'rewards' && <button className="btn" onClick={() => openReward()}>+ Награда</button>}
      </div>
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={tab === 'rewards'} className={tab === 'rewards' ? 'on' : ''} onClick={() => setTab('rewards')}>Мои награды</button>
        <button role="tab" aria-selected={tab === 'gear'} className={tab === 'gear' ? 'on' : ''} onClick={() => setTab('gear')}>Снаряжение</button>
      </div>

      {tab === 'rewards' ? <>
        <p className="note" style={{ marginTop: -4 }}>Придумай, чем себя порадовать, и покупай за монеты из квестов.</p>
        <div className="list">
          {s.rewards.length === 0 && <div className="empty">Добавь награду — например, «Поход в кино» за 150 монет.</div>}
          {s.rewards.map(r => (
            <div key={r.id} className="item">
              <div className="item-row">
                <div className="body static">
                  <div className="title">{r.title}</div>
                  <div className="meta"><span className="tag d3">{r.cost} монет</span></div>
                </div>
                <button className={`btn${gold < r.cost ? ' ghost' : ''}`} onClick={e => buy(r.cost, e.currentTarget, () => api.buyReward(r.id), `Награда получена: ${r.title}`)}>Купить</button>
                <button className="more" aria-label="Изменить" onClick={() => openReward(r)}>⋯</button>
              </div>
            </div>
          ))}
        </div>
      </> : <>
        <div className="freeze">
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3v34M5 11l30 18M35 11L5 29" stroke="#8fd3ff" strokeWidth="3.5" strokeLinecap="round" /><circle cx="20" cy="20" r="5" fill="#dff4ff" /></svg>
          <div>
            <b>Заморозка серии</b>
            <small>Спасает серию, если пропустишь день. У тебя: {fz.owned} из {fz.max}</small>
          </div>
          <button className={`btn${gold < fz.cost || fz.owned >= fz.max ? ' ghost' : ''}`} disabled={fz.owned >= fz.max}
            onClick={e => buy(fz.cost, e.currentTarget, () => api.buyFreeze(), 'Заморозка куплена')}>{fz.cost} мон.</button>
        </div>
        {slots.map(slot => (
          <div key={slot}>
            <h4 className="slot-h">{SLOT_NAMES[slot]}</h4>
            <div className="gear">
              {s.shop.items.filter(i => i.slot === slot).map(i => (
                <div key={i.id} className={`gear-item${i.equipped ? ' on' : ''}`}>
                  <ItemIcon id={i.id} />
                  <b>{i.title}</b>
                  {!i.owned && i.story
                    ? <small className="lock">Награда главы {i.story}</small>
                    : !i.owned
                    ? <button className={`btn${gold < i.cost ? ' ghost' : ''}`} onClick={e => buy(i.cost, e.currentTarget, () => api.buyItem(i.id), `Куплено и надето: ${i.title}`)}>{i.cost} мон.</button>
                    : <button className="btn ghost" onClick={() => run(api.equip(slot, i.equipped ? null : i.id))}>{i.equipped ? 'Снять' : 'Надеть'}</button>}
                </div>
              ))}
            </div>
          </div>
        ))}
        <p className="note">Питомец растёт вместе с серией: с 3 дней подрастает, с 7 — становится взрослым и сияет.</p>
      </>}
    </section>
  );
}
