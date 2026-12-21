const PERSIST_KEY = "github_token";
const PLACEHOLDER_TOKEN = "ghp_你的Token";
const UNRESOLVED_TEMPLATE = /^(?:\{\{\{[^{}]+\}\}\}|\$\{args\.[^{}]+\})$/;

function normalizeToken(value) {
  if (typeof value !== "string") {
    return "";
  }

  const trimmedValue = value.trim();
  if (
    !trimmedValue ||
    trimmedValue === PLACEHOLDER_TOKEN ||
    UNRESOLVED_TEMPLATE.test(trimmedValue)
  ) {
    return "";
  }

  return trimmedValue;
}

function parseArgument(argument) {
  if (!argument) {
    return {};
  }

  if (typeof argument === "object") {
    return argument;
  }

  if (typeof argument !== "string") {
    return {};
  }

  return argument
    .split("&")
    .map((item) => item.trim())
    .filter(Boolean)
    .reduce((result, item) => {
      const [rawKey, ...rawValueParts] = item.split("=");
      const key = rawKey ? rawKey.trim() : "";
      if (!key) {
        return result;
      }

      const rawValue = rawValueParts.join("=").trim();
      try {
        result[key] = decodeURIComponent(rawValue);
      } catch (error) {
        result[key] = rawValue;
      }
      return result;
    }, {});
}

function getHeaderValue(headers, headerName) {
  if (!headers) {
    return "";
  }

  if (typeof headers.get === "function" && typeof headers.forEach === "function") {
    return headers.get(headerName) || "";
  }

  const lowerName = headerName.toLowerCase();
  const matchedKey = Object.keys(headers).find((key) => key.toLowerCase() === lowerName);
  return matchedKey ? headers[matchedKey] : "";
}

function buildAuthHeaders(headers, token) {
  const result = {};

  if (headers) {
    if (typeof headers.get === "function" && typeof headers.forEach === "function") {
      headers.forEach((value, key) => {
        if (key.toLowerCase() !== "authorization") {
          result[key] = value;
        }
      });
    } else {
      Object.keys(headers).forEach((key) => {
        if (key.toLowerCase() !== "authorization") {
          result[key] = headers[key];
        }
      });
    }
  }

  result.Authorization = `token ${token}`;
  return result;
}

function resolveToken(argument, persistentStore) {
  const parsedArgument = parseArgument(argument);
  const argumentToken = normalizeToken(
    parsedArgument.github_token || parsedArgument.githubToken || parsedArgument.token,
  );
  const storedToken = normalizeToken(persistentStore.read(PERSIST_KEY));

  return {
    token: argumentToken || storedToken,
    shouldPersist: Boolean(argumentToken && argumentToken !== storedToken),
  };
}

function handleGithubAuth(env) {
  const persistentStore = env.persistentStore || {
    read() {
      return null;
    },
    write() {
      return false;
    },
  };
  const notification = env.notification || {
    post() {},
  };
  const request = env.request || {};

  // 请求已带 Authorization 时不重复注入/弹窗（兼容公开覆写与本地覆写并存）
  if (String(getHeaderValue(request.headers, "Authorization") || "").trim()) {
    return {};
  }

  const { token, shouldPersist } = resolveToken(env.argument, persistentStore);

  if (!token) {
    notification.post(
      "GitHub Private Repo",
      "⚠️ 请先填写 Token",
      "插件/模块设置页 -> github_token（Stash 在覆写参数填写）",
    );
    return {};
  }

  if (shouldPersist) {
    persistentStore.write(token, PERSIST_KEY);
  }

  return {
    headers: buildAuthHeaders(request.headers, token),
  };
}

function createLoonEnv() {
  return {
    argument: typeof $argument === "undefined" ? undefined : $argument,
    request: typeof $request === "undefined" ? undefined : $request,
    persistentStore: typeof $persistentStore === "undefined" ? undefined : $persistentStore,
    notification: typeof $notification === "undefined" ? undefined : $notification,
  };
}

if (typeof module !== "undefined") {
  module.exports = {
    handleGithubAuth,
    parseArgument,
    resolveToken,
  };
}

if (typeof $done === "function") {
  $done(handleGithubAuth(createLoonEnv()));
}
