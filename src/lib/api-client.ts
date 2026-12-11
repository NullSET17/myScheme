import type {
  DemoCacheMetadata,
  MatchedScheme,
  SchemeMatchRequest,
  SchemeMatchResponse,
  SchemeGender,
  UrgencyTier,
  WhatsAppAlertRequest,
  WhatsAppAlertResponse,
} from '@/types/api';
import { DEMO_SAMPLES, SCHEMES_CATALOG, matchSchemesLocal } from '@/lib/mock-data';
import type { GenderOption, IncomeBracketOption, TriageProfile } from '@/lib/mock-data';

export type ApiClientErrorKind =
  | 'network'
  | 'http'
  | 'aborted'
  | 'invalid-response'
  | 'stream';

export interface ApiRequestMetadata {
  readonly method: 'POST';
  readonly endpoint: string;
  readonly requestId?: string;
}

export interface ApiClientErrorOptions {
  readonly kind: ApiClientErrorKind;
  readonly message: string;
  readonly metadata: ApiRequestMetadata;
  readonly status?: number;
  readonly code?: string;
}

/** A normalized, safe error raised by a SchemePulse API request. */
export class ApiClientError extends Error {
  readonly kind: ApiClientErrorKind;
  readonly metadata: ApiRequestMetadata;
  readonly status?: number;
  readonly code?: string;

  constructor(options: ApiClientErrorOptions) {
    super(options.message);
    this.name = 'ApiClientError';
    this.kind = options.kind;
    this.metadata = options.metadata;
    this.status = options.status;
    this.code = options.code;
  }
}

export interface ApiRequestOptions {
  /** Caller-owned cancellation signal, forwarded directly to fetch. */
  readonly signal?: AbortSignal;
}

const DEFAULT_ERROR_MESSAGE = 'The request could not be completed.';
const INVALID_RESPONSE_MESSAGE = 'The server returned an invalid response.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeErrorCode(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) {
    return undefined;
  }
  return value;
}

function safeRequestId(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^[A-Za-z0-9._:-]{1,128}$/.test(value)) {
    return undefined;
  }
  return value;
}

function safeErrorMessage(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;

  const message = value.trim();
  if (
    message.length === 0 ||
    message.length > 240 ||
    /(?:\bat\s+.+:\d+:\d+|\b(?:Error|Exception):\s|[A-Z]:\\|\b(?:node_modules|stack trace)\b)/i.test(
      message,
    )
  ) {
    return undefined;
  }

  return message.replace(/\+?\d[\d\s().-]{7,}\d/g, '[redacted number]');
}

function abortError(metadata: ApiRequestMetadata): ApiClientError {
  return new ApiClientError({
    kind: 'aborted',
    message: 'The request was cancelled.',
    metadata,
    code: 'REQUEST_ABORTED',
  });
}

function isAbortException(error: unknown): boolean {
  return isRecord(error) && error.name === 'AbortError';
}

function extractHttpError(
  payload: unknown,
): { readonly code?: string; readonly message?: string; readonly requestId?: string } {
  if (!isRecord(payload)) return {};

  // Support the documented ApiResponse<T> envelope and a structured error
  // object when an endpoint or proxy provides one.
  if (typeof payload.error === 'string') {
    return { message: safeErrorMessage(payload.error) };
  }

  if (!isRecord(payload.error)) return {};
  return {
    code: safeErrorCode(payload.error.code),
    message: safeErrorMessage(payload.error.message),
    requestId: safeRequestId(payload.error.requestId),
  };
}

function requestIdFromResponse(response: Response): string | undefined {
  return safeRequestId(
    response.headers.get('x-request-id') ?? response.headers.get('x-correlation-id'),
  );
}

function isUnknownArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

function firstValue(record: Record<string, unknown>, keys: readonly string[]): unknown {
  for (const key of keys) {
    const value = record[key];
    if (value !== null && value !== undefined) return value;
  }
  return undefined;
}

function stringValue(value: unknown): string | undefined {
  if (typeof value === 'string') return value.trim() || undefined;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
}

