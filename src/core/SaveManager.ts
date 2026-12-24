import { SaveData } from '../types/game';
import { migrateSave } from './GameState';

const STORAGE_PREFIX = 'bahuang_wendao_slot_';
const MAX_SLOTS = 3;

export const SaveManager = {
  getMaxSlots(): number {
    return MAX_SLOTS;
  },

  save(data: SaveData): void {
    data.updatedAt = Date.now();
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${data.slotId}`, JSON.stringify(data));
    } catch {
      // 忽略隐私模式配额异常
    }
  },

  load(slotId: number): SaveData | null {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${slotId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      if (!parsed || typeof parsed.name !== 'string') return null;
      return migrateSave(parsed);
    } catch {
      return null;
    }
  },

  listSlots(): (SaveData | null)[] {
    const res: (SaveData | null)[] = [];
    for (let i = 1; i <= MAX_SLOTS; i++) {
      res.push(this.load(i));
    }
    return res;
  },

  deleteSlot(slotId: number): void {
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${slotId}`);
    } catch {
      // ignore
    }
  },

  exportCode(data: SaveData): string {
    const json = JSON.stringify(data);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary);
  },

  importCode(code: string, targetSlotId: number): SaveData | null {
    try {
      const binary = atob(code.trim());
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json) as SaveData;
      if (!parsed || !parsed.name || typeof parsed.realmIndex !== 'number') return null;
      parsed.slotId = targetSlotId;
      const migrated = migrateSave(parsed);
      this.save(migrated);
      return migrated;
    } catch {
      return null;
    }
  },
};
