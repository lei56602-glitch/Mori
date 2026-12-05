// Shared retry policy for scraper endpoints. Content errors must not trigger server failover.
export function isRetryableScrapeFailure(resultOrError) {
  const status = Number(
    resultOrError?.statusCode ??
    resultOrError?.httpStatus ??
    resultOrError?.response?.status ??
    resultOrError?.status ??
    0
  );
  const message = String(
    resultOrError?.message || resultOrError?.error || resultOrError || ""
  ).toLowerCase();

  // Explicit transport/server statuses take precedence over ambiguous response text.
  if ([408, 425, 429].includes(status) || status >= 500) return true;
  // Definitive client/content failures must not trigger endpoint failover.
  if ([400, 401, 404, 410, 422].includes(status)) return false;
  if (/invalid url|invalid link format|invalid link syntax|not supported|private|deleted|not found|no (video|media|download|playable)|must be a valid|login required|age restricted|requires? (an? )?login/.test(message)) {
    return false;
  }
  if (status === 403) {
    return /forbidden|access denied|blocked|cloudflare|captcha|temporarily/.test(message);
  }

  return /network|timeout|timed out|aborterror|connection (?:reset|refused|lost|closed)|fetch failed|failed to fetch|request failed|server error|bad gateway|gateway timeout|service unavailable|temporarily unavailable|rate.?limit|blocked|html error page|invalid response format|econnreset|econnrefused|enotfound|socket hang up/.test(message);
}

export async function scrapeWithServerFallback(setSource, scrape, url, primary, backup) {
  let firstResult;
  try {
    await setSource(primary);
    firstResult = await scrape(url);
  } catch (error) {
    firstResult = {
      status: false,
      statusCode: error?.statusCode || error?.status,
      message: error?.message || "Primary scraper failed."
    };
    if (!isRetryableScrapeFailure(error)) return firstResult;
  }

  if (firstResult?.status) return firstResult;
  if (!isRetryableScrapeFailure(firstResult)) {
    return firstResult || { status: false, message: "Scraper returned no result." };
  }

  try {
    await setSource(backup);
    const backupResult = await scrape(url);
    return backupResult || firstResult || { status: false, message: "All scraper servers failed." };
  } catch (error) {
    return {
      status: false,
      statusCode: error?.statusCode || error?.status,
      message: error?.message || firstResult?.message || "All scraper servers failed."
    };
  }
}
