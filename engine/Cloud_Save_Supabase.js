/* ============================================================================
 * Pokémon Gen 1 Mundo 2.5D — Cloud Save & Auth (Supabase: Email + Google)
 * Compatible con GitHub Pages (https://char1lesgit.github.io/work-gamePK/) e iPad
 * ============================================================================ */
(function (global) {
  "use strict";

  const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
  const SAVE_KEYS = [
    "pokemon_gen1_parts_v7",
    "pg1_map_editor_v1",
    "pg1_poke_editor_v1"
  ];

  const PG1CloudSave = {
    client: null,
    user: null,
    trainerName: "",
    _config: {
      url: (global.__PG1_CLOUD_CONFIG__ && global.__PG1_CLOUD_CONFIG__.url) || "[SUPABASE_URL]",
      anonKey: (global.__PG1_CLOUD_CONFIG__ && global.__PG1_CLOUD_CONFIG__.anonKey) || "[SUPABASE_ANON_KEY]"
    },
    _syncTimer: null,
    _saving: false,
    _modalEl: null,

    async init(config) {
      if (config && config.url) this._config.url = config.url;
      if (config && config.anonKey) this._config.anonKey = config.anonKey;

      this._ensureButton();
      this._bindLifecycleSave();

      if (
        !this._config.url ||
        this._config.url.includes("[SUPABASE_URL]") ||
        this._config.url.includes("google.com/search") ||
        !this._config.anonKey ||
        this._config.anonKey.includes("[SUPABASE_ANON_KEY]") ||
        this._config.anonKey.includes("PEGA_AQUI_")
      ) {
        this._updateStatusBadge("Nube: sin configurar");
        return false;
      }

      await this._ensureSupabaseLib();
      if (!global.supabase || typeof global.supabase.createClient !== "function") {
        this._updateStatusBadge("Nube: error SDK");
        return false;
      }

      this.client = global.supabase.createClient(this._config.url, this._config.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });

      const { data } = await this.client.auth.getSession();
      this.user = data && data.session ? data.session.user : null;

      this.client.auth.onAuthStateChange(async (_event, session) => {
        this.user = session && session.user ? session.user : null;
        if (this.user) {
          await this.loadFromCloud({ silent: true });
        } else {
          this._updateStatusBadge("Cuenta");
        }
        this._refreshModalState();
      });

      if (this.user) {
        await this.loadFromCloud({ silent: true });
      } else {
        this._updateStatusBadge("Cuenta");
      }
      return true;
    },

    _ensureSupabaseLib() {
      if (global.supabase && typeof global.supabase.createClient === "function") {
        return Promise.resolve();
      }
      return new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = SUPABASE_CDN;
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error("No se pudo cargar @supabase/supabase-js"));
        document.head.appendChild(s);
      }).catch(() => {});
    },

    collectLocalSave() {
      const storage = {};
      if (typeof localStorage !== "undefined") {
        for (let i = 0; i < SAVE_KEYS.length; i++) {
          const k = SAVE_KEYS[i];
          const raw = localStorage.getItem(k);
          if (raw !== null) {
            try {
              storage[k] = JSON.parse(raw);
            } catch (_) {
              storage[k] = raw;
            }
          }
        }
      }
      const main = storage["pokemon_gen1_parts_v7"] || {};
      const trainer = this.trainerName || main.trainerName || "Entrenador";
      return {
        version: 1,
        savedAt: new Date().toISOString(),
        trainerName: trainer,
        storage
      };
    },

    applyCloudSave(saveData) {
      if (!saveData || typeof saveData !== "object" || !saveData.storage) return false;
      if (typeof localStorage !== "undefined") {
        const keys = Object.keys(saveData.storage);
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          const val = saveData.storage[k];
          localStorage.setItem(k, typeof val === "string" ? val : JSON.stringify(val));
        }
      }
      if (saveData.trainerName) {
        this.trainerName = saveData.trainerName;
        const badge = document.getElementById("hdrTrainerBadge");
        if (badge) badge.textContent = `Entrenador: ${saveData.trainerName}`;
      }
      return true;
    },

    async signInWithGoogle() {
      if (!this.client) return { error: "Configura URL y Anon Key de Supabase primero." };
      const redirectTo = global.location.origin + global.location.pathname;
      const { error } = await this.client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo }
      });
      return { error: error ? error.message : null };
    },

    async signUpWithEmail(email, password, trainerName) {
      if (!this.client) return { error: "Configura URL y Anon Key de Supabase primero." };
      const cleanName = String(trainerName || "").trim() || "Entrenador";
      const { data, error } = await this.client.auth.signUp({
        email: String(email || "").trim(),
        password: String(password || ""),
        options: { data: { trainer_name: cleanName } }
      });
      if (!error && data && data.user) {
        this.user = data.user;
        this.trainerName = cleanName;
        await this.saveToCloud({ force: true });
      }
      return { data, error: error ? error.message : null };
    },

    async signInWithEmail(email, password) {
      if (!this.client) return { error: "Configura URL y Anon Key de Supabase primero." };
      const { data, error } = await this.client.auth.signInWithPassword({
        email: String(email || "").trim(),
        password: String(password || "")
      });
      if (!error && data && data.user) {
        this.user = data.user;
        await this.loadFromCloud({ silent: false });
      }
      return { data, error: error ? error.message : null };
    },

    async signOut() {
      if (!this.client) return;
      await this.client.auth.signOut();
      this.user = null;
      this.trainerName = "";
      this._updateStatusBadge("Cuenta");
      this._refreshModalState();
    },

    lastError: "",

    async saveToCloud(opts = {}) {
      if (!this.client || !this.user || this._saving) return false;
      this._saving = true;
      this.lastError = "";
      try {
        const { data: sData } = await this.client.auth.getSession();
        if (!sData || !sData.session) {
          throw new Error("Sin sesión activa (cierra sesión y vuelve a entrar)");
        }
        const payload = this.collectLocalSave();
        const nameToSave =
          String(opts.trainerName || this.trainerName || payload.trainerName || "Entrenador").trim();
        payload.trainerName = nameToSave;

        const { error } = await this.client.from("player_saves").upsert(
          {
            user_id: this.user.id,
            trainer_name: nameToSave,
            save_data: payload,
            updated_at: new Date().toISOString()
          },
          { onConflict: "user_id" }
        );
        if (error) throw error;
        this.trainerName = nameToSave;
        this._updateStatusBadge(`☁ ${nameToSave}`);
        return true;
      } catch (err) {
        this.lastError = (err && (err.message || err.details || err.hint || err.code)) || "Error desconocido";
        this._updateStatusBadge("☁ Error al guardar");
        return false;
      } finally {
        this._saving = false;
      }
    },

    async loadFromCloud(opts = {}) {
      if (!this.client || !this.user) return null;
      try {
        const { data, error } = await this.client
          .from("player_saves")
          .select("trainer_name, save_data, updated_at")
          .eq("user_id", this.user.id)
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          const metaName =
            (this.user.user_metadata && (this.user.user_metadata.trainer_name || this.user.user_metadata.full_name)) ||
            (this.user.email ? this.user.email.split("@")[0] : "Entrenador");
          this.trainerName = metaName;
          await this.saveToCloud({ trainerName: metaName });
          return null;
        }

        const localRaw = typeof localStorage !== "undefined" ? localStorage.getItem("pokemon_gen1_parts_v7") : null;
        let localSavedAt = 0;
        try {
          const parsed = localRaw ? JSON.parse(localRaw) : null;
          if (parsed && parsed.savedAt) localSavedAt = Date.parse(parsed.savedAt) || 0;
        } catch (_) {}

        const cloudUpdatedAt = data.updated_at ? Date.parse(data.updated_at) || 0 : 0;
        if (opts.force || cloudUpdatedAt >= localSavedAt) {
          this.applyCloudSave(data.save_data);
        }
        this.trainerName = data.trainer_name || this.trainerName;
        this._updateStatusBadge(`☁ ${this.trainerName || "Conectado"}`);
        return data;
      } catch (err) {
        this.lastError = (err && (err.message || err.details || err.code)) || "Sin conexión";
        this._updateStatusBadge("☁ Sin conexión");
        return null;
      }
    },

    scheduleAutoSave() {
      if (!this.client || !this.user) return;
      clearTimeout(this._syncTimer);
      this._syncTimer = setTimeout(() => {
        this.saveToCloud();
      }, 2500);
    },

    _bindLifecycleSave() {
      if (typeof document === "undefined" || this._lifecycleBound) return;
      this._lifecycleBound = true;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden" && this.user) {
          this.saveToCloud();
        }
      });
      global.addEventListener("pagehide", () => {
        if (this.user) this.saveToCloud();
      });
    },

    _ensureButton() {
      if (typeof document === "undefined" || document.getElementById("pg1CloudBtn")) return;
      const btn = document.createElement("button");
      btn.id = "pg1CloudBtn";
      btn.type = "button";
      btn.textContent = "☁️ Cuenta en Nube";
      btn.onclick = () => this.openModal();
      const slot = document.getElementById("pg1CloudBtnSlot");
      if (slot) {
        btn.className = "w-full min-h-[44px] px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/45 text-xs font-bold cursor-pointer";
        slot.appendChild(btn);
      } else {
        btn.style.cssText =
          "position:fixed;top:96px;left:14px;z-index:25;padding:7px 12px;border-radius:999px;" +
          "border:1px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.90);color:#e0f2fe;" +
          "font:600 11px/1.2 system-ui,sans-serif;cursor:pointer;";
        document.body.appendChild(btn);
      }
    },

    _updateStatusBadge(text) {
      const btn = typeof document !== "undefined" ? document.getElementById("pg1CloudBtn") : null;
      if (btn) btn.textContent = text;
    },

    openModal() {
      if (typeof document === "undefined") return;
      if (!this._modalEl) this._buildModal();
      this._refreshModalState();
      this._modalEl.style.display = "flex";
    },

    closeModal() {
      if (this._modalEl) this._modalEl.style.display = "none";
    },

    _buildModal() {
      const wrap = document.createElement("div");
      wrap.style.cssText =
        "position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;" +
        "background:rgba(2,6,23,0.72);backdrop-filter:blur(6px);padding:16px;";
      wrap.innerHTML = `
        <div style="width:100%;max-width:390px;background:#0f172a;border:1px solid #334155;border-radius:16px;padding:20px;color:#f8fafc;font-family:system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.5)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <h3 style="margin:0;font-size:17px">Cuenta de Entrenador</h3>
            <button id="pg1CloudClose" style="background:none;border:none;color:#94a3b8;font-size:20px;cursor:pointer">&times;</button>
          </div>
          <div id="pg1CloudBody"></div>
          <p id="pg1CloudMsg" style="margin:10px 0 0;font-size:12px;color:#38bdf8;min-height:16px"></p>
        </div>`;
      wrap.addEventListener("click", (e) => {
        if (e.target === wrap) this.closeModal();
      });
      document.body.appendChild(wrap);
      document.getElementById("pg1CloudClose").onclick = () => this.closeModal();
      this._modalEl = wrap;
    },

    _refreshModalState() {
      if (!this._modalEl) return;
      const body = document.getElementById("pg1CloudBody");
      const msg = document.getElementById("pg1CloudMsg");
      const setMsg = (t, isErr) => {
        if (!msg) return;
        msg.style.color = isErr ? "#f87171" : "#38bdf8";
        msg.textContent = t || "";
      };

      const escHtml = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
      if (this.user) {
        body.innerHTML = `
          <p style="margin:0 0 10px;font-size:13px;color:#cbd5e1">Conectado como <b>${escHtml(this.user.email || "Google")}</b></p>
          <label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:4px">Nombre de Entrenador</label>
          <input id="pg1TrainerInput" type="text" value="${escHtml(this.trainerName || "")}"
            style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;margin-bottom:12px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button id="pg1SaveNowBtn" style="flex:1;padding:10px;border-radius:8px;border:none;background:#0284c7;color:#fff;font-weight:600;cursor:pointer">Guardar ahora</button>
            <button id="pg1LoadNowBtn" style="flex:1;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;font-weight:600;cursor:pointer">Cargar nube</button>
          </div>
          <button id="pg1LogoutBtn" style="width:100%;margin-top:10px;padding:9px;border-radius:8px;border:1px solid #7f1d1d;background:rgba(127,29,29,.25);color:#fca5a5;cursor:pointer">Cerrar sesión</button>
        `;
        document.getElementById("pg1SaveNowBtn").onclick = async () => {
          const nameVal = document.getElementById("pg1TrainerInput").value.trim();
          const ok = await this.saveToCloud({ trainerName: nameVal });
          setMsg(ok ? "Partida guardada en la nube." : ("Error: " + (this.lastError || "No se pudo guardar.")), !ok);
        };
        document.getElementById("pg1LoadNowBtn").onclick = async () => {
          const d = await this.loadFromCloud({ force: true });
          setMsg(d ? "Partida restaurada. Recarga si no ves cambios en el mapa." : (this.lastError ? ("Error: " + this.lastError) : "Sin datos previos."), !d);
        };
        document.getElementById("pg1LogoutBtn").onclick = () => this.signOut();
      } else {
        body.innerHTML = `
          <button id="pg1GoogleBtn" style="width:100%;padding:10px;border-radius:8px;border:1px solid #475569;background:#fff;color:#0f172a;font-weight:700;cursor:pointer;margin-bottom:12px">
            Continuar con Google
          </button>
          <div style="text-align:center;font-size:12px;color:#64748b;margin-bottom:10px">o con tu correo</div>
          <input id="pg1NameReg" type="text" placeholder="Nombre de Entrenador (ej. Charles)" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;margin-bottom:8px">
          <input id="pg1EmailIn" type="email" placeholder="Correo electrónico" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;margin-bottom:8px">
          <input id="pg1PassIn" type="password" placeholder="Contraseña (mín. 6 caracteres)" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;margin-bottom:10px">
          <div style="display:flex;gap:8px">
            <button id="pg1LoginEmailBtn" style="flex:1;padding:10px;border-radius:8px;border:none;background:#0284c7;color:#fff;font-weight:600;cursor:pointer">Entrar</button>
            <button id="pg1RegEmailBtn" style="flex:1;padding:10px;border-radius:8px;border:1px solid #38bdf8;background:transparent;color:#38bdf8;font-weight:600;cursor:pointer">Crear cuenta</button>
          </div>
        `;
        document.getElementById("pg1GoogleBtn").onclick = async () => {
          const r = await this.signInWithGoogle();
          if (r.error) setMsg(r.error, true);
        };
        document.getElementById("pg1LoginEmailBtn").onclick = async () => {
          const email = document.getElementById("pg1EmailIn").value;
          const pass = document.getElementById("pg1PassIn").value;
          const r = await this.signInWithEmail(email, pass);
          setMsg(r.error || "Sesión iniciada.", !!r.error);
          if (!r.error) this._refreshModalState();
        };
        document.getElementById("pg1RegEmailBtn").onclick = async () => {
          const name = document.getElementById("pg1NameReg").value;
          const email = document.getElementById("pg1EmailIn").value;
          const pass = document.getElementById("pg1PassIn").value;
          const r = await this.signUpWithEmail(email, pass, name);
          setMsg(r.error || "Cuenta creada. Revisa tu correo si pide confirmación.", !!r.error);
        };
      }
    }
  };

  global.PG1CloudSave = PG1CloudSave;
})(typeof window !== "undefined" ? window : globalThis);
