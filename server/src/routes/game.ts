import { Router } from 'express';
import type { DB } from '../db.js';
import { ctx, requireAuth } from '../auth.js';
import { idParam, questPatchSchema, questSchema, rewardPatchSchema, rewardSchema } from '../schemas.js';
import * as s from '../service.js';

export function gameRouter(db: DB) {
  const r = Router();
  r.use(requireAuth(db));

  // Всё состояние одним запросом — удобно для первого экрана.
  r.get('/state', (req, res) => {
    const c = ctx(req);
    res.json({ profile: s.profile(c), quests: s.listQuests(c), rewards: s.listRewards(c) });
  });

  r.get('/profile', (req, res) => { res.json(s.profile(ctx(req))); });

  r.get('/quests', (req, res) => { res.json(s.listQuests(ctx(req))); });
  r.post('/quests', (req, res) => { res.status(201).json(s.createQuest(ctx(req), questSchema.parse(req.body))); });
  r.patch('/quests/:id', (req, res) => { res.json(s.updateQuest(ctx(req), idParam.parse(req.params.id), questPatchSchema.parse(req.body))); });
  r.delete('/quests/:id', (req, res) => { s.deleteQuest(ctx(req), idParam.parse(req.params.id)); res.status(204).end(); });

  r.post('/quests/:id/complete', (req, res) => {
    const c = ctx(req);
    const result = s.completeQuest(c, idParam.parse(req.params.id));
    res.json({ ...result, profile: s.profile(c) });
  });
  r.delete('/quests/:id/complete', (req, res) => {
    const c = ctx(req);
    const quest = s.uncompleteQuest(c, idParam.parse(req.params.id));
    res.json({ quest, profile: s.profile(c) });
  });

  r.get('/rewards', (req, res) => { res.json(s.listRewards(ctx(req))); });
  r.post('/rewards', (req, res) => { res.status(201).json(s.createReward(ctx(req), rewardSchema.parse(req.body))); });
  r.patch('/rewards/:id', (req, res) => { res.json(s.updateReward(ctx(req), idParam.parse(req.params.id), rewardPatchSchema.parse(req.body))); });
  r.delete('/rewards/:id', (req, res) => { s.deleteReward(ctx(req), idParam.parse(req.params.id)); res.status(204).end(); });

  r.post('/rewards/:id/buy', (req, res) => {
    const c = ctx(req);
    const result = s.buyReward(c, idParam.parse(req.params.id));
    res.json({ ...result, profile: s.profile(c) });
  });
  r.delete('/purchases/:id', (req, res) => {
    const c = ctx(req);
    s.cancelPurchase(c, idParam.parse(req.params.id));
    res.json({ profile: s.profile(c) });
  });

  return r;
}
