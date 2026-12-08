export const GIFTS = [
  { id: 'hat', name: '圣诞帽', duration: 10000 },
  { id: 'snow', name: '满屏下雪', duration: 12500 },
  { id: 'sleigh', name: '圣诞老人和驯鹿', duration: 11000 },
  { id: 'tree', name: '金灯圣诞树', duration: 11000 },
  { id: 'beard', name: '圣诞老人胡子', duration: 10000 },
];

export const GIFT_PROGRESS_KEY = 'merry-unwrap.next-gift';

export class GiftRotation {
  constructor(storage) {
    this.storage = storage;
    this.next = 0;
  }

  readNext() {
    try {
      const saved = this.storage?.getItem(GIFT_PROGRESS_KEY);
      const index = saved == null || saved === '' ? NaN : Number(saved);
      if (Number.isInteger(index) && index >= 0 && index < GIFTS.length) this.next = index;
    } catch {
      // Some preview containers disallow storage. Keep the in-page sequence usable.
    }
    return this.next;
  }

  remember(index) {
    this.next = index;
    try { this.storage?.setItem(GIFT_PROGRESS_KEY,String(index)); } catch { this.storage = undefined; }
  }

  get nextRound() { return this.readNext() + 1; }

  take() {
    const round = this.readNext();
    this.remember((round + 1) % GIFTS.length);
    return { ...GIFTS[round], round: round + 1 };
  }
}
