import { z } from 'zod';
import { Router, type Request } from 'express';
import type { DB } from '../db.js';
import type { Game } from '../engine.js';
import { ctx, requireAuth } from '../auth.js';
import {
  equipSchema, goalSchema, idParam, keyParam, questPatchSchema, questSchema, reorderSchema,
  rewardPatchSchema, rewardSchema, stepSchema,
} from '../schemas.js';
import { play } from '../service.js';

/**
 * Все игровые действия. Каждое возвращает свой результат и поле `state` —
 * полное состояние игры после действия, чтобы клиенту не нужно было ничего пересчитывать.
 */
export function gameRouter(db: DB) {
  const r = Router();
  r.use(requireAuth(db));

  const act = <T extends object>(req: Request, fn: (g: Game) => T) => play(ctx(req), fn);
  const id = (req: Request) => idParam.parse(req.params.id);

  r.get('/state', (req, res) => { res.json(act(req, () => ({})).state); });

  // квесты
  r.post('/quests', (req, res) => { res.status(201).json(act(req, g => g.createQuest(questSchema.parse(req.body)))); });
  r.patch('/quests/:id', (req, res) => { res.json(act(req, g => g.updateQuest(id(req), questPatchSchema.parse(req.body)))); });
  r.delete('/quests/:id', (req, res) => { res.json(act(req, g => g.deleteQuest(id(req)))); });
  r.put('/quests/order', (req, res) => { res.json(act(req, g => g.reorder(reorderSchema.parse(req.body).ids))); });
  r.post('/quests/:id/complete', (req, res) => { res.json(act(req, g => g.complete(id(req)))); });
  r.delete('/quests/:id/complete', (req, res) => { res.json(act(req, g => g.uncomplete(id(req)))); });
  r.patch('/quests/:id/steps/:step', (req, res) => {
    const step = idParam.parse(req.params.step);
    res.json(act(req, g => g.toggleStep(id(req), step, stepSchema.parse(req.body).done)));
  });

  // большие цели
  r.post('/goals', (req, res) => { res.status(201).json(act(req, g => g.createGoal(goalSchema.parse(req.body).title))); });
  r.patch('/goals/:id', (req, res) => { res.json(act(req, g => g.updateGoal(id(req), goalSchema.parse(req.body).title))); });
  r.delete('/goals/:id', (req, res) => { res.json(act(req, g => g.deleteGoal(id(req)))); });

  // свои награды
  r.post('/rewards', (req, res) => { res.status(201).json(act(req, g => g.createReward(rewardSchema.parse(req.body)))); });
  r.patch('/rewards/:id', (req, res) => { res.json(act(req, g => g.updateReward(id(req), rewardPatchSchema.parse(req.body)))); });
  r.delete('/rewards/:id', (req, res) => { res.json(act(req, g => g.deleteReward(id(req)))); });
  r.post('/rewards/:id/buy', (req, res) => { res.json(act(req, g => g.buyReward(id(req)))); });

  // магазин снаряжения и заморозки
  r.post('/items/:key/buy', (req, res) => { res.json(act(req, g => g.buyItem(keyParam.parse(req.params.key)))); });
  r.put('/equipment', (req, res) => {
    const b = equipSchema.parse(req.body);
    res.json(act(req, g => g.equip(b.slot, b.item)));
  });
  r.post('/freezes/buy', (req, res) => { res.json(act(req, g => g.buyFreeze())); });
  r.delete('/purchases/:id', (req, res) => { res.json(act(req, g => g.cancelPurchase(id(req)))); });

  // навыки, испытания, босс
  r.post('/skills/:key', (req, res) => { res.json(act(req, g => g.learnSkill(keyParam.parse(req.params.key)))); });
  r.post('/challenges/:key/claim', (req, res) => { res.json(act(req, g => g.claimChallenge(keyParam.parse(req.params.key)))); });
  r.post('/boss/claim', (req, res) => { res.json(act(req, g => g.claimBoss())); });
  r.post('/focus/claim', (req, res) => {
    const b = z.object({ minutes: z.number().int(), startedAt: z.number() }).parse(req.body);
    res.json(act(req, g => g.claimFocus(b.minutes, b.startedAt)));
  });
  r.post('/story/:n/claim', (req, res) => { res.json(act(req, g => g.claimStory(idParam.parse(req.params.n)))); });

  return r;
}
