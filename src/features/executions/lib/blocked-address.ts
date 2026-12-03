import { BlockList, isIPv4 } from "node:net";

// Private, loopback, link-local (cloud metadata lives at 169.254.169.254),
// shared, benchmarking, multicast and reserved ranges. On IPv6, ::/96 covers
// the unspecified address, loopback and IPv4-compatible addresses, and
// 64:ff9b::/96 (NAT64), 2001::/32 (Teredo) and 2002::/16 (6to4) embed an IPv4
// address; 100::/64 and 2001:db8::/32 are discard and documentation ranges.
const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 96],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001::", 32],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  blocked.addSubnet(network, prefix, "ipv6");
}

// BlockList also matches IPv4-mapped IPv6 addresses (::ffff:127.0.0.1)
// against the IPv4 rules.
export const isBlockedAddress = (ip: string): boolean =>
  blocked.check(ip, isIPv4(ip) ? "ipv4" : "ipv6");
