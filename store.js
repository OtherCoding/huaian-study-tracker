// store.js —— 进度持久化层（版本化存储 / 历史快照 / 多标签页同步 / GitHub 云端备份）
// 防串号设计：
//   1. 进度只存在使用者自己的浏览器里。浏览器按网址来源隔离存储，别人打开同一个网址，看到的是他自己的进度。
//   2. 每份进度都带 owner（归属人）标记。导入、从云端恢复之前先核对归属，不是本档案的一律先提示或拒绝。
//   3. 云端备份绑定站点所有者的 GitHub 账号（见 site-config.js）：连接时向 GitHub 核实 Token 属于谁，
//      不是站点所有者直接拒绝；云端文件按账号分目录存放，拉取时再核对一次文件里的归属。
// 重新部署只替换网站文件，不会碰这里的数据。
(function () {
  const KEY = "shangerxue_study_tracker_v3";
  const LEGACY_KEYS = ["shangerxue_study_tracker_v2", "shangerxue_study_tracker_v1"];
  const SNAPSHOT_KEY = "shangerxue_study_tracker_snapshots";
  const CLOUD_KEY = "shangerxue_study_tracker_cloud";
  const SCHEMA = 1;
  // 快照分三类分别限量：auto = 每天首次改动前；manual = 导入 / 清空 / 回滚前；pull = 被其他设备的进度覆盖前
  const SNAPSHOT_KEEPS = { auto: 14, manual: 6, pull: 3 };
  const API_BASE = "https://api.github.com";
  const CLOUD_BRANCH = "study-progress";
  const SYNC_DELAY = 6000; // 改动后延迟同步，合并连续操作
  const MIN_PUSH_GAP = 60000; // 两次自动备份的最小间隔（每次备份是仓库里的一次提交）
  const SITE = window.SITE_CONFIG || {};
  const SITE_OWNER = String(SITE.owner || "").toLowerCase();

  let hasProgress = () => false;
  const listeners = { change: [], status: [], conflict: [], error: [] };
  let cloudCfg = null;
  let lastDataJson = null;
  let syncing = false;
  let syncTimer = null;
  let lastPushAt = 0;
  let lastCheckAt = 0;
  let lastSha = null;
  let conflictPending = false;
  let storageWarned = false;
  let lastStatus = { kind: "off", text: "未开启云端备份" };

  // ---------- 基础工具 ----------

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatTime(ts) {
    const d = new Date(ts);
    return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function dateKey(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function emit(type, payload, extra) {
    listeners[type].forEach((cb) => {
      try {
        cb(payload, extra);
      } catch (e) {
        console.error(e);
      }
    });
  }

  function isObj(v) {
    return !!v && typeof v === "object" && !Array.isArray(v);
  }

  function looksLikeState(v) {
    return isObj(v) && (isObj(v.settings) || isObj(v.dailyLogs) || isObj(v.completedLessons));
  }

  function isEnvelope(v) {
    return isObj(v) && typeof v.schema === "number" && isObj(v.data);
  }

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function storageSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
      return true;
    } catch (e) {
      if (!storageWarned) {
        storageWarned = true;
        emit("error", "浏览器本地存储写入失败（空间已满，或浏览器禁止本站存储数据），刚才的改动可能没有保存。请立即「导出备份」！");
      }
      return false;
    }
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      // 清理失败不影响使用
    }
  }

  // 是否有真实学习记录。判断出错时按「有」处理：宁可多问一句，也不覆盖
  function dataHasProgress(data) {
    try {
      return !!hasProgress(data);
    } catch (e) {
      return true;
    }
  }

  // ---------- 归属人（owner）----------

  function newLocalOwner() {
    const bytes = new Uint8Array(4);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    const id = Array.prototype.map.call(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return { kind: "local", id };
  }

  function ensureOwner(env) {
    if (!env.owner || (env.owner.kind !== "local" && env.owner.kind !== "github")) env.owner = newLocalOwner();
  }

  function sameOwner(a, b) {
    if (!a || !b) return false;
    if (a.kind === "github" && b.kind === "github") return String(a.id) === String(b.id);
    return a.kind === "local" && b.kind === "local" && a.id === b.id;
  }

  function ownerLabel(owner) {
    if (!owner) return "本机档案（尚未开始记录）";
    if (owner.kind === "github") return `@${owner.login}（已绑定 GitHub）`;
    return `本机档案 ${owner.id}（只保存在这个浏览器）`;
  }

  // ---------- 本地信封：{ schema, updatedAt, syncedAt, owner, data } ----------

  function toEnvelope(data) {
    return { schema: SCHEMA, updatedAt: Date.now(), syncedAt: null, owner: newLocalOwner(), data };
  }

  function quarantine(raw) {
    storageSet(`${KEY}_corrupt_${Date.now()}`, raw);
  }

  // 读取本地进度。env 为 null 表示这个浏览器还没有任何进度
  function readLocal() {
    const result = { env: null, corrupt: false, migrated: false };
    const raw = storageGet(KEY);
    if (raw) {
      try {
        const env = JSON.parse(raw);
        if (!isEnvelope(env)) throw new Error("unrecognized");
        result.env = env;
        return result;
      } catch (e) {
        quarantine(raw); // 读不出来的原始数据留底，不直接丢
        result.corrupt = true;
      }
    }
    for (const key of LEGACY_KEYS) {
      const legacyRaw = storageGet(key);
      if (!legacyRaw) continue;
      try {
        result.env = toEnvelope(JSON.parse(legacyRaw));
        if (!looksLikeState(result.env.data)) throw new Error("unrecognized");
        result.migrated = true;
        break;
      } catch (e) {
        quarantine(legacyRaw);
      }
    }
    return result;
  }

  function isDirty(env) {
    return !!env && env.updatedAt !== env.syncedAt;
  }

  function writeEnvelope(env) {
    const prev = readLocal().env;
    if (!storageSet(KEY, JSON.stringify(env))) return false;
    lastDataJson = JSON.stringify(env.data);
    const before = prev && prev.updatedAt !== env.updatedAt ? prev.data : null;
    if (!before) return true;
    if (dataHasProgress(before) && !dataHasProgress(env.data)) {
      addManualSnapshot("进度被清空前自动留存", before); // 任何「有 → 无」的覆盖都可撤销
    } else {
      maybeDailySnapshot(before);
    }
    return true;
  }

  function markSynced(syncedAt) {
    const env = readLocal().env;
    if (!env) return;
    env.syncedAt = syncedAt;
    storageSet(KEY, JSON.stringify(env)); // 只改同步元信息，不触发快照
  }

  // 把本机进度档案绑定到 GitHub 账号。已绑定别的账号时拒绝，避免把别人的进度记到这个账号名下
  function bindOwner(owner) {
    const env = readLocal().env;
    if (!env) return;
    if (env.owner && env.owner.kind === "github" && !sameOwner(env.owner, owner)) {
      throw new Error(`本机进度已绑定 @${env.owner.login}，和当前站点所有者 @${owner.login} 不一致，已停止。`);
    }
    env.owner = owner;
    storageSet(KEY, JSON.stringify(env));
  }

  // ---------- 历史快照 ----------

  function readSnapshots() {
    try {
      const v = JSON.parse(storageGet(SNAPSHOT_KEY) || "{}");
      return isObj(v) ? v : {};
    } catch (e) {
      return {};
    }
  }

  function prune(all, prefix, keep) {
    const keys = Object.keys(all)
      .filter((k) => k.startsWith(prefix))
      .sort();
    keys.slice(0, Math.max(0, keys.length - keep)).forEach((k) => delete all[k]);
  }

  function saveSnapshots(all) {
    Object.keys(SNAPSHOT_KEEPS).forEach((kind) => prune(all, `${kind}:`, SNAPSHOT_KEEPS[kind]));
    if (storageSet(SNAPSHOT_KEY, JSON.stringify(all))) return;
    const oldest = Object.keys(all)
      .filter((k) => k.startsWith("auto:"))
      .sort()[0];
    if (oldest) {
      delete all[oldest]; // 空间不够时先放弃最旧的每日快照
      storageSet(SNAPSHOT_KEY, JSON.stringify(all));
    }
  }

  function maybeDailySnapshot(data) {
    if (!dataHasProgress(data)) return;
    const all = readSnapshots();
    const key = `auto:${dateKey(Date.now())}`;
    if (all[key]) return;
    all[key] = { at: Date.now(), label: "当天开始学习前", data };
    saveSnapshots(all);
  }

  function addSnapshot(kind, label, data) {
    if (!dataHasProgress(data)) return false;
    const all = readSnapshots();
    const keys = Object.keys(all)
      .filter((k) => k.startsWith(`${kind}:`))
      .sort();
    const latest = keys[keys.length - 1];
    // 几秒内对同一份数据的重复留存（界面层「清空前」+ 存储层检测到进度被清空）只留一份
    if (latest && Date.now() - all[latest].at < 5000 && JSON.stringify(all[latest].data) === JSON.stringify(data)) {
      saveSnapshots(all);
      return true;
    }
    let ts = Date.now();
    while (all[`${kind}:${ts}`]) ts += 1;
    all[`${kind}:${ts}`] = { at: ts, label, data };
    saveSnapshots(all);
    return true;
  }

  const addManualSnapshot = (label, data) => addSnapshot("manual", label, data);

  function listSnapshots() {
    const all = readSnapshots();
    return Object.keys(all)
      .map((id) => ({ id, at: all[id].at, label: all[id].label || "快照", data: all[id].data }))
      .sort((a, b) => b.at - a.at);
  }

  function getSnapshot(id) {
    const s = readSnapshots()[id];
    return s ? { id, at: s.at, label: s.label || "快照", data: s.data } : null;
  }

  function deleteSnapshot(id) {
    const all = readSnapshots();
    delete all[id];
    saveSnapshots(all);
  }

  // ---------- 导入 / 导出 ----------

  // 导出带归属标记，重新导入时能认出「这是我自己这份」
  function exportEnvelope() {
    const env = readLocal().env;
    if (!env) return null;
    return { schema: SCHEMA, updatedAt: env.updatedAt, owner: env.owner, data: env.data };
  }

  // 备份文件可以是新格式（带 owner 的信封）或旧格式（裸 state）
  function parseImported(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      return { ok: false, error: "不是有效的 JSON 文件" };
    }
    const wrapped = isEnvelope(parsed);
    const data = wrapped ? parsed.data : parsed;
    if (!looksLikeState(data)) return { ok: false, error: "文件里没有可识别的进度数据" };

    // 归属核对：same = 确定是本档案的；foreign = 属于另一个 GitHub 账号；
    // unverified = 文件绑定了 GitHub 账号但本机没绑，无法确认；unknown = 没有归属信息的本地备份
    const mine = (readLocal().env || {}).owner || null;
    const theirs = wrapped ? parsed.owner : null;
    let relation = "unknown";
    if (sameOwner(theirs, mine)) relation = "same";
    else if (theirs && theirs.kind === "github") relation = mine && mine.kind === "github" ? "foreign" : "unverified";
    return { ok: true, data, owner: theirs || null, relation };
  }

  // 确定是本档案的备份返回空串（不用再问），其余给出需要本人确认的说明
  function importNotice(result) {
    if (result.relation === "same") return "";
    if (result.relation === "foreign") {
      return `⚠️ 这份备份属于 GitHub 用户 @${result.owner.login}，不是你当前的进度档案。\n\n导入会用它覆盖现在的全部进度，确定要继续吗？`;
    }
    if (result.relation === "unverified") {
      return `这份备份属于 GitHub 用户 @${result.owner.login}，而本机还没有绑定 GitHub 账号，无法确认是不是你本人的进度。\n\n请确认 @${result.owner.login} 就是你本人，再决定是否导入。`;
    }
    return "这份备份没有归属信息（通常来自另一台设备或本地版）。请确认它是你自己的进度。\n\n导入会覆盖现在的全部进度，覆盖前会自动留一份快照。";
  }

  // ---------- GitHub 云端备份 ----------

  function normalizeRepo(value) {
    const s = String(value || "")
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//, "")
      .replace(/^git@github\.com:/, "")
      .replace(/\.git$/, "")
      .replace(/\/+$/, "");
    return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s) ? s : "";
  }

  function encodePath(p) {
    return p.split("/").map(encodeURIComponent).join("/");
  }

  function cloudPath() {
    return `progress/${cloudCfg.login}/progress.json`; // 按账号分目录，天然不串号
  }

  function textToB64(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return window.btoa(bin);
  }

  function b64ToText(b64) {
    const bin = window.atob(String(b64).replace(/\s+/g, ""));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  async function rawRequest(token, path, opts) {
    const o = opts || {};
    try {
      return await fetch(`${API_BASE}${path}`, {
        method: o.method || "GET",
        cache: "no-store", // GitHub API 响应带 60 秒 HTTP 缓存，读云端必须每次拿最新
        keepalive: !!o.keepalive,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          ...(o.body ? { "Content-Type": "application/json" } : {})
        },
        body: o.body ? JSON.stringify(o.body) : undefined
      });
    } catch (e) {
      throw new Error("连接 GitHub 失败，请检查网络后重试");
    }
  }

  async function httpError(res) {
    let detail = "";
    try {
      detail = ((await res.json()) || {}).message || "";
    } catch (e) {
      // 响应不是 JSON 时忽略
    }
    if (res.status === 401) return new Error("Token 无效或已过期，请重新生成后再试");
    if (res.status === 403) return new Error("Token 没有权限，请确认已勾选 Contents: Read and write");
    if (res.status === 404) return new Error("找不到目标（仓库、分支或文件），或 Token 未获授权访问这个私有仓库");
    if (res.status === 409 || res.status === 422) return new Error("云端刚被其他设备更新，稍后会自动重试");
    return new Error(`GitHub 返回错误 ${res.status}${detail ? `：${detail}` : ""}`);
  }

  async function ghRequest(token, path, opts) {
    const res = await rawRequest(token, path, opts);
    if (!res.ok) throw await httpError(res);
    return res.json();
  }

  function readCloudConfig() {
    try {
      const c = JSON.parse(storageGet(CLOUD_KEY) || "null");
      return c && c.token && c.repo ? c : null;
    } catch (e) {
      return null;
    }
  }

  function cloudPublic() {
    if (!cloudCfg) return null;
    return {
      repo: cloudCfg.repo,
      branch: CLOUD_BRANCH,
      path: cloudPath(),
      login: cloudCfg.login,
      privateRepo: !!cloudCfg.privateRepo
    };
  }

  // 绑定：先向 GitHub 核实 Token 属于谁、是不是站点所有者、能不能写这个仓库，全部通过才保存
  async function connect(input) {
    const token = String((input && input.token) || "").trim();
    const repo = normalizeRepo(input && input.repo) || normalizeRepo(SITE.repo);
    if (!token) throw new Error("请先粘贴 GitHub Token");
    if (!repo) throw new Error("请填写正确的仓库名，例如 OtherCoding/huaian-study-tracker");

    const me = await ghRequest(token, "/user");
    if (!me || !me.login) throw new Error("无法识别这个 Token 属于哪个 GitHub 账号");
    if (SITE_OWNER && me.login.toLowerCase() !== SITE_OWNER) {
      throw new Error(
        `这个站点属于 @${SITE.owner}，只接受该账号的 Token。当前 Token 属于 @${me.login}，已拒绝，避免把别人的进度记到你的名下。`
      );
    }

    const info = await ghRequest(token, `/repos/${repo}`);
    // 仓库的 permissions.push 对 Fine-grained Token 不一定如实反映：这类 Token 以真正写入时的结果为准
    if (!token.startsWith("github_pat_") && (!info.permissions || !info.permissions.push)) {
      throw new Error("Token 对这个仓库没有写入权限，请确认已勾选 Contents: Read and write");
    }

    const owner = { kind: "github", id: me.id, login: me.login };
    bindOwner(owner); // 先校验再落盘：本机若已绑定别的账号，这里会抛错，配置不会被保存

    cloudCfg = { token, repo, login: me.login, userId: me.id, privateRepo: !!info.private };
    if (!storageSet(CLOUD_KEY, JSON.stringify(cloudCfg))) throw new Error("浏览器本地存储不可用，无法保存配置");
    conflictPending = false;
    lastSha = null;
    lastPushAt = 0;
    return cloudPublic();
  }

  function disconnect() {
    cloudCfg = null;
    storageRemove(CLOUD_KEY);
    clearTimeout(syncTimer);
    syncTimer = null;
    conflictPending = false;
    lastStatus = { kind: "off", text: "未开启云端备份" };
    emit("status", lastStatus);
  }

  async function fetchRemote() {
    const res = await rawRequest(
      cloudCfg.token,
      `/repos/${cloudCfg.repo}/contents/${encodePath(cloudPath())}?ref=${encodeURIComponent(CLOUD_BRANCH)}&_=${Date.now()}`
    );
    if (res.status === 404) return { missing: true };
    if (!res.ok) throw await httpError(res);
    const file = await res.json();
    let env;
    try {
      env = JSON.parse(b64ToText(file.content || ""));
    } catch (e) {
      throw new Error("云端文件内容无法解析");
    }
    if (!isEnvelope(env)) throw new Error("云端文件格式无法识别");
    return { missing: false, env, sha: file.sha };
  }

  // 第一次备份时，从默认分支拉一个专门存进度的分支，不污染主页分支的提交记录
  async function ensureBranch() {
    const repo = await ghRequest(cloudCfg.token, `/repos/${cloudCfg.repo}`);
    const base = repo.default_branch || "main";
    const ref = await ghRequest(cloudCfg.token, `/repos/${cloudCfg.repo}/git/ref/heads/${encodeURIComponent(base)}`);
    const created = await rawRequest(cloudCfg.token, `/repos/${cloudCfg.repo}/git/refs`, {
      method: "POST",
      body: { ref: `refs/heads/${CLOUD_BRANCH}`, sha: ref.object.sha }
    });
    if (!created.ok && created.status !== 422) throw await httpError(created); // 422 = 分支已被别的设备建好
  }

  async function pushLocal(env, sha, keepalive) {
    const payload = { schema: SCHEMA, updatedAt: env.updatedAt, owner: env.owner, data: env.data };
    const body = {
      message: `进度备份 ${formatTime(env.updatedAt)}`,
      branch: CLOUD_BRANCH,
      content: textToB64(JSON.stringify(payload))
    };
    if (sha) body.sha = sha;
    let res = await rawRequest(cloudCfg.token, `/repos/${cloudCfg.repo}/contents/${encodePath(cloudPath())}`, {
      method: "PUT",
      body,
      keepalive
    });
    if (res.status === 404 && !sha) {
      await ensureBranch();
      res = await rawRequest(cloudCfg.token, `/repos/${cloudCfg.repo}/contents/${encodePath(cloudPath())}`, { method: "PUT", body });
    }
    if (!res.ok) throw await httpError(res);
    const out = await res.json();
    lastSha = out && out.content ? out.content.sha : null;
    lastPushAt = Date.now();
  }

  // 云端文件必须属于当前绑定的账号，否则一律不采用
  function remoteOwnerGate(owner) {
    if (owner && owner.kind === "github" && String(owner.id) !== String(cloudCfg.userId)) {
      return { ok: false, message: `云端这份进度属于 @${owner.login}，不是你（@${cloudCfg.login}）的，已忽略` };
    }
    return { ok: true };
  }

  function applyRemote(remoteEnv) {
    const mine = { kind: "github", id: cloudCfg.userId, login: cloudCfg.login };
    const owner = remoteEnv.owner && remoteEnv.owner.kind === "github" ? remoteEnv.owner : mine;
    const env = { schema: SCHEMA, updatedAt: remoteEnv.updatedAt || Date.now(), syncedAt: remoteEnv.updatedAt || Date.now(), owner, data: remoteEnv.data };
    storageSet(KEY, JSON.stringify(env));
    lastDataJson = JSON.stringify(env.data);
    emit("change", env.data, "cloud");
  }

  function buildConflict(local, remote) {
    const r = remote.env;
    return {
      local: { updatedAt: local.updatedAt, data: local.data },
      remote: { updatedAt: r.updatedAt, data: r.data },
      useRemote: async () => {
        conflictPending = false;
        addManualSnapshot("改用云端进度前自动留存", local.data);
        applyRemote(r);
        markSynced(r.updatedAt);
        setStatus("synced", "已改用云端进度");
      },
      keepLocal: async () => {
        conflictPending = false;
        try {
          await pushLocal(local, remote.sha);
          markSynced(local.updatedAt);
          setStatus("synced", "已保留本机进度并上传云端");
        } catch (e) {
          setStatus("error", `上传失败：${e.message}`);
          throw e;
        }
      },
      later: () => setStatus("conflict", "云端与本机进度不一致，待处理")
    };
  }

  function setStatus(kind, text) {
    lastStatus = { kind, text, at: Date.now() };
    emit("status", lastStatus);
  }

  async function sync(options) {
    const opts = options || {};
    if (!cloudCfg) return { off: true };
    if (syncing) return { busy: true };
    if (opts.auto && conflictPending) return { conflict: true };
    syncing = true;
    clearTimeout(syncTimer);
    syncTimer = null;
    if (!opts.quiet) setStatus("syncing", "正在与云端比对…");
    try {
      const local = readLocal().env;
      const remote = await fetchRemote();
      lastCheckAt = Date.now();

      if (remote.missing) {
        if (local && dataHasProgress(local.data)) {
          await pushLocal(local, null);
          markSynced(local.updatedAt);
          setStatus("synced", `已首次备份到云端 · ${formatTime(Date.now())}`);
          return { pushed: true };
        }
        setStatus("idle", "云端还没有备份，开始记录后会自动备份");
        return { missing: true };
      }

      const gate = remoteOwnerGate(remote.env.owner);
      if (!gate.ok) {
        setStatus("blocked", gate.message);
        return { blocked: true, message: gate.message };
      }

      if (opts.forcePull) {
        if (local) addManualSnapshot("从云端恢复前自动留存", local.data);
        conflictPending = false;
        applyRemote(remote.env);
        markSynced(remote.env.updatedAt);
        setStatus("synced", `已用云端进度覆盖本机 · ${formatTime(Date.now())}`);
        return { pulled: true };
      }

      const r = remote.env;
      const localDirty = isDirty(local);
      const remoteChanged = !local || r.updatedAt !== local.syncedAt;

      if (!remoteChanged) {
        if (localDirty) {
          await pushLocal(local, remote.sha);
          markSynced(local.updatedAt);
          setStatus("synced", `已备份到云端 · ${formatTime(Date.now())}`);
          return { pushed: true };
        }
        setStatus("synced", `云端与本机一致 · ${formatTime(Date.now())}`);
        return {};
      }

      // 云端有本机没见过的改动
      if (localDirty && dataHasProgress(local.data) && dataHasProgress(r.data)) {
        conflictPending = true; // 两边都是真实进度：不替用户决定，等选择；期间暂停自动同步
        setStatus("conflict", "云端与本机都有新进度，等你选择保留哪一份");
        emit("conflict", buildConflict(local, remote));
        return { conflict: true };
      }
      if (!(localDirty && dataHasProgress(local.data))) {
        // 本机没有未同步的改动：直接采用云端。若云端内容和本机不同（比如别的设备解决冲突时选了它自己那份），
        // 先把本机这份留底，避免本机的进度被无声覆盖
        if (local && JSON.stringify(local.data) !== JSON.stringify(r.data)) {
          addSnapshot("pull", "被其他设备的进度覆盖前自动留存", local.data);
        }
        applyRemote(remote.env);
        markSynced(r.updatedAt);
        setStatus("synced", `已同步其他设备上的最新进度 · ${formatTime(Date.now())}`);
        return { pulled: true };
      }
      // 本机有真实进度、云端是空进度（比如在别的设备上点过清空）：不拿空的覆盖本机
      await pushLocal(local, remote.sha);
      markSynced(local.updatedAt);
      setStatus("synced", `已备份到云端 · ${formatTime(Date.now())}`);
      return { pushed: true };
    } catch (e) {
      setStatus("error", e.message);
      return { error: e.message };
    } finally {
      syncing = false;
    }
  }

  function runSync(auto) {
    if (!cloudCfg || syncing) return;
    if (auto && conflictPending) return;
    if (auto && Date.now() - lastPushAt < MIN_PUSH_GAP) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => runSync(true), MIN_PUSH_GAP - (Date.now() - lastPushAt) + 500);
      return;
    }
    sync({ auto, quiet: true });
  }

  function scheduleSync() {
    if (!cloudCfg) return;
    clearTimeout(syncTimer);
    if (conflictPending) return;
    setStatus("pending", "有新改动，稍后自动备份到云端");
    syncTimer = setTimeout(() => runSync(true), SYNC_DELAY);
  }

  // 离开页面前尽快把改动送出去；回到页面时拉取其他设备的改动
  document.addEventListener("visibilitychange", () => {
    if (!cloudCfg) return;
    if (document.hidden) {
      if (isDirty(readLocal().env) && Date.now() - lastPushAt > 5000) runSync(false);
    } else if (Date.now() - lastCheckAt > 30000) {
      runSync(false);
    }
  });

  window.addEventListener("pagehide", () => {
    const local = cloudCfg && !syncing ? readLocal().env : null;
    if (!isDirty(local) || !dataHasProgress(local.data) || !lastSha) return;
    pushLocal(local, lastSha, true).catch(() => {}); // 尽力而为：页面关闭后浏览器仍会把请求发完
  });

  setInterval(() => {
    if (cloudCfg && !document.hidden) runSync(true);
  }, 5 * 60 * 1000);

  // ---------- 多标签页同步：别的标签页保存后，这里跟着刷新，避免旧标签页把新进度覆盖掉 ----------

  window.addEventListener("storage", (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      const env = JSON.parse(e.newValue);
      if (!isEnvelope(env)) return;
      const json = JSON.stringify(env.data);
      if (json === lastDataJson) return; // 只是同步元信息变了
      lastDataJson = json;
      emit("change", env.data, "tab");
    } catch (err) {
      // 忽略无法解析的写入
    }
  });

  // ---------- 对外接口 ----------

  function init(opts) {
    const o = opts || {};
    if (o.hasProgress) hasProgress = o.hasProgress;
    cloudCfg = readCloudConfig();
    const loaded = load();
    if (cloudCfg) setTimeout(() => runSync(false), 1500);
    return loaded;
  }

  function load() {
    const result = readLocal();
    if (result.migrated && result.env) {
      ensureOwner(result.env);
      storageSet(KEY, JSON.stringify(result.env)); // 立即落盘新格式，之后不再依赖旧 key
    }
    const env = result.env;
    lastDataJson = env ? JSON.stringify(env.data) : null;
    return { data: env ? env.data : null, owner: env ? env.owner : null, updatedAt: env ? env.updatedAt : null, corrupt: result.corrupt };
  }

  function save(data) {
    const current = readLocal().env;
    const env = current || { schema: SCHEMA, updatedAt: 0, syncedAt: null, owner: null };
    ensureOwner(env);
    env.data = data;
    env.updatedAt = Math.max(Date.now(), (env.updatedAt || 0) + 1);
    if (writeEnvelope(env)) scheduleSync();
  }

  window.StudyStore = {
    init,
    load,
    save,
    getOwner: () => (readLocal().env || {}).owner || null,
    getUpdatedAt: () => (readLocal().env || {}).updatedAt || null,
    isDirty: () => isDirty(readLocal().env),
    ownerLabel,
    exportEnvelope,
    parseImported,
    importNotice,
    takeSnapshot: (label) => addManualSnapshot(label, (readLocal().env || {}).data),
    listSnapshots,
    getSnapshot,
    deleteSnapshot,
    currentCloud: cloudPublic,
    connect,
    disconnect,
    syncNow: (opts) => sync(opts || {}),
    getStatus: () => lastStatus,
    on: (type, cb) => {
      if (listeners[type]) listeners[type].push(cb);
    }
  };
})();
