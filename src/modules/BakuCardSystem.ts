import * as THREE from 'three';
import type { BakuCard, BakuCardTransaction, ValidatorVisualState } from '../types/simulator';

export interface BakuCardCallbacks {
  onBeep?: (accepted: boolean) => void;
  onFareCollected?: (amountAzn: number) => void;
}

export class BakuCardSystem {
  private cards: BakuCard[] = [];
  private activeCardId: string;
  private transactions: BakuCardTransaction[] = [];
  private validatorState: ValidatorVisualState = {
    status: 'ready',
    message: 'KARTI YAXINLAŞDIRIN',
    subMessage: 'TAP BAKIKART • 0.60 ₼',
    timer: 0,
  };
  private currentFareAzn = 0.6;
  private totalBoardedPaid = 0;
  private totalDeclined = 0;
  private totalRevenueAzn = 0;
  private callbacks: BakuCardCallbacks;

  private canvas: HTMLCanvasElement;
  public readonly validatorTexture: THREE.CanvasTexture;

  constructor(callbacks: BakuCardCallbacks = {}) {
    this.callbacks = callbacks;

    // Seed initial realistic virtual BakıKart cards
    this.cards = [
      {
        id: 'card_main',
        cardNumber: '0124 8890 4412',
        holderName: 'Sürücü / Şəxsi Kart',
        type: 'standard',
        balanceAzn: 15.0,
        active: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'card_student',
        cardNumber: '0124 5510 2208',
        holderName: 'Tələbə Kartı (50%)',
        type: 'student',
        balanceAzn: 6.5,
        active: true,
        createdAt: new Date().toISOString(),
      },
    ];
    this.activeCardId = this.cards[0].id;

    this.canvas = document.createElement('canvas');
    this.canvas.width = 256;
    this.canvas.height = 384;
    this.validatorTexture = new THREE.CanvasTexture(this.canvas);
    this.validatorTexture.colorSpace = THREE.SRGBColorSpace;
    this.renderValidatorScreen();
  }

  setCurrentFare(fareAzn: number): void {
    this.currentFareAzn = Math.max(0.3, fareAzn);
    if (this.validatorState.status === 'ready') {
      this.validatorState.subMessage = `TAP BAKIKART • ${this.currentFareAzn.toFixed(2)} ₼`;
      this.renderValidatorScreen();
    }
  }

  getCurrentFare(): number {
    return this.currentFareAzn;
  }

  getCards(): BakuCard[] {
    return this.cards.map((c) => ({ ...c }));
  }

  getActiveCard(): BakuCard {
    return this.cards.find((c) => c.id === this.activeCardId) ?? this.cards[0];
  }

  setActiveCard(cardId: string): void {
    if (this.cards.some((c) => c.id === cardId)) {
      this.activeCardId = cardId;
    }
  }

  getTransactions(): BakuCardTransaction[] {
    return this.transactions.slice(0, 60);
  }

  getStats(): { paid: number; declined: number; revenueAzn: number } {
    return {
      paid: this.totalBoardedPaid,
      declined: this.totalDeclined,
      revenueAzn: Number(this.totalRevenueAzn.toFixed(2)),
    };
  }