function localizedValue(value: unknown): string | undefined {
  const direct = stringValue(value);
  if (direct) return direct;
  if (!isRecord(value)) return undefined;
  return (
    stringValue(value.en) ??
    stringValue(value.kn) ??
    stringValue(value.hi) ??
    stringValue(value.name) ??
    stringValue(value.title)
  );
}

function numberValue(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return undefined;

  const compact = value.trim().replace(/,/g, '');
  if (!compact) return undefined;
  const lakh = compact.match(/^(?:₹\s*)?(\d+(?:\.\d+)?)\s*l(?:akh)?\b/i);
  if (lakh?.[1]) return Number(lakh[1]) * 100_000;

  const numeric = compact.replace(/[^\d.-]/g, '');
  if (!/\d/.test(numeric)) return undefined;
  const parsed = Number(numeric);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function safeHttpsUrl(value: unknown): string {
  const raw = stringValue(value);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
}

function dateValue(value: unknown): string | undefined {
  const raw = stringValue(value);
  if (!raw || /^ongoing$/i.test(raw)) return undefined;

  const isoPrefix = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoPrefix?.[1]) {
    const parsed = new Date(`${isoPrefix[1]}T00:00:00.000Z`);
    if (!Number.isNaN(parsed.getTime())) return isoPrefix[1];
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString().slice(0, 10);
}

function normalizeDocuments(value: unknown): string[] {
  if (!isUnknownArray(value)) return [];
  return value.flatMap((entry) => {
    const direct = stringValue(entry);
    if (direct) return [direct];
    if (!isRecord(entry)) return [];
    const label = localizedValue(
      firstValue(entry, ['name', 'title', 'label', 'document', 'documentName', 'document_name', 'docName']),
    );
    return label ? [label] : [];
  });
}

function normalizeUrgencyTier(value: unknown, daysRemaining: number): UrgencyTier {
  const raw = stringValue(value)?.toLowerCase();
  if (raw === 'critical' || raw === 'urgent' || raw === 'closing-critical') return 'critical';
  if (raw === 'upcoming' || raw === 'soon' || raw === 'closing-soon') return 'upcoming';
  if (raw === 'standard' || raw === 'normal') return 'standard';
  return daysRemaining < 7 ? 'critical' : daysRemaining < 30 ? 'upcoming' : 'standard';
}

function normalizeMatchedScheme(value: unknown): MatchedScheme | undefined {
  if (!isRecord(value)) return undefined;

  const localizedTitle = firstValue(value, ['title', 'name', 'schemeName', 'schemeTitle']);
  const title = localizedValue(localizedTitle);
  const id = stringValue(firstValue(value, ['id', 'schemeId', 'scheme_id']));
  const urgencyObject = firstValue(value, ['urgency', 'urgencyMetadata']);
  const urgencyRecord = isRecord(urgencyObject) ? urgencyObject : {};
  const deadlineDate = dateValue(
    firstValue(value, ['deadlineDate', 'deadline_date', 'closingDate', 'closing_date', 'finalDate', 'deadline']) ??
      firstValue(urgencyRecord, ['closingDate', 'deadlineDate', 'deadline']),
  );
  // Entries without an identity, title, or usable deadline cannot safely be
  // represented by the strict MatchedScheme contract, so skip those rows.
  if (!id || !title || !deadlineDate) return undefined;

  const days = numberValue(
    firstValue(value, ['daysRemaining', 'days_remaining', 'remainingDays', 'daysToClose']) ??
      firstValue(urgencyRecord, ['daysRemaining', 'days_remaining', 'remainingDays']),
  );
  const calculatedDays = Math.max(
    0,
    Math.ceil((new Date(`${deadlineDate}T23:59:59.999Z`).getTime() - Date.now()) / 86_400_000),
  );
  const daysRemaining = Math.max(0, Math.trunc(days ?? calculatedDays));
  const urgencyTier = normalizeUrgencyTier(
    firstValue(value, ['urgencyTier', 'urgency_tier']) ??
      (typeof urgencyObject === 'string' ? urgencyObject : undefined) ??
      firstValue(urgencyRecord, ['tier', 'urgencyTier', 'level']),
    daysRemaining,
  );
  const authorityValue = firstValue(value, ['authority', 'schemeAuthority']);
  const authorityRecord = isRecord(authorityValue) ? authorityValue : {};
  const rawAuthority = (
    stringValue(authorityValue) ??
    stringValue(firstValue(authorityRecord, ['type', 'name', 'label']))
  )?.toLowerCase();
  const authority = rawAuthority?.includes('state') ? 'State' : 'Central';
  const benefitValueNumeric = Math.max(
    0,
    numberValue(
      firstValue(value, ['benefitValueNumeric', 'benefit_value_numeric', 'benefitAmount', 'benefit_amount', 'amount']),
    ) ?? 0,
  );

  return {
    id,
    title,
    titleKn:
      localizedValue(firstValue(value, ['titleKn', 'title_kn', 'nameKn'])) ??
      (isRecord(localizedTitle) ? stringValue(localizedTitle.kn) ?? null : null),
    titleHi:
      localizedValue(firstValue(value, ['titleHi', 'title_hi', 'nameHi'])) ??
      (isRecord(localizedTitle) ? stringValue(localizedTitle.hi) ?? null : null),
    authority,
    region: stringValue(firstValue(value, ['region', 'state'])) ?? 'All India',
    benefitSummary:
      localizedValue(firstValue(value, ['benefitSummary', 'benefit_summary', 'benefitDisplay', 'benefit'])) ??
      (benefitValueNumeric > 0 ? `₹${benefitValueNumeric.toLocaleString('en-IN')}` : 'See official scheme details'),
    benefitValueNumeric,
    deadlineDate,
    daysRemaining,
    urgencyTier,
    requiredDocuments: normalizeDocuments(
      firstValue(value, ['requiredDocuments', 'required_documents', 'documents', 'documentChecklist']),
    ),
    applyUrl:
      safeHttpsUrl(firstValue(value, ['applyUrl', 'apply_url', 'officialApplyUrl', 'officialUrl'])),
  };
}

function normalizeDemoCache(value: unknown): DemoCacheMetadata | undefined {
  if (!isRecord(value) || value.active !== true) return undefined;
  return { active: true, label: 'Demo Cache Mode' };
}

function unwrapApiData(
  payload: unknown,
  metadata: ApiRequestMetadata,
  status: number,
): unknown {
  let current = payload;
  for (let depth = 0; depth < 3 && isRecord(current); depth += 1) {
    if (current.success === false) {
      const apiError = extractHttpError(current);
      throw new ApiClientError({
        kind: 'invalid-response',
        status,
        code: apiError.code ?? 'API_REPORTED_FAILURE',
        message: apiError.message ?? DEFAULT_ERROR_MESSAGE,
        metadata: {
          ...metadata,
          ...(apiError.requestId ? { requestId: apiError.requestId } : {}),
        },
      });
    }

    const data = firstValue(current, ['data', 'result', 'payload']);
    if (data === undefined || data === current) break;
    current = data;
  }
  return current;
}

function normalizeMatchResponse(value: unknown): SchemeMatchResponse {
  const root = isRecord(value) ? value : {};
  const nested = firstValue(root, ['match', 'result']);
  const response = isRecord(nested) ? nested : root;
  const nestedSchemeList = firstValue(response, ['matches', 'eligibleSchemes']);
  const rawSchemes = isUnknownArray(value)
    ? value
    : firstValue(response, ['schemes', 'matchedSchemes', 'matched_schemes', 'items', 'results']) ??
      (isRecord(nestedSchemeList)
        ? firstValue(nestedSchemeList, ['schemes', 'items', 'results'])
        : nestedSchemeList);
  const schemes = isUnknownArray(rawSchemes)
    ? rawSchemes.flatMap((scheme) => {
        const normalized = normalizeMatchedScheme(scheme);
        return normalized ? [normalized] : [];
      })
    : [];
  const matchedCount = numberValue(
    firstValue(response, ['matchedCount', 'matched_count', 'count', 'totalMatchedCount']),
  );
  const totalEstimatedBenefit = numberValue(
    firstValue(response, [
      'totalEstimatedBenefit',
      'total_estimated_benefit',
      'totalEstimatedAnnualBenefitInr',
      'totalEstimatedBenefitInr',
      'totalBenefit',
    ]),
  );

  return {
    matchedCount: Math.max(0, Math.trunc(matchedCount ?? schemes.length)),
    totalEstimatedBenefit: Math.max(
      0,
      totalEstimatedBenefit ?? schemes.reduce((total, scheme) => total + scheme.benefitValueNumeric, 0),
    ),
    schemes,
    ...(normalizeDemoCache(firstValue(response, ['demoCache', 'demo_cache']))
      ? { demoCache: normalizeDemoCache(firstValue(response, ['demoCache', 'demo_cache'])) }
      : {}),
  };
}

function normalizeAlertResponse(value: unknown): WhatsAppAlertResponse {
  const root = isRecord(value) ? value : {};
  const nested = firstValue(root, ['alert', 'subscription', 'result']);
  const response = isRecord(nested) ? nested : root;
  const reminderValue = firstValue(response, ['reminder', 'preview']);
  const reminder = isRecord(reminderValue) ? reminderValue : {};
  const statusValue = stringValue(firstValue(response, ['status', 'whatsappStatus']))?.toLowerCase();
  const scheduledDate = dateValue(
    firstValue(response, [
      'scheduledReminderDate',
      'scheduled_reminder_date',
      'scheduledReminderAt',
      'reminderDate',
      'scheduledFor',
    ]) ?? firstValue(reminder, ['scheduledReminderDate', 'scheduledAt', 'date']),
  );

  return {
    alertId:
      stringValue(firstValue(response, ['alertId', 'alert_id', 'subscriptionId', 'id'])) ?? 'unknown-alert',
    status: statusValue === 'sent' ? 'sent' : 'queued',
    whatsappPreviewMessage:
      localizedValue(
        firstValue(response, [
          'whatsappPreviewMessage',
          'whatsapp_preview_message',
          'previewMessage',
          'message',
          'preview',
        ]) ?? firstValue(reminder, ['whatsappPreviewMessage', 'previewMessage', 'message', 'preview', 'text']),
      ) ?? 'Your SchemePulse deadline reminder is queued.',
    scheduledReminderDate: scheduledDate ?? new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10),
    ...(normalizeDemoCache(firstValue(response, ['demoCache', 'demo_cache']))
      ? { demoCache: normalizeDemoCache(firstValue(response, ['demoCache', 'demo_cache'])) }
      : {}),
  };
}

