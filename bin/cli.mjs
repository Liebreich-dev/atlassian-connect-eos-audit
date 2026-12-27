#!/usr/bin/env node
/**
 * atlassian-connect-eos-audit — Zero-dependency offline CLI for Atlassian Admins & Solution Partners.
 * Audits Jira/Confluence UPM JSON, CSV, or plain text app lists against 39 live-verified
 * unmigrated paid Atlassian Connect Cloud apps ahead of January 31, 2027 End of Support.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'connect_eos_db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

const args = process.argv.slice(2);
let inputPath = '';
let format = 'table';
let seatTier = '500';
let useSample = false;
let listAll = false;

for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a === '--input' || a === '-i') inputPath = args[++i] || '';
  else if (a === '--format' || a === '-f') format = (args[++i] || 'table').toLowerCase();
  else if (a === '--seats' || a === '-s') seatTier = args[++i] === '100' ? '100' : '500';
  else if (a === '--sample') useSample = true;
  else if (a === '--list-all') listAll = true;
  else if (a === '--help' || a === '-h') {
    console.log(`atlassian-connect-eos-audit v1.0.0 (Verified Marketplace Snapshot: ${db.verifiedUtc})

Usage:
  npx github:Liebreich-dev/atlassian-connect-eos-audit --input installed-apps.json [--seats 100|500] [--format table|markdown|json|csv]
  npx github:Liebreich-dev/atlassian-connect-eos-audit --sample [--format markdown]
  npx github:Liebreich-dev/atlassian-connect-eos-audit --list-all

How to export your installed apps from Jira/Confluence Cloud:
  Save JSON from https://<your-site>.atlassian.net/rest/plugins/1.0/
  or pass a plain text / CSV file containing one app key or name per line.

Browser UI + instant CISO Risk PDF (zero upload):
  https://liebreichsoftware.com/atlassian-connect-eos-audit/
`);
    process.exit(0);
  }
}

function parseTokens(raw) {
  const trimmed = raw.trim();
  const tokens = new Set();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.plugins)
          ? parsed.plugins
          : Array.isArray(parsed.apps)
            ? parsed.apps
            : [];
      for (const item of list) {
        if (typeof item === 'string') tokens.add(item.trim());
        else if (item && typeof item === 'object') {
          if (item.key) tokens.add(String(item.key).trim());
          if (item.appKey) tokens.add(String(item.appKey).trim());
          if (item.name) tokens.add(String(item.name).trim());
        }
      }
      if (tokens.size > 0) return Array.from(tokens);
    } catch {
      // fall through
    }
  }
  for (const line of trimmed.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) continue;
    for (const part of clean.split(/[,;\t]/)) {
      const p = part.replace(/^["']|["']$/g, '').trim();
      if (p.length >= 3) tokens.add(p);
    }
    if (clean.length >= 3) tokens.add(clean);
  }
  return Array.from(tokens);
}

let matched = [];
let scannedCount = 0;

if (listAll) {
  matched = db.apps;
  scannedCount = db.apps.length;
} else {
  let raw = '';
  if (useSample) {
    raw = [
      'pro.behave.hosted',
      'com.methoda.plugins.rtl-for-confluence',
      'simplepdfexport.jira.sourcesprout',
      'electronic-signing-cc',
      'biz.epicreport.epicreports',
    ].join('\n');
  } else if (inputPath) {
    raw = fs.readFileSync(inputPath, 'utf8');
  } else if (!process.stdin.isTTY) {
    raw = fs.readFileSync(0, 'utf8');
  } else {
    console.error('Error: pass --input <file>, --sample, --list-all, or pipe stdin. Run with --help for usage.');
    process.exit(2);
  }

  const tokens = parseTokens(raw);
  scannedCount = tokens.length;
  const lower = tokens.map((t) => t.toLowerCase());
  matched = db.apps.filter((app) => {
    const k = app.key.toLowerCase();
    const n = app.name.toLowerCase();
    const shortN = n.split(':')[0].split('(')[0].trim();
    return lower.some(
      (tok) =>
        tok === k ||
        tok.includes(k) ||
        (tok.length >= 6 && (n.includes(tok) || (shortN.length >= 6 && tok.includes(shortN)))),
    );
  });
}

const priceKey = seatTier === '100' ? 'priceAnnual100Usd' : 'priceAnnual500Usd';
const exposureUsd = matched.reduce((sum, a) => sum + (Number(a[priceKey]) || 0), 0);

if (format === 'json') {
  console.log(
    JSON.stringify(
      {
        eosDate: db.eosDate,
        verifiedUtc: db.verifiedUtc,
        scannedEntries: scannedCount,
        matchedConnectApps: matched.length,
        estimatedAnnualExposureUsd: exposureUsd,
        seatTier: Number(seatTier),
        matches: matched,
        webAuditAndPdfUrl: 'https://liebreichsoftware.com/atlassian-connect-eos-audit/',
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

if (format === 'csv') {
  const esc = (v) => {
    let s = String(v ?? '').replace(/\r?\n/g, ' ');
    if (/^[=+\-@\t]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  console.log('App Key,App Name,Host,Last Release,Risk,Est Annual USD,Recommended Forge Path');
  for (const a of matched) {
    console.log(
      [
        a.key,
        a.name,
        (a.hosts || []).join('/'),
        a.lastReleaseDate || '',
        a.riskLabel,
        a[priceKey] ?? '',
        a.replacement ? a.replacement.name : 'Priority Zero-Egress Forge Assessment',
      ]
        .map(esc)
        .join(','),
    );
  }
  process.exit(0);
}

if (format === 'markdown') {
  console.log(`# Atlassian Connect EOS (Jan 31, 2027) Risk Report\n`);
  console.log(`- **Scanned entries:** ${scannedCount} | **Unmigrated Connect matches:** ${matched.length} | **Est. Annual Exposure (${seatTier}u):** $${exposureUsd.toLocaleString('en-US')}/yr`);
  console.log(`- **Dataset verified:** ${db.verifiedUtc} | **Zero-upload PDF UI:** https://liebreichsoftware.com/atlassian-connect-eos-audit/\n`);
  console.log('| App Key | App Name | Host | Last Release | Risk | Est. Fee | Forge Replacement |');
  console.log('|---|---|---|---|---|---:|---|');
  for (const a of matched) {
    const fee = a[priceKey] ? `$${Number(a[priceKey]).toLocaleString('en-US')}` : 'N/A';
    const rep = a.replacement ? a.replacement.name : 'Priority Forge Assessment';
    console.log(`| \`${a.key}\` | ${a.name} | ${(a.hosts || []).join('/')} | ${a.lastReleaseDate || 'N/A'} | ${a.riskLabel} | ${fee} | ${rep} |`);
  }
  process.exit(0);
}

// Default concise terminal table
console.log(`\nAtlassian Connect EOS (Jan 31, 2027) Local Audit — ${matched.length} unmigrated Connect app(s) matched (scanned ${scannedCount} entries)`);
console.log(`Estimated annual license exposure (${seatTier}u tier): $${exposureUsd.toLocaleString('en-US')}/yr\n`);
for (const a of matched) {
  const fee = a[priceKey] ? `$${Number(a[priceKey]).toLocaleString('en-US')}/yr` : 'N/A';
  const rep = a.replacement ? a.replacement.name : 'Priority Zero-Egress Forge Assessment';
  console.log(`  [${a.riskLabel}] ${a.name} (${a.key})`);
  console.log(`      Host: ${(a.hosts || []).join('/')} | Installs: ${a.installs} | Last Release: ${a.lastReleaseDate || 'N/A'} | Est. Fee: ${fee}`);
  console.log(`      Forge Path: ${rep}\n`);
}
console.log('Generate a board-ready CISO Risk PDF (100% browser-local, 0 upload): https://liebreichsoftware.com/atlassian-connect-eos-audit/');