  createVirtualCard(
    holderName: string,
    type: BakuCard['type'] = 'standard',
    initialBalanceAzn = 5.0
  ): BakuCard {
    const rand4 = () => String(Math.floor(1000 + Math.random() * 9000));
    const card: BakuCard = {
      id: `card_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      cardNumber: `0124 ${rand4()} ${rand4()}`,
      holderName: holderName.trim() || 'Yeni BakıKart',
      type,
      balanceAzn: Number(Math.max(0, initialBalanceAzn).toFixed(2)),
      active: true,
      createdAt: new Date().toISOString(),
    };
    this.cards.push(card);
    this.activeCardId = card.id;
    this.logTransaction({
      cardNumber: card.cardNumber,
      routeNumber: '-',
      stopName: 'BakıKart Terminal',
      amountAzn: initialBalanceAzn,
      status: 'card_issued',
      balanceAfterAzn: card.balanceAzn,
      passengerName: card.holderName,
    });
    return { ...card };
  }

  topUpCard(cardId: string, amountAzn: number): BakuCard | null {
    const card = this.cards.find((c) => c.id === cardId);
    if (!card || amountAzn <= 0) return null;
    card.balanceAzn = Number((card.balanceAzn + amountAzn).toFixed(2));
    this.logTransaction({
      cardNumber: card.cardNumber,
      routeNumber: '-',
      stopName: 'MilliÖn / BakıKart App',
      amountAzn,
      status: 'topup',
      balanceAfterAzn: card.balanceAzn,
      passengerName: card.holderName,
    });
    return { ...card };
  }

  toggleCardActive(cardId: string): boolean {
    const card = this.cards.find((c) => c.id === cardId);
    if (!card) return false;
    card.active = !card.active;
    return card.active;
  }

  /**
   * Validates a tap of the player's chosen virtual BakıKart on the 3D validator
   */
  validateCardTap(
    cardId: string,
    routeNumber: string,
    stopName: string,
    passengerName?: string
  ): { accepted: boolean; reason: string; chargedAzn: number; remainingAzn: number } {
    const card = this.cards.find((c) => c.id === cardId) ?? this.getActiveCard();
    if (!card.active) {
      this.totalDeclined++;
      this.setValidatorFeedback('declined', 'KART BLOKLANIB', 'CARD BLOCKED');
      this.logTransaction({
        cardNumber: card.cardNumber,
        routeNumber,
        stopName,
        amountAzn: 0,
        status: 'declined_blocked',
        balanceAfterAzn: card.balanceAzn,
        passengerName: passengerName ?? card.holderName,
      });
      this.callbacks.onBeep?.(false);
      return { accepted: false, reason: 'Карта заблокирована', chargedAzn: 0, remainingAzn: card.balanceAzn };
    }

    const fare =
      card.type === 'unlimited_monthly'
        ? 0
        : card.type === 'student'
          ? Number((this.currentFareAzn * 0.5).toFixed(2))
          : this.currentFareAzn;

    if (card.balanceAzn + 0.0001 < fare) {
      this.totalDeclined++;
      this.setValidatorFeedback('declined', 'BALANS KİFAYƏT DEYİL', `BALANCE: ${card.balanceAzn.toFixed(2)} ₼`);
      this.logTransaction({
        cardNumber: card.cardNumber,
        routeNumber,
        stopName,
        amountAzn: 0,
        status: 'declined_funds',
        balanceAfterAzn: card.balanceAzn,
        passengerName: passengerName ?? card.holderName,
      });
      this.callbacks.onBeep?.(false);
      return { accepted: false, reason: 'Недостаточно средств на BakıKart', chargedAzn: 0, remainingAzn: card.balanceAzn };
    }

    card.balanceAzn = Number((card.balanceAzn - fare).toFixed(2));
    this.totalBoardedPaid++;
    this.totalRevenueAzn = Number((this.totalRevenueAzn + fare).toFixed(2));
    this.setValidatorFeedback(
      'accepted',
      'ÖDƏNİŞ QƏBUL EDİLDİ',
      `-${fare.toFixed(2)} ₼ • BAL: ${card.balanceAzn.toFixed(2)} ₼`
    );
    this.logTransaction({
      cardNumber: card.cardNumber,
      routeNumber,
      stopName,
      amountAzn: fare,
      status: 'accepted',
      balanceAfterAzn: card.balanceAzn,
      passengerName: passengerName ?? card.holderName,
    });
    this.callbacks.onBeep?.(true);
    this.callbacks.onFareCollected?.(fare);
    return { accepted: true, reason: 'Оплата принята', chargedAzn: fare, remainingAzn: card.balanceAzn };
  }

  /**
   * Simulates an AI boarding passenger tapping their own BakıKart at the 3D validator
   */
  processAIPassengerTap(
    passengerName: string,
    routeNumber: string,
    stopName: string,
    hasEnoughFunds = true
  ): boolean {
    const fakeCardNum = `0124 ${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(1000 + Math.random() * 8999)}`;
    if (!hasEnoughFunds) {
      this.totalDeclined++;
      this.setValidatorFeedback('declined', 'BALANS KİFAYƏT DEYİL', passengerName);
      this.logTransaction({
        cardNumber: fakeCardNum,
        routeNumber,
        stopName,
        amountAzn: 0,
        status: 'declined_funds',
        balanceAfterAzn: 0.15,
        passengerName,
      });
      this.callbacks.onBeep?.(false);
      return false;
    }

    const fare = this.currentFareAzn;
    const rem = Number((1.2 + Math.random() * 18).toFixed(2));
    this.totalBoardedPaid++;
    this.totalRevenueAzn = Number((this.totalRevenueAzn + fare).toFixed(2));
    this.setValidatorFeedback('accepted', 'UĞURLU ÖDƏNİŞ ✓', `-${fare.toFixed(2)} ₼ • ${passengerName}`);
    this.logTransaction({
      cardNumber: fakeCardNum,
      routeNumber,
      stopName,
      amountAzn: fare,
      status: 'accepted',
      balanceAfterAzn: rem,
      passengerName,
    });
    this.callbacks.onBeep?.(true);
    this.callbacks.onFareCollected?.(fare);
    return true;
  }

  private setValidatorFeedback(status: ValidatorVisualState['status'], message: string, subMessage: string): void {
    this.validatorState = { status, message, subMessage, timer: 2.2 };
    this.renderValidatorScreen();
  }

  private logTransaction(entry: Omit<BakuCardTransaction, 'id' | 'timestamp'>): void {
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    this.transactions.unshift({
      id: `tx_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      timestamp: ts,
      ...entry,
    });
    if (this.transactions.length > 100) {
      this.transactions.length = 100;
    }
  }

  update(dt: number): void {
    if (this.validatorState.timer > 0) {
      this.validatorState.timer -= dt;
      if (this.validatorState.timer <= 0) {
        this.validatorState = {
          status: 'ready',
          message: 'KARTI YAXINLAŞDIRIN',
          subMessage: `TAP BAKIKART • ${this.currentFareAzn.toFixed(2)} ₼`,
          timer: 0,
        };
        this.renderValidatorScreen();
      }
    }
  }

  getValidatorState(): ValidatorVisualState {
    return { ...this.validatorState };
  }

  private renderValidatorScreen(): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;

    const bg =
      this.validatorState.status === 'accepted'
        ? '#065f46'
        : this.validatorState.status === 'declined'
          ? '#991b1b'
          : '#0c2340';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Top BakıKart brand stripe
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 0, w, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BakıKART', w / 2, 40);

    // Status icon circle
    const iconColor =
      this.validatorState.status === 'accepted'
        ? '#34d399'
        : this.validatorState.status === 'declined'
          ? '#f87171'
          : '#38bdf8';
    ctx.strokeStyle = iconColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, 165, 58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px system-ui, sans-serif';
    const icon =
      this.validatorState.status === 'accepted'
        ? '✓'
        : this.validatorState.status === 'declined'
          ? '✕'
          : ')))';
    ctx.fillText(icon, w / 2, 184);

    // Primary text
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(this.validatorState.message.slice(0, 22), w / 2, 268);

    // Sub text
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 17px monospace';
    ctx.fillText(this.validatorState.subMessage.slice(0, 26), w / 2, 304);

    // Bottom NFC footer
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 336, w, 48);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`GEDİŞ HAQQI: ${this.currentFareAzn.toFixed(2)} AZN`, w / 2, 366);

    this.validatorTexture.needsUpdate = true;
  }

  exportState(): { cards: BakuCard[]; activeCardId: string; transactions: BakuCardTransaction[]; totalRevenueAzn: number } {
    return {
      cards: this.getCards(),
      activeCardId: this.activeCardId,
      transactions: this.getTransactions(),
      totalRevenueAzn: this.totalRevenueAzn,
    };
  }

  importState(data: { cards?: BakuCard[]; activeCardId?: string; transactions?: BakuCardTransaction[]; totalRevenueAzn?: number }): void {
    if (Array.isArray(data.cards) && data.cards.length > 0) {
      this.cards = data.cards;
    }
    if (data.activeCardId) this.activeCardId = data.activeCardId;
    if (Array.isArray(data.transactions)) this.transactions = data.transactions;
    if (typeof data.totalRevenueAzn === 'number') this.totalRevenueAzn = data.totalRevenueAzn;
  }

  dispose(): void {
    this.validatorTexture.dispose();
  }
}