async function postJson<TRequest, TResponse>(
  endpoint: string,
  body: TRequest,
  normalize: (value: unknown) => TResponse,
  options: ApiRequestOptions = {},
): Promise<TResponse> {
  const metadata: ApiRequestMetadata = { method: 'POST', endpoint };
  const { signal } = options;

  if (signal?.aborted) throw abortError(metadata);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error: unknown) {
    if (signal?.aborted || isAbortException(error)) throw abortError(metadata);
    throw new ApiClientError({
      kind: 'network',
      message: 'Unable to reach SchemePulse. Check your connection and try again.',
      metadata,
      code: 'NETWORK_ERROR',
    });
  }

  const responseMetadata: ApiRequestMetadata = {
    ...metadata,
    ...(requestIdFromResponse(response)
      ? { requestId: requestIdFromResponse(response) }
      : {}),
  };

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error: unknown) {
    if (signal?.aborted || isAbortException(error)) {
      throw abortError(responseMetadata);
    }

    if (!response.ok) {
      throw new ApiClientError({
        kind: 'http',
        status: response.status,
        code: `HTTP_${response.status}`,
        message: DEFAULT_ERROR_MESSAGE,
        metadata: responseMetadata,
      });
    }

    throw new ApiClientError({
      kind: 'invalid-response',
      status: response.status,
      code: 'INVALID_JSON_RESPONSE',
      message: INVALID_RESPONSE_MESSAGE,
      metadata: responseMetadata,
    });
  }

  if (!response.ok) {
    const apiError = extractHttpError(payload);
    const requestId = apiError.requestId ?? responseMetadata.requestId;
    throw new ApiClientError({
      kind: 'http',
      status: response.status,
      code: apiError.code ?? `HTTP_${response.status}`,
      message: apiError.message ?? DEFAULT_ERROR_MESSAGE,
      metadata: {
        ...metadata,
        ...(requestId ? { requestId } : {}),
      },
    });
  }

  let responseData: unknown;
  try {
    responseData = unwrapApiData(payload, responseMetadata, response.status);
    return normalize(responseData);
  } catch (error: unknown) {
    if (error instanceof ApiClientError) throw error;
    throw new ApiClientError({
      kind: 'invalid-response',
      status: response.status,
      code: 'INVALID_API_PAYLOAD',
      message: INVALID_RESPONSE_MESSAGE,
      metadata: responseMetadata,
    });
  }
}

