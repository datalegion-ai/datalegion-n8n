import type {
	IDataObject,
	IExecuteFunctions,
	IN8nHttpFullResponse,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

/** The production API's base URL. */
const API_URL = 'https://api.datalegion.ai';

type ErrorBody = { detail?: unknown; error?: string; message?: string };

/**
 * The message to show for an error response, from the API's `{error, message}` body or
 * FastAPI's `{detail}` (a string, an `{error, message}` object, or a list of validation
 * problems with `msg`).
 */
export const errorMessage = (status: number, body: unknown): string => {
	if (typeof body === 'string') {
		// A plain-text body (a proxy or gateway in between, not the API) is the only explanation there is.
		const text = body.trim();
		return text && !text.startsWith('{') && !text.startsWith('<')
			? `HTTP ${status}: ${text.slice(0, 300)}`
			: `Data Legion returned HTTP ${status}.`;
	}
	const { detail, message } = (body ?? {}) as ErrorBody;
	if (message) {
		return message;
	}
	if (typeof detail === 'string') {
		return detail;
	}
	if (Array.isArray(detail)) {
		return detail
			.map((d: { msg?: string }) => d.msg)
			.filter(Boolean)
			.join('; ');
	}
	if (detail && typeof detail === 'object' && 'message' in detail) {
		return String((detail as { message: unknown }).message);
	}
	return `Data Legion returned HTTP ${status}.`;
};

// What the user can do about each status the node can get back (search's 408 can't happen: the
// node doesn't search). Every 5xx shares SERVER_HINT.
const HINTS: Record<number, string> = {
	400: 'Check the values mapped into this node; the message names the field the API rejected.',
	401: 'Check the API key in the Data Legion credential.',
	402: 'The account is out of credits for this endpoint, or they expired. Running the workflow again works once it has more.',
	403: 'This API key is not allowed to call this endpoint. Check its scopes in the Data Legion dashboard.',
	422: 'Check the values mapped into this node; the message names the field the API rejected.',
	429: 'Rate limited. Turn on Retry On Fail in the node settings, or slow the workflow down.',
};
const SERVER_HINT =
	'A temporary Data Legion error. Run the workflow again, or turn on Retry On Fail in the node settings.';

/**
 * POST `body` to `path` with the node's credential and return the full response.
 *
 * @param allowStatus - error statuses returned to the caller instead of thrown (enrich
 *   passes 404, "no match")
 * @throws NodeApiError for any other status of 400 or above, with the API's message and a hint
 */
export async function post(
	this: IExecuteFunctions,
	path: string,
	body: IDataObject,
	itemIndex: number,
	allowStatus: number[] = [],
): Promise<IN8nHttpFullResponse> {
	const response = (await this.helpers.httpRequestWithAuthentication.call(this, 'dataLegionApi', {
		method: 'POST',
		url: `${API_URL}${path}`,
		body,
		json: true,
		ignoreHttpStatusErrors: true,
		returnFullResponse: true,
	})) as IN8nHttpFullResponse;
	const status = response.statusCode;
	if (status >= 400 && !allowStatus.includes(status)) {
		const message = errorMessage(status, response.body);
		throw new NodeApiError(this.getNode(), (response.body ?? {}) as JsonObject, {
			message,
			description: HINTS[status] ?? (status >= 500 ? SERVER_HINT : undefined),
			httpCode: String(status),
			itemIndex,
		});
	}
	return response;
}

/**
 * The non-empty values among `keys`, numbers as text and strings trimmed: a blank optional
 * field would otherwise count as an identifier.
 */
export const compact = (values: IDataObject, keys: readonly string[]): IDataObject =>
	Object.fromEntries(
		keys
			// A number mapped from a sheet (an NPI, a LinkedIn ID) goes as text: the API reads identifiers as strings.
			.map((key) => {
				const value = values[key];
				return [
					key,
					typeof value === 'number'
						? String(value)
						: typeof value === 'string'
							? value.trim()
							: value,
				];
			})
			.filter(([, value]) => value !== undefined && value !== null && value !== ''),
	);
