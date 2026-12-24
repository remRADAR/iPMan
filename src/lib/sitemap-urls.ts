import { getAllServerChannels } from "@/lib/server-channels";
import { getChannelSlug } from "@/lib/seo";

export const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ?? "";

/**
 * Builds public URLs only when the deployment host is configured.
 * This avoids publishing canonical URLs for an upstream domain.
 */
export async function getSitemapUrls(): Promise<string[]> {
  if (!BASE_URL) return [];

  const allChannels = await getAllServerChannels();
  const staticPages = [BASE_URL, `${BASE_URL}/terms`, `${BASE_URL}/privacy`];
  const channelPages = allChannels.map(
    (channel) => `${BASE_URL}/watch/${getChannelSlug(channel)}/`
  );

  return [...staticPages, ...channelPages];
}