/** POST a citizen profile to /api/schemes/match. */
export async function matchSchemes(
  request: SchemeMatchRequest,
  options: ApiRequestOptions = {},
): Promise<SchemeMatchResponse> {
  try {
    return await postJson<SchemeMatchRequest, SchemeMatchResponse>(
      '/api/schemes/match',
      request,
      normalizeMatchResponse,
      options,
    );
  } catch (error: unknown) {
    if (!shouldUseDemoCache(error) || options.signal?.aborted) throw error;
    return resolveWithDemoCache(
      options.signal,
      { method: 'POST', endpoint: '/api/schemes/match' },
      () => buildDemoMatchResponse(request),
    );
  }
}

/** Subscribe to a deadline reminder through /api/alerts/whatsapp. */
export async function subscribeToWhatsAppAlert(
  request: WhatsAppAlertRequest,
  options: ApiRequestOptions = {},
): Promise<WhatsAppAlertResponse> {
  try {
    return await postJson<WhatsAppAlertRequest, WhatsAppAlertResponse>(
      '/api/alerts/whatsapp',
      request,
      normalizeAlertResponse,
      options,
    );
  } catch (error: unknown) {
    if (!shouldUseDemoCache(error) || options.signal?.aborted) throw error;
    const fallback = await resolveWithDemoCache(
      options.signal,
      { method: 'POST', endpoint: '/api/alerts/whatsapp' },
      () => buildDemoAlertResponse(request),
    );
    if (!fallback) throw error;
    return fallback;
  }
}

