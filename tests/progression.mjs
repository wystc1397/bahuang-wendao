import { createServer as createHttpServer } from 'node:http';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// Run against the actual TypeScript modules, without a browser or a listening socket.
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: { server: createHttpServer() }, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  Object.defineProperty(globalThis, 'localStorage', { value: { setItem() {} } });
  const state = await server.ssrLoadModule('/src/core/GameState.ts');
  const progress = await server.ssrLoadModule('/src/core/Progression.ts');
  const eq = await server.ssrLoadModule('/src/data/equipment.ts');
  const { SaveManager } = await server.ssrLoadModule('/src/core/SaveManager.ts');
  const { frontierBoss, FRONTIERS } = await server.ssrLoadModule('/src/data/frontier.ts');
  const { REALMS } = await server.ssrLoadModule('/src/data/realms.ts');
  const s = state.createNewSave(1, '测试道友', 'sword', []);
  delete s.seals;
  state.migrateSave(s);
  assert.equal(s.seals, 3);
  assert.equal(s.mapNodes.length, 84);
  assert.equal(eq.EQUIP_SLOTS.length, 12);
  assert.equal(eq.EQUIP_SET_IDS.length, 30);
  for (const setId of eq.EQUIP_SET_IDS) {
    for (const slot of eq.EQUIP_SLOTS) {
      assert.ok(eq.pieceName(setId, slot));
      assert.ok(Object.values(eq.gearBase(slot, 4, 'set')).some((n) => n > 0));
    }
  }
  for (const realm of REALMS) {
    for (const [i] of FRONTIERS.entries()) {
      const boss = frontierBoss(i, realm.index);
      assert.ok(boss.hp > 0 && boss.atk > 0);
      assert.equal(boss.realmLevel, realm.index);
    }
  }
  const starter = s.equippedGear.weapon;
  progress.saveBuild(s, 1);
  state.unequipGearSlot(s, 'weapon');
  assert.equal(state.salvageGearItem(s, starter.id), 0);
  assert.equal(state.salvageGearByQualities(s, ['blue']).count, 0);
  assert.ok(progress.restoreBuild(s, 1));
  assert.equal(s.equippedGear.weapon.id, starter.id);
  starter.fixed = [0];
  const fixed = starter.affixes[0];
  eq.rerollGearAffixes(starter);
  assert.deepEqual(starter.affixes[0], fixed);
  const white = eq.rollEquipmentDrop(0, 0, 'white');
  const locked = { ...white, id: 'protected', locked: true };
  const orange = eq.rollEquipmentDrop(0, 0, 'orange');
  s.filters = { white: 'salvage', orange: 'salvage' };
  const loot = progress.collectGear(s, [white, locked, orange]);
  assert.deepEqual(loot.kept, [locked, orange]);
  assert.equal(loot.iron, 4);
  const r = { floor: 5, theme: 0, event: 1, limit: 180, hidden: true };
  const drops = [];
  for (let i = 0; i < 9; i++) progress.rewardRift(s, r, drops);
  assert.equal(Object.keys(s.jewels).length, 8);
  assert.equal(s.fruitPoints, 1);
  assert.equal(s.riftFloor, 5);
  assert.ok(drops.every((g) => g.quality === 'chaos' && g.legendaryKey));
  s.realmIndex = REALMS.length - 1;
  s.subStage = 2;
  s.exp = state.getCurrentMaxExp(s);
  state.gainExp(s, s.exp);
  assert.ok(s.fruitPoints >= 2);
  s.seals = 0;
  const imported = SaveManager.importCode(SaveManager.exportCode(s), 2);
  assert.equal(imported.seals, 0);
  assert.ok(progress.restoreBuild(imported, 1));
  assert.equal(imported.equippedGear.weapon.id, starter.id);
  console.log('存档迁移、九洲、套装、预设保护、洗炼、掉落、幻境奖励和道果测试通过');
} finally {
  await server.close();
}
