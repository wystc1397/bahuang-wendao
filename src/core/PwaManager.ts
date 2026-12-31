import { showToast } from '../ui/Toast';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type PwaListener = () => void;

class PwaManagerImpl {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private registration: ServiceWorkerRegistration | null = null;
  private listeners = new Set<PwaListener>();
  private initialized = false;
  private reloading = false;

  public hasUpdate = false;
  public offlineReady = false;
  public isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  get isStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    const nav = navigator as Navigator & { standalone?: boolean };
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      nav.standalone === true
    );
  }

  get isIOS(): boolean {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  get canNativeInstall(): boolean {
    return this.deferredPrompt !== null;
  }

  subscribe(fn: PwaListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }

  init(artReady: Promise<void>): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.emit();
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      showToast('《八荒问道》已安装到桌面，随时可离线畅玩！', 3200);
      this.emit();
    });

    window.addEventListener('online', () => {
      this.isOnline = true;
      showToast('网络已恢复连接', 2000);
      this.emit();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      showToast('已进入离线模式，本地存档与单机玩法可正常继续', 2800);
      this.emit();
    });

    if ('serviceWorker' in navigator) {
      let controlled = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // First installation must not restart a game already opened by the player.
        if (!controlled) {
          controlled = true;
          this.offlineReady = true;
          this.emit();
          return;
        }
        if (this.reloading) return;
        this.reloading = true;
        window.location.reload();
      });

      window.addEventListener('load', async () => {
        // Avoid starting a second queue of downloads during the first visit.
        if (!navigator.serviceWorker.controller) await artReady;
        navigator.serviceWorker
          .register('./sw.js', { scope: './' })
          .then((reg) => {
            this.registration = reg;
            if (reg.active) {
              this.offlineReady = true;
            }
            if (reg.waiting && navigator.serviceWorker.controller) {
              this.hasUpdate = true;
              this.showUpdateBanner();
            }
            reg.addEventListener('updatefound', () => {
              const installing = reg.installing;
              if (!installing) return;
              installing.addEventListener('statechange', () => {
                if (installing.state === 'installed') {
                  if (navigator.serviceWorker.controller) {
                    this.hasUpdate = true;
                    this.showUpdateBanner();
                  } else {
                    this.offlineReady = true;
                  }
                  this.emit();
                }
              });
            });
            this.emit();
          })
          .catch(() => {});
      });

      // 切回前台时顺带检查一次新版本
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.registration && navigator.onLine) {
          this.registration.update().catch(() => {});
        }
      });
    }
  }

  async promptInstall(): Promise<void> {
    if (this.isStandalone) {
      showToast('当前已在独立桌面 App 模式下运行！');
      return;
    }
    if (this.deferredPrompt) {
      const promptEv = this.deferredPrompt;
      this.deferredPrompt = null;
      await promptEv.prompt();
      const choice = await promptEv.userChoice;
      if (choice.outcome === 'accepted') {
        showToast('正在安装到桌面…');
      }
      this.emit();
      return;
    }
    this.openInstallGuideModal();
  }

  applyUpdate(): void {
    const waiting = this.registration?.waiting;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }

  async checkForUpdate(): Promise<void> {
    if (!('serviceWorker' in navigator)) {
      showToast('当前浏览器不支持 Service Worker 离线更新');
      return;
    }
    if (!navigator.onLine) {
      showToast('当前处于离线状态，联网后可检查版本更新');
      return;
    }
    if (!this.registration) {
      showToast('离线引擎尚未初始化，请刷新后重试');
      return;
    }
    try {
      await this.registration.update();
      if (this.registration.waiting) {
        this.hasUpdate = true;
        this.showUpdateBanner();
        this.emit();
      } else {
        showToast('当前已是最新版本！');
      }
    } catch {
      showToast('检查更新失败，请稍后重试');
    }
  }

  showUpdateBanner(): void {
    if (document.getElementById('pwa-update-banner')) return;
    const bar = document.createElement('div');
    bar.id = 'pwa-update-banner';
    bar.className = 'pwa-update-banner';
    bar.innerHTML = `
      <span>✦ 发现《八荒问道》新版本</span>
      <button class="ink-btn primary" style="padding:4px 10px;font-size:12px;" data-pwa-reload>立即更新</button>
      <button class="ink-btn ghost" style="padding:4px 8px;font-size:11px;" data-pwa-dismiss>稍后</button>
    `;
    bar.querySelector('[data-pwa-reload]')?.addEventListener('click', () => {
      this.applyUpdate();
    });
    bar.querySelector('[data-pwa-dismiss]')?.addEventListener('click', () => {
      bar.remove();
    });
    document.body.appendChild(bar);
  }

  openInstallGuideModal(): void {
    const existing = document.getElementById('pwa-guide-backdrop');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'pwa-guide-backdrop';
    backdrop.className = 'modal-backdrop';
    const isIos = this.isIOS;

    backdrop.innerHTML = `
      <div class="modal-panel" style="max-width:460px;">
        <div class="modal-head">
          <h3>安装《八荒问道》到主屏幕</h3>
          <button class="ink-btn ghost" data-close>关闭</button>
        </div>
        <div class="modal-body" style="font-size:13px;line-height:1.7;">
          ${
            isIos
              ? `
            <p style="margin:0 0 10px;">在 iPhone / iPad Safari 中按以下 3 步操作，即可作为独立全屏 App 断网畅玩：</p>
            <div class="item-card" style="padding:10px 12px;margin-bottom:8px;">
              <div><strong>第 1 步：</strong>点击 Safari 底部（或顶部）的 <strong>分享按钮 ⎋</strong></div>
              <div><strong>第 2 步：</strong>向上滑动菜单，点击 <strong>「添加到主屏幕」</strong></div>
              <div><strong>第 3 步：</strong>点击右上角 <strong>「添加」</strong>，从桌面图标启动即享无地址栏全屏体验！</div>
            </div>
          `
              : `
            <p style="margin:0 0 10px;">将《八荒问道》安装为桌面/手机独立应用，享全屏无地址栏与离线秒开体验：</p>
            <div class="item-card" style="padding:10px 12px;margin-bottom:8px;">
              <div><strong>iPhone Safari：</strong>点击分享按钮 ⎋ → 选择「添加到主屏幕」</div>
              <div><strong>Android Chrome / Edge：</strong>点击右上角菜单 ⋮ → 选择「安装应用」或「添加到主屏幕」</div>
              <div><strong>电脑 Chrome / Edge：</strong>点击地址栏右侧安装图标 ⊕ 即可一键安装</div>
            </div>
          `
          }
          <div style="font-size:11px;color:var(--ink-soft);">
            提示：所有存档保存在本地浏览器，离线状态亦可正常修仙、打怪、抽卡与游玩小游戏。
          </div>
        </div>
      </div>
    `;
    const close = () => backdrop.remove();
    backdrop.querySelector('[data-close]')?.addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    document.body.appendChild(backdrop);
  }
}

export const PwaManager = new PwaManagerImpl();
