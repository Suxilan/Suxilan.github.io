import { promises as dns } from 'node:dns';
import { get, Agent } from 'node:https';
import { BlockList, isIP } from 'node:net';
const blocked = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.168.0.0', 16],
  ['100.64.0.0', 10],
  ['192.0.0.0', 24],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const)
  blocked.addSubnet(address, prefix, 'ipv4');
export function publicAddress(address: string) {
  return isIP(address) === 4 && !blocked.check(address, 'ipv4');
}
/** IPv4-only, DNS-pinned HTTPS downloads; redirects are independently validated. */
export async function fetchExternalImage(input: string, redirects = 0): Promise<Buffer> {
  const url = new URL(input);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    (url.port && url.port !== '443') ||
    redirects > 3
  )
    throw new Error('Only public HTTPS image URLs are allowed.');
  // Only the fixed Google thumbnail host may use the local system proxy.
  // Other hosts (including redirect destinations) retain DNS pinning.
  const proxy = process.env.HTTPS_PROXY;
  const useProxy =
    url.hostname === 'encrypted-tbn1.gstatic.com' &&
    proxy &&
    /^http:\/\/127\.0\.0\.1:\d+\/?$/.test(proxy);
  const addresses = await dns.lookup(url.hostname, { all: true, family: 4 });
  if (!addresses.length || addresses.some((entry) => !publicAddress(entry.address)))
    throw new Error('Private network destinations are not allowed.');
  return new Promise((resolve, reject) => {
    const request = get(
      url,
      {
        lookup: (_host, _opts, callback) => callback(null, addresses[0].address, 4),
        agent: useProxy
          ? new Agent({ ...{ proxyEnv: { HTTPS_PROXY: proxy } }, keepAlive: false })
          : false,
        signal: AbortSignal.timeout(15000),
        family: 4,
      },
      (response) => {
        if (
          [301, 302, 303, 307, 308].includes(response.statusCode || 0) &&
          response.headers.location
        ) {
          response.resume();
          fetchExternalImage(new URL(response.headers.location, url).href, redirects + 1).then(
            resolve,
            reject,
          );
          return;
        }
        if (
          response.statusCode !== 200 ||
          !response.headers['content-type']?.startsWith('image/')
        ) {
          response.resume();
          reject(new Error('The URL did not return an image.'));
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > 30 * 1024 * 1024) {
            request.destroy(new Error('Image exceeds 30 MB.'));
            return;
          }
          chunks.push(chunk);
        });
        response.on('error', reject);
        response.on('end', () => resolve(Buffer.concat(chunks)));
      },
    );
    request.setTimeout(15000, () =>
      request.destroy(new Error('External image request timed out.')),
    );
    request.on('error', reject);
  });
}
