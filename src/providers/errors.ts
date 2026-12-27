export function friendlyError(
	err: unknown,
	provider: string,
	model: string,
): string {
	const message = err instanceof Error ? err.message : String(err);
	const status = (err as { status?: number }).status;

	if (status === 401 || status === 403 || /API key not valid/i.test(message))
		return `${provider} rejected the API key.`;
	if (status === 429)
		return `${provider} rate limit or quota reached for ${model}.`;
	if (status === 404) return `${provider} does not know the model "${model}".`;
	if (status && status >= 500)
		return `${provider} server error (${status}). Try again.`;
	return message.slice(0, 300);
}
