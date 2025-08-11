const API_KEY = (import.meta.env.VITE_TMDB_API_KEY || "").trim();
const BEARER_TOKEN = (import.meta.env.VITE_TMDB_BEARER_TOKEN || "").trim();
const BASE_URL = import.meta.env.VITE_TMDB_BASE_URL || "https://api.themoviedb.org/3";
const DEFAULT_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS) || 30000;
const RETRY_ATTEMPTS = Number(import.meta.env.VITE_API_RETRY_ATTEMPTS) || 2;
const RETRY_BASE_DELAY_MS = Number(import.meta.env.VITE_API_RETRY_BASE_DELAY_MS) || 600;

function buildAuth(options = {}) {
    if (BEARER_TOKEN) {
        return {
            ...options,
            headers: {
                ...(options.headers || {}),
                Authorization: `Bearer ${BEARER_TOKEN}`,
            },
        };
    }
    return options;
}

async function fetchJson(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, { ...buildAuth(options), signal: controller.signal });
        if (!response.ok) {
            const errorBody = await safeParseJson(response);
            const message = errorBody?.status_message || `Request failed with status ${response.status}`;
            throw new Error(message);
        }
        return await response.json();
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error('Request timed out. Please try again.');
        }
        throw error;
    } finally {
        clearTimeout(timer);
    }
}

async function safeParseJson(response) {
    try {
        return await response.json();
    } catch {
        return null;
    }
}

function isTransientError(error) {
    if (!error) return false;
    return error.name === 'AbortError' || error instanceof TypeError;
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetries(fn, attempts = RETRY_ATTEMPTS) {
    let lastError;
    for (let attempt = 0; attempt <= attempts; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;
            if (!isTransientError(error) || attempt === attempts) {
                break;
            }
            const backoff = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
            await sleep(backoff);
        }
    }
    throw lastError;
}

export const getPopularMovies = async () => {
    if (!BEARER_TOKEN && !API_KEY) {
        throw new Error('TMDB credentials are missing. Set VITE_TMDB_BEARER_TOKEN or VITE_TMDB_API_KEY.');
    }
    const url = BEARER_TOKEN
        ? `${BASE_URL}/movie/popular`
        : `${BASE_URL}/movie/popular?api_key=${encodeURIComponent(API_KEY)}`;
    const data = await fetchWithRetries(() => fetchJson(url));
    return data.results || [];
};

export const searchMovies = async (query) => {
    if (!BEARER_TOKEN && !API_KEY) {
        throw new Error('TMDB credentials are missing. Set VITE_TMDB_BEARER_TOKEN or VITE_TMDB_API_KEY.');
    }
    const url = BEARER_TOKEN
        ? `${BASE_URL}/search/movie?query=${encodeURIComponent(query)}`
        : `${BASE_URL}/search/movie?api_key=${encodeURIComponent(API_KEY)}&query=${encodeURIComponent(query)}`;
    const data = await fetchWithRetries(() => fetchJson(url));
    return data.results || [];
};