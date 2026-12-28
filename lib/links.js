'use strict';

/*
 * EDIT YOUR LINKS HERE
 * --------------------
 * Change the links below. They become the two buttons in the
 * "Download your game here" bar of the app.
 *
 * label = the text on the button
 * url   = the site that opens in the browser (must start with http:// or https://)
 *
 * After you change this file, start the app again (or build a new installer).
 */
const LINKS = [
  { label: 'Steam', url: 'https://store.steampowered.com/?l=english' },
  { label: 'Epic Games Store', url: 'https://store.epicgames.com/' },
];

/** Keep only links that have a valid http(s) web address. */
function cleanLinks(list) {
  const out = [];
  for (const item of Array.isArray(list) ? list : []) {
    if (!item || typeof item.url !== 'string') continue;
    let parsed;
    try {
      parsed = new URL(item.url);
    } catch {
      continue;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
    const label =
      typeof item.label === 'string' && item.label.trim() ? item.label.trim() : parsed.hostname;
    out.push({ label, url: parsed.href });
  }
  return out;
}

/** The links the app shows. */
function getLinks() {
  return cleanLinks(LINKS);
}

/** True when the address is one of the links in this file. */
function isAllowedLink(url) {
  const target = String(url);
  return getLinks().some((link) => link.url === target);
}

module.exports = { LINKS, cleanLinks, getLinks, isAllowedLink };