export type StreamTriageLanguage = 'English' | 'Kannada' | 'Hindi';

/** Request accepted by POST /api/stream. */
export interface StreamTriageRequest {
  readonly region: string;
  readonly gender: SchemeGender;
  readonly language: StreamTriageLanguage;
}

export interface StreamRequestOptions extends ApiRequestOptions {
  readonly onToken?: (token: string) => void;
}

function isAbortError(error: unknown): boolean {
  return isRecord(error) && error.name === 'AbortError';
}

function streamFailure(
  metadata: ApiRequestMetadata,
  message = 'The response stream could not be read.',
): ApiClientError {
  return new ApiClientError({
    kind: 'stream',
    code: 'STREAM_ERROR',
    message,
    metadata,
  });
}

function deliverSseFrame(
  frame: string,
  metadata: ApiRequestMetadata,
  onToken?: (token: string) => void,
): boolean {
  const data = frame
    .split(/\r?\n/)
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart())
    .join('\n');

  if (!data) return false;
  if (data === '[DONE]') return true;

  let event: unknown;
  try {
    event = JSON.parse(data) as unknown;
  } catch {
    try {
      onToken?.(data);
    } catch {
      throw streamFailure(metadata, 'The stream could not be processed.');
    }
    return false;
  }

  if (typeof event === 'string') {
    try {
      onToken?.(event);
    } catch {
      throw streamFailure(metadata, 'The stream could not be processed.');
    }
    return false;
  }
  if (!isRecord(event)) return false;

  const errorValue = event.error;
  const errorMessage = typeof errorValue === 'string'
    ? errorValue
    : isRecord(errorValue)
      ? stringValue(firstValue(errorValue, ['message', 'detail']))
      : undefined;
  if (errorMessage || event.success === false) {
    throw streamFailure(
      metadata,
      safeErrorMessage(errorMessage) ?? 'The stream was interrupted.',
    );
  }

  const nestedData = isRecord(event.data) ? event.data : undefined;
  const choices = isUnknownArray(event.choices) ? event.choices : [];
  const firstChoice = isRecord(choices[0]) ? choices[0] : undefined;
  const delta = firstChoice && isRecord(firstChoice.delta) ? firstChoice.delta : undefined;
  const eventDelta = isRecord(event.delta) ? event.delta : undefined;
  const token =
    stringValue(firstValue(event, ['token', 'text', 'content', 'data'])) ??
    stringValue(firstValue(nestedData ?? {}, ['token', 'text', 'content'])) ??
    stringValue(firstValue(delta ?? {}, ['content', 'text'])) ??
    stringValue(firstValue(eventDelta ?? {}, ['content', 'text']));

  if (token) {
    try {
      onToken?.(token);
    } catch {
      throw streamFailure(metadata, 'The stream could not be processed.');
    }
  }

  return false;
}

