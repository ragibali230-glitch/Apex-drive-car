/* Apex Drive Car — Compact Balanced AdManager (36px Banner + 5-Race Interstitial + Rewarded Ads) */
(function () {
  "use strict";

  const INTERSTITIAL_INTERVAL = 5;

  const AdManager = {
    bannerHeightPx: 36,
    _activeTimer: null,

    init() {
      const slot = document.getElementById("ad-banner-slot");
      if (slot) {
        slot.setAttribute("data-ad-status", "ready");
      }
      if (window.AndroidBridge && typeof window.AndroidBridge.onAdBannerReady === "function") {
        try {
          window.AndroidBridge.onAdBannerReady(this.bannerHeightPx);
        } catch (_e) {
          /* ignore */
        }
      }
    },

    shouldShowInterstitial(racesCompleted) {
      return racesCompleted > 0 && racesCompleted % INTERSTITIAL_INTERVAL === 0;
    },

    showInterstitial(onComplete) {
      this._openAdModal({
        title: "SPONSORED BREAK",
        subtitle: "Apex Drive Car milestone reached! Continuing shortly...",
        durationSec: 3,
        isRewarded: false,
        rewardLabel: "Continue",
        onComplete
      });
    },

    showRewarded(reason, onReward, onCancel) {
      const labels = {
        coins: "+200 COINS REWARD",
        spin: "FREE BONUS SPIN",
        revive: "REVIVE & KEEP RACING"
      };
      this._openAdModal({
        title: "REWARDED VIDEO AD",
        subtitle: labels[reason] || "Complete preview to claim your reward!",
        durationSec: 3,
        isRewarded: true,
        rewardLabel: "Claim Reward",
        onComplete: onReward,
        onCancel
      });
    },

    _openAdModal(opts) {
      const modal = document.getElementById("modal-ad-preview");
      const titleEl = document.getElementById("ad-modal-title");
      const subEl = document.getElementById("ad-modal-subtitle");
      const countEl = document.getElementById("ad-modal-countdown");
      const barEl = document.getElementById("ad-modal-progress");
      const claimBtn = document.getElementById("ad-modal-claim-btn");
      const cancelBtn = document.getElementById("ad-modal-cancel-btn");

      if (!modal || !titleEl || !subEl || !countEl || !barEl || !claimBtn || !cancelBtn) {
        if (opts.onComplete) opts.onComplete();
        return;
      }

      if (this._activeTimer) {
        clearInterval(this._activeTimer);
        this._activeTimer = null;
      }

      titleEl.textContent = opts.title;
      subEl.textContent = opts.subtitle;
      claimBtn.textContent = opts.rewardLabel;
      claimBtn.disabled = true;
      claimBtn.classList.add("is-waiting");
      cancelBtn.style.display = opts.isRewarded ? "inline-flex" : "none";

      let remaining = opts.durationSec;
      countEl.textContent = `${remaining}s`;
      barEl.style.width = "0%";
      modal.classList.remove("hidden");

      const startMs = Date.now();
      const totalMs = opts.durationSec * 1000;

      this._activeTimer = setInterval(() => {
        const elapsed = Date.now() - startMs;
        const pct = Math.min(100, (elapsed / totalMs) * 100);
        barEl.style.width = `${pct}%`;
        remaining = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
        countEl.textContent = remaining > 0 ? `${remaining}s` : "READY";

        if (elapsed >= totalMs) {
          clearInterval(this._activeTimer);
          this._activeTimer = null;
          claimBtn.disabled = false;
          claimBtn.classList.remove("is-waiting");
          if (!opts.isRewarded) {
            setTimeout(() => {
              if (!modal.classList.contains("hidden")) {
                cleanup();
                if (opts.onComplete) opts.onComplete();
              }
            }, 450);
          }
        }
      }, 60);

      const cleanup = () => {
        if (this._activeTimer) {
          clearInterval(this._activeTimer);
          this._activeTimer = null;
        }
        modal.classList.add("hidden");
        claimBtn.onclick = null;
        cancelBtn.onclick = null;
      };

      claimBtn.onclick = () => {
        if (claimBtn.disabled) return;
        if (window.SoundEngine) window.SoundEngine.playClick();
        cleanup();
        if (opts.onComplete) opts.onComplete();
      };

      cancelBtn.onclick = () => {
        if (window.SoundEngine) window.SoundEngine.playClick();
        cleanup();
        if (opts.onCancel) opts.onCancel();
      };
    }
  };

  window.AdManager = AdManager;
})();