/**
 * Reads the SSE response from POST /api/stream, buffers partial frames, and
 * returns the accumulated text. Caller cancellation is reported as `aborted`.
 */
async function streamTriageLive(
  request: StreamTriageRequest,
  options: StreamRequestOptions = {},
): Promise<string> {
  const endpoint = '/api/stream';
  const metadata: ApiRequestMetadata = { method: 'POST', endpoint };
  const { signal, onToken } = options;

  if (signal?.aborted) throw abortError(metadata);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'text/event-stream',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal,
    });
  } catch (error: unknown) {
    if (signal?.aborted || isAbortError(error)) throw abortError(metadata);
    throw new ApiClientError({
      kind: 'network',
      code: 'NETWORK_ERROR',
      message: 'Unable to reach SchemePulse. Check your connection and try again.',
      metadata,
    });
  }

  const responseId = requestIdFromResponse(response);
  const responseMetadata: ApiRequestMetadata = {
    ...metadata,
    ...(responseId ? { requestId: responseId } : {}),
  };

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error: unknown) {
      if (signal?.aborted || isAbortError(error)) throw abortError(responseMetadata);
      payload = undefined;
    }

    const apiError = extractHttpError(payload);
    throw new ApiClientError({
      kind: 'http',
      status: response.status,
      code: apiError.code ?? `HTTP_${response.status}`,
      message: apiError.message ?? DEFAULT_ERROR_MESSAGE,
      metadata: {
        ...metadata,
        ...((apiError.requestId ?? responseId)
          ? { requestId: apiError.requestId ?? responseId }
          : {}),
      },
    });
  }

  if (!response.body) {
    throw streamFailure(responseMetadata, 'The server returned an empty stream.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let result = '';
  let streamFinished = false;

  const consumeFrame = (frame: string): void => {
    const done = deliverSseFrame(frame, responseMetadata, (token) => {
      result += token;
      onToken?.(token);
    });
    if (done) streamFinished = true;
  };

  try {
    while (!streamFinished) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      let delimiter = /\r?\n\r?\n/.exec(buffer);
      while (delimiter && !streamFinished) {
        const frame = buffer.slice(0, delimiter.index);
        buffer = buffer.slice(delimiter.index + delimiter[0].length);
        consumeFrame(frame);
        delimiter = /\r?\n\r?\n/.exec(buffer);
      }
    }

    if (!streamFinished) {
      buffer += decoder.decode();
      if (buffer.trim()) consumeFrame(buffer);
    }
  } catch (error: unknown) {
    if (signal?.aborted || isAbortError(error)) throw abortError(responseMetadata);
    if (error instanceof ApiClientError) throw error;
    throw streamFailure(responseMetadata);
  } finally {
    if (signal?.aborted) {
      try {
        await reader.cancel();
      } catch {
        // The abort already owns cancellation; the body may be locked/closed.
      }
    }
    reader.releaseLock();
  }

  return result;
}



const DEMO_CACHE_METADATA = Object.freeze<DemoCacheMetadata>({
  active: true,
  label: 'Demo Cache Mode',
});

const DEMO_FALLBACK_DELAY_MS = 600;

export interface StreamTriageResult {
  readonly text: string;
  readonly demoCache?: DemoCacheMetadata;
}

function shouldUseDemoCache(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) return false;
  if (error.kind === 'network' || error.kind === 'stream' || error.status === 429) {
    return true;
  }

  return /quota|rate[ -]?limit|too many requests|resource exhausted/i.test(
    `${error.code ?? ''} ${error.message}`,
  );
}

function delayForDemoCache(
  signal: AbortSignal | undefined,
  metadata: ApiRequestMetadata,
): Promise<void> {
  if (signal?.aborted) return Promise.reject(abortError(metadata));

  return new Promise<void>((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      if (signal?.aborted) reject(abortError(metadata));
      else resolve();
    }, DEMO_FALLBACK_DELAY_MS);

    const onAbort = (): void => {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onAbort);
      reject(abortError(metadata));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function resolveWithDemoCache<T>(
  signal: AbortSignal | undefined,
  metadata: ApiRequestMetadata,
  createFallback: () => T,
): Promise<T> {
  await delayForDemoCache(signal, metadata);
  if (signal?.aborted) throw abortError(metadata);
  return createFallback();
}

function toLocalIncomeBracket(annualIncome: number): IncomeBracketOption {
  if (annualIncome < 100_000) return '<1L';
  if (annualIncome < 250_000) return '1L-2.5L';
  if (annualIncome < 500_000) return '2.5L-5L';
  return '5L+';
}

function toLocalRegion(region: string): string {
  const normalized = region.trim().toLowerCase();
  if (normalized === 'all-india' || normalized === 'all india') return 'All India';
  if (normalized === 'karnataka') return 'Karnataka';
  return region;
}

function toLocalProfile(request: SchemeMatchRequest): TriageProfile {
  const gender: GenderOption = request.gender.toLowerCase() as GenderOption;
  return {
    region: toLocalRegion(request.region),
    gender,
    age: request.age,
    conditionalAttributes: {
      isStudent: request.isStudent,
      isMarried: request.maritalStatus === 'Married',
      ...(request.educationLevel ? { educationLevel: request.educationLevel } : {}),
    },
    annualIncome: toLocalIncomeBracket(request.annualIncome),
  };
}

function buildDemoMatchResponse(request: SchemeMatchRequest): SchemeMatchResponse {
  const localMatches = matchSchemesLocal(toLocalProfile(request));
  const schemes: MatchedScheme[] = localMatches.flatMap((scheme) => {
    // The API contract requires a closing date. Ongoing demo entries have no
    // date and therefore cannot be represented faithfully in this response.
    if (scheme.deadlineDate === 'Ongoing' || scheme.daysRemaining === null) return [];

    return [{
      id: scheme.id,
      title: scheme.name.en,
      titleKn: scheme.name.kn,
      titleHi: scheme.name.hi,
      authority: scheme.authority,
      region: scheme.state,
      benefitSummary: scheme.benefitDisplay.en,
      benefitValueNumeric: scheme.benefitAmount,
      deadlineDate: scheme.deadlineDate,
      daysRemaining: scheme.daysRemaining,
      urgencyTier:
        scheme.daysRemaining < 7
          ? 'critical'
          : scheme.daysRemaining < 30
            ? 'upcoming'
            : 'standard',
      requiredDocuments: scheme.documents.map((document) => document.en),
      applyUrl: scheme.officialUrl,
    }];
  });

  return {
    matchedCount: schemes.length,
    totalEstimatedBenefit: schemes.reduce((total, scheme) => total + scheme.benefitValueNumeric, 0),
    schemes,
    demoCache: DEMO_CACHE_METADATA,
  };
}

interface DemoAlertScheme {
  readonly id: string;
  readonly title: string;
  readonly deadlineDate: string;
  readonly documents: readonly string[];
}

function findDemoAlertScheme(schemeId: string): DemoAlertScheme | undefined {
  const catalogScheme = SCHEMES_CATALOG.find((scheme) => scheme.id === schemeId);
  if (catalogScheme) {
    return {
      id: catalogScheme.id,
      title: catalogScheme.name.en,
      deadlineDate: catalogScheme.deadlineDate,
      documents: catalogScheme.documents.map((document) => document.en),
    };
  }

  for (const sample of DEMO_SAMPLES) {
    const match = sample.verifiedMatches.find((scheme) => scheme.schemeId === schemeId);
    if (match) {
      return {
        id: match.schemeId,
        title: match.title,
        deadlineDate: match.deadline,
        documents: match.documents,
      };
    }
  }

  return undefined;
}

function scheduledReminderDate(deadlineDate: string): string {
  const reminder = deadlineDate === 'Ongoing'
    ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    : new Date(`${deadlineDate}T12:00:00.000Z`);
  if (deadlineDate !== 'Ongoing') reminder.setUTCDate(reminder.getUTCDate() - 3);
  return reminder.toISOString().slice(0, 10);
}

function buildDemoAlertResponse(request: WhatsAppAlertRequest): WhatsAppAlertResponse | null {
  const scheme = findDemoAlertScheme(request.schemeId);
  if (!scheme) return null;

  const documentSummary = scheme.documents.length > 0
    ? ` Keep ready: ${scheme.documents.join(', ')}.`
    : '';
  const closes = scheme.deadlineDate === 'Ongoing'
    ? 'is ongoing'
    : `closes on ${scheme.deadlineDate}`;

  return {
    alertId: `demo-alert-${scheme.id}`,
    status: 'queued',
    whatsappPreviewMessage: `SchemePulse Reminder: ${scheme.title} ${closes}.${documentSummary}`,
    scheduledReminderDate: scheduledReminderDate(scheme.deadlineDate),
    demoCache: DEMO_CACHE_METADATA,
  };
}

function buildDemoStreamText(request: StreamTriageRequest): string {
  const localGender: GenderOption = request.gender.toLowerCase() as GenderOption;
  const localRegion = toLocalRegion(request.region);
  const localMatches = matchSchemesLocal({
    region: localRegion,
    gender: localGender,
    age: 22,
    conditionalAttributes: { isStudent: false, isMarried: false },
    annualIncome: '2.5L-5L',
    language:
      request.language === 'Kannada'
        ? 'kn'
        : request.language === 'Hindi'
          ? 'hi'
          : 'en',
  }).slice(0, 3);

  const names = localMatches.map((scheme) => scheme.name[
    request.language === 'Kannada' ? 'kn' : request.language === 'Hindi' ? 'hi' : 'en'
  ]);
  const examples = names.length > 0 ? names.join(', ') : 'the local scheme catalog';

  if (request.language === 'Kannada') {
    return `ಡೆಮೋ ಕ್ಯಾಶ್ ಮೋಡ್: ${localRegion} ಪ್ರದೇಶದ ಸ್ಥಳೀಯ ಯೋಜನೆಗಳ ಉದಾಹರಣೆಗಳು: ${examples}. ಅರ್ಹತೆಯನ್ನು ಖಚಿತಪಡಿಸಲು ಮುಂದಿನ ಹಂತಗಳಲ್ಲಿ ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.`;
  }
  if (request.language === 'Hindi') {
    return `डेमो कैश मोड: ${localRegion} क्षेत्र की स्थानीय योजनाओं के उदाहरण: ${examples}। पात्रता की पुष्टि के लिए अगले चरणों में अपनी जानकारी पूरी करें।`;
  }
  return `Demo Cache Mode: Local scheme examples for ${localRegion}: ${examples}. Complete the next steps to confirm eligibility.`;
}

/** Streams live triage and uses the realistic local catalog for network/quota failures. */
export async function streamTriage(
  request: StreamTriageRequest,
  options: StreamRequestOptions = {},
): Promise<StreamTriageResult> {
  try {
    const text = await streamTriageLive(request, options);
    return { text };
  } catch (error: unknown) {
    if (!shouldUseDemoCache(error) || options.signal?.aborted) throw error;
    const text = buildDemoStreamText(request);
    return resolveWithDemoCache(
      options.signal,
      { method: 'POST', endpoint: '/api/stream' },
      () => {
        try {
          options.onToken?.(text);
        } catch {
          throw streamFailure(
            { method: 'POST', endpoint: '/api/stream' },
            'The demo response could not be processed.',
          );
        }
        return { text, demoCache: DEMO_CACHE_METADATA };
      },
    );
  }
}
