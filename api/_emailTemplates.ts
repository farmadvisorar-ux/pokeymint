/**
 * PokéMint Email Templates — lifecycle, follow-up, receipt & twice-weekly newsletter.
 * Pure functions: every template returns { subject, html, text }.
 * Dark obsidian + mint-lime brand style, table-free inline CSS (renders in Gmail/Outlook/Apple Mail).
 */

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

export interface TemplateUser {
  username: string;
  email: string;
  coins: number;
  packsOpened: number;
  vaultCardCount: number;
  totalDepositedUsd: number;
  hasClaimedFreePack: boolean;
}

export interface TemplateContext {
  siteUrl: string;
  unsubscribeUrl?: string;
  solPriceUsd?: number;
  now?: Date;
}

export function buildUnsubscribeUrl(
  siteUrl: string,
  userId: string,
  prefsToken: string,
  action: 'unsubscribe' | 'resubscribe' = 'unsubscribe'
): string {
  const base = siteUrl.replace(/\/$/, '');
  return `${base}/api/email-prefs?uid=${encodeURIComponent(userId)}&token=${encodeURIComponent(
    prefsToken
  )}&action=${action}`;
}

export function buildMarketingHeaders(unsubscribeUrl?: string): Record<string, string> | undefined {
  if (!unsubscribeUrl) return undefined;
  return {
    'List-Unsubscribe': `<${unsubscribeUrl}>, <mailto:support@pokeymint.com?subject=Unsubscribe>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  };
}

// ---------------------------------------------------------------------------
// Static brand data (kept in sync with the live pack catalog)
// ---------------------------------------------------------------------------

interface FeaturedPack {
  id: string;
  name: string;
  price: string;
  image: string;
  blurb: string;
  chase: { name: string; img: string }[];
}

const CARD = (path: string) => `https://images.pokemontcg.io/${path}_hires.png`;

const CHASE = {
  moonbreon: { name: 'Umbreon VMAX Alt Art', img: CARD('swsh7/215') },
  baseZard: { name: 'Base Set Charizard', img: CARD('base1/4') },
  shiningZard: { name: 'Shining Charizard', img: CARD('neo4/107') },
  goldStarRay: { name: 'Rayquaza Gold Star', img: CARD('ex8/107') },
  zard151: { name: 'Charizard ex SIR (151)', img: CARD('sv3pt5/199') },
  giratina: { name: 'Giratina V Alt Art', img: CARD('swsh11/186') },
  magikarp: { name: 'Magikarp Illustration Rare', img: CARD('sv2/203') },
};

export const FEATURED_PACKS: FeaturedPack[] = [
  {
    id: 'sovereign-750k-pack',
    name: 'The $750,000 Sovereign Vault Pack',
    price: '$750,000',
    image: '/packs/pack-750k-sovereign.jpg',
    blurb: 'The crown jewel of PokéMint — a museum-grade grail pool built for the biggest rip on the internet.',
    chase: [CHASE.baseZard, CHASE.shiningZard, CHASE.goldStarRay],
  },
  {
    id: 'pack-100-moonbreon',
    name: 'Evolving Skies: Moonbreon Reserve',
    price: '$100',
    image: '/packs/pack-100-moonbreon.jpg',
    blurb: 'The modern collector holy grail. Every rip is a shot at the legendary Moonbreon.',
    chase: [CHASE.moonbreon, CHASE.giratina, CHASE.zard151],
  },
  {
    id: 'pack-25k-shadowless',
    name: 'Shadowless 1999 Holy Grail',
    price: '$25,000',
    image: '/packs/pack-25k-shadowless.jpg',
    blurb: 'Pure 1999 nostalgia. The vault where vintage Charizard legends live.',
    chase: [CHASE.baseZard, CHASE.shiningZard, CHASE.goldStarRay],
  },
  {
    id: 'pack-500-goldstar',
    name: 'Gold Star & EX Legendary Vault',
    price: '$500',
    image: '/packs/pack-500-goldstar.jpg',
    blurb: 'Gold Stars are the rarest pulls of the EX era — this vault is stacked with them.',
    chase: [CHASE.goldStarRay, CHASE.shiningZard, CHASE.moonbreon],
  },
  {
    id: 'pack-151',
    name: 'Scarlet & Violet: 151',
    price: '$15',
    image: '/packs/pack-sv151-kanto.jpg',
    blurb: 'The original 151 Kanto legends, starting at just $15 a rip.',
    chase: [CHASE.zard151, CHASE.magikarp, CHASE.giratina],
  },
  {
    id: 'pack-10k-shining',
    name: 'Neo Destiny Shining Vault',
    price: '$10,000',
    image: '/packs/pack-10k-shining.jpg',
    blurb: 'Shining Pokémon are pure 2002 magic. High-roller odds, legendary art.',
    chase: [CHASE.shiningZard, CHASE.baseZard, CHASE.goldStarRay],
  },
  {
    id: 'pack-2500-supernova',
    name: 'Supernova Whale Pack',
    price: '$2,500',
    image: '/packs/pack-2500-supernova.jpg',
    blurb: 'Built for whales who want serious grail density without going all the way to Sovereign.',
    chase: [CHASE.moonbreon, CHASE.shiningZard, CHASE.zard151],
  },
  {
    id: 'pack-lost-origin',
    name: 'Lost Origin: Netherworld',
    price: '$17.50',
    image: '/packs/pack-lost-origin-void.jpg',
    blurb: 'Plunge into the Lost Zone — Giratina alt art is the chase.',
    chase: [CHASE.giratina, CHASE.moonbreon, CHASE.magikarp],
  },
  {
    id: 'pack-250k-obsidian',
    name: '$250,000 Billionaire Black-Label Vault',
    price: '$250,000',
    image: '/packs/pack-250k-obsidian.jpg',
    blurb: 'BGS 10 Black Label icons and presentation-grade WOTC museum slabs.',
    chase: [CHASE.baseZard, CHASE.goldStarRay, CHASE.shiningZard],
  },
  {
    id: 'pack-100k-apex',
    name: '$100,000 Apex CoroCoro Reserve',
    price: '$100,000',
    image: '/packs/pack-100k-apex.jpg',
    blurb: 'Trophy-grade Japanese exclusives and high-tier Gold Star pulls.',
    chase: [CHASE.shiningZard, CHASE.goldStarRay, CHASE.moonbreon],
  },
  {
    id: 'pack-hidden-fates',
    name: 'Hidden Fates: Shiny Vault',
    price: '$50',
    image: '/packs/pack-hidden-fates-shiny.jpg',
    blurb: 'Sun & Moon fan favorite — Shiny Charizard GX and Shiny Umbreon GX live inside.',
    chase: [CHASE.zard151, CHASE.moonbreon, CHASE.giratina],
  },
  {
    id: 'pack-paldea-evolved',
    name: 'Paldea Evolved: Treasures',
    price: '$16.50',
    image: '/packs/pack-standard-obsidian.jpg',
    blurb: 'The Magikarp Illustration Rare everyone hunts — starting under $17.',
    chase: [CHASE.magikarp, CHASE.zard151, CHASE.giratina],
  },
];

const BONUS_LADDER = [
  { usd: '$50', bonus: '+5%' },
  { usd: '$100', bonus: '+10%' },
  { usd: '$250', bonus: '+14%' },
  { usd: '$500', bonus: '+20%' },
  { usd: '$1,000', bonus: '+25%' },
  { usd: '$2,000', bonus: '+30%' },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function link(ctx: TemplateContext, path: string, campaign: string, medium = 'email'): string {
  const base = ctx.siteUrl.replace(/\/$/, '');
  const sep = path.includes('?') ? '&' : '?';
  return `${base}${path}${sep}utm_source=pokemint_email&utm_medium=${medium}&utm_campaign=${campaign}`;
}

function asset(ctx: TemplateContext, path: string): string {
  return `${ctx.siteUrl.replace(/\/$/, '')}${path}`;
}

function fmtCoins(n: number): string {
  return Math.max(0, Math.round(n || 0)).toLocaleString('en-US');
}

function fmtUsd(n: number): string {
  return `$${(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function weekIndex(d: Date = new Date()): number {
  return Math.floor(d.getTime() / (7 * 24 * 60 * 60 * 1000));
}

function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:#CCFF00;color:#05060A;font-weight:900;text-decoration:none;padding:14px 30px;border-radius:12px;font-size:14px;text-transform:uppercase;letter-spacing:0.8px;">${label}</a>`;
}

function sectionTitle(text: string): string {
  return `<p style="margin:28px 0 10px 0;color:#CCFF00;font-size:11px;font-weight:900;letter-spacing:2px;text-transform:uppercase;">${text}</p>`;
}

function chaseGrid(cards: { name: string; img: string }[]): string {
  const cells = cards
    .map(
      (c) => `
      <td style="width:33%;padding:6px;vertical-align:top;text-align:center;">
        <img src="${c.img}" alt="${escapeHtml(c.name)}" width="150" style="width:100%;max-width:150px;border-radius:8px;display:block;margin:0 auto;border:1px solid #2A2F45;" />
        <p style="margin:8px 0 0 0;color:#CBD5E1;font-size:11px;font-weight:700;">${escapeHtml(c.name)}</p>
      </td>`
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><tr>${cells}</tr></table>`;
}

function statRow(items: { label: string; value: string }[]): string {
  const cells = items
    .map(
      (s) => `
      <td style="padding:12px 6px;text-align:center;background:#0E1018;border:1px solid #1E2232;border-radius:12px;">
        <p style="margin:0;color:#FFFFFF;font-size:18px;font-weight:900;">${s.value}</p>
        <p style="margin:4px 0 0 0;color:#94A3B8;font-size:10px;text-transform:uppercase;letter-spacing:1px;">${s.label}</p>
      </td>`
    )
    .join('<td style="width:8px;"></td>');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:8px 0;"><tr>${cells}</tr></table>`;
}

function bonusTable(): string {
  const cells = BONUS_LADDER.map(
    (b) => `
      <td style="padding:10px 4px;text-align:center;background:#0E1018;border:1px solid #1E2232;">
        <p style="margin:0;color:#FFFFFF;font-size:13px;font-weight:900;">${b.usd}</p>
        <p style="margin:2px 0 0 0;color:#CCFF00;font-size:12px;font-weight:900;">${b.bonus}</p>
      </td>`
  ).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:6px 0;"><tr>${cells}</tr></table>`;
}

function packFeature(ctx: TemplateContext, pack: FeaturedPack, campaign: string): string {
  return `
  <div style="background:#0E1018;border:1px solid #1E2232;border-radius:16px;padding:18px;margin:8px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="width:140px;vertical-align:top;">
        <img src="${asset(ctx, pack.image)}" alt="${escapeHtml(pack.name)}" width="130" style="width:130px;border-radius:12px;display:block;" />
      </td>
      <td style="vertical-align:top;padding-left:14px;">
        <p style="margin:0;color:#94A3B8;font-size:10px;font-weight:900;letter-spacing:1.5px;text-transform:uppercase;">Featured Pack · ${pack.price}</p>
        <p style="margin:6px 0 8px 0;color:#FFFFFF;font-size:18px;font-weight:900;line-height:1.25;">${escapeHtml(pack.name)}</p>
        <p style="margin:0 0 14px 0;color:#CBD5E1;font-size:13px;line-height:1.55;">${escapeHtml(pack.blurb)}</p>
        <a href="${link(ctx, '/', campaign)}" style="color:#CCFF00;font-size:13px;font-weight:900;text-decoration:none;">Explore this pack &rarr;</a>
      </td>
    </tr></table>
  </div>`;
}

function layout(ctx: TemplateContext, opts: { preheader: string; eyebrow: string; body: string; marketing: boolean }): string {
  const postal = process.env.EMAIL_POSTAL_ADDRESS
    ? `<br/>${escapeHtml(process.env.EMAIL_POSTAL_ADDRESS)}`
    : '';
  const unsub =
    opts.marketing && ctx.unsubscribeUrl
      ? `<br/><a href="${ctx.unsubscribeUrl}" style="color:#64748B;text-decoration:underline;">Unsubscribe from PokéMint updates</a>`
      : '';
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="color-scheme" content="dark"/><title>PokéMint</title></head>
<body style="margin:0;padding:0;background:#020306;">
<span style="display:none!important;visibility:hidden;opacity:0;color:transparent;height:0;width:0;overflow:hidden;">${escapeHtml(opts.preheader)}</span>
<div style="background:#020306;padding:24px 12px;">
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#05060A;color:#FFFFFF;max-width:600px;margin:0 auto;border:1px solid #232738;border-radius:22px;overflow:hidden;">
    <div style="padding:22px 26px;border-bottom:1px solid #161A28;background:linear-gradient(135deg,#0B0D16 0%,#05060A 100%);">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td><a href="${link(ctx, '/', 'header')}" style="text-decoration:none;color:#FFFFFF;font-size:22px;font-weight:900;letter-spacing:-0.5px;">POKÉ<span style="color:#CCFF00;">MINT</span></a></td>
        <td style="text-align:right;color:#94A3B8;font-size:10px;font-weight:900;letter-spacing:1.5px;text-transform:uppercase;">${escapeHtml(opts.eyebrow)}</td>
      </tr></table>
    </div>
    <div style="padding:26px;">
      ${opts.body}
    </div>
    <div style="padding:20px 26px;border-top:1px solid #161A28;color:#64748B;font-size:10.5px;line-height:1.6;text-align:center;">
      You're receiving this because you have a PokéMint account. Questions? Reply to this email or write to
      <a href="mailto:support@pokeymint.com" style="color:#94A3B8;">support@pokeymint.com</a>.${unsub}${postal}
      <br/><br/>
      <span style="color:#475569;">PokéMint is an independent digital collectibles platform and is not affiliated with, endorsed by, or sponsored by Nintendo, The Pokémon Company, Creatures Inc., or GAME FREAK. Pack contents are randomized; published odds and Terms apply. Card values are estimates and not guaranteed. Must be 18+.</span>
    </div>
  </div>
</div>
</body></html>`;
}

function textFooter(ctx: TemplateContext, marketing: boolean): string {
  const lines = ['', '—', 'PokéMint · support@pokeymint.com'];
  if (process.env.EMAIL_POSTAL_ADDRESS) lines.push(process.env.EMAIL_POSTAL_ADDRESS);
  if (marketing && ctx.unsubscribeUrl) lines.push(`Unsubscribe: ${ctx.unsubscribeUrl}`);
  lines.push(
    'PokéMint is not affiliated with Nintendo, The Pokémon Company, Creatures Inc., or GAME FREAK. Pack contents are randomized; Terms apply. 18+.'
  );
  return lines.join('\n');
}

function greeting(user: TemplateUser): string {
  return `<p style="margin:0 0 6px 0;color:#94A3B8;font-size:13px;">Hey ${escapeHtml(user.username)},</p>`;
}

function headline(text: string): string {
  return `<h1 style="margin:0 0 14px 0;color:#FFFFFF;font-size:28px;font-weight:900;line-height:1.15;letter-spacing:-0.5px;">${text}</h1>`;
}

function para(text: string): string {
  return `<p style="margin:0 0 14px 0;color:#CBD5E1;font-size:14.5px;line-height:1.65;">${text}</p>`;
}

function heroImage(ctx: TemplateContext, path: string, alt: string, href: string): string {
  return `<a href="${href}" style="display:block;margin:4px 0 20px 0;"><img src="${asset(ctx, path)}" alt="${escapeHtml(alt)}" width="548" style="width:100%;max-width:548px;border-radius:16px;display:block;border:1px solid #232738;" /></a>`;
}

function solLine(ctx: TemplateContext): string {
  if (!ctx.solPriceUsd) return '';
  return `<p style="margin:10px 0 0 0;color:#94A3B8;font-size:12px;">Live SOL price right now: <strong style="color:#FFFFFF;">${fmtUsd(ctx.solPriceUsd)}</strong></p>`;
}

// ---------------------------------------------------------------------------
// LIFECYCLE / FOLLOW-UP TEMPLATES
// ---------------------------------------------------------------------------

export function welcomeEmail(user: TemplateUser, ctx: TemplateContext): EmailContent {
  const cta = link(ctx, '/', 'welcome');
  const body = `
    ${greeting(user)}
    ${headline('Welcome to the home of the <span style="color:#CCFF00;">$750,000 pack</span>.')}
    ${heroImage(ctx, '/packs/enterprise-hero-showcase.jpg', 'The $750,000 Sovereign Vault Pack', cta)}
    ${para('Your PokéMint account is live and a <strong style="color:#FFFFFF;">Free Welcome Pack</strong> is sitting in your account, sealed and ready to rip. Here is how to get started:')}
    ${statRow([
      { label: 'Step 1', value: '🎁 Rip free pack' },
      { label: 'Step 2', value: '◎ Top up SOL' },
      { label: 'Step 3', value: '👑 Chase grails' },
    ])}
    ${sectionTitle('Chase cards in the vault')}
    ${chaseGrid([CHASE.moonbreon, CHASE.shiningZard, CHASE.goldStarRay])}
    <div style="text-align:center;margin:26px 0 6px 0;">${button(cta, 'Rip My Free Pack')}</div>`;
  return {
    subject: `Welcome to PokéMint, ${user.username} — your free pack is ready 🎁`,
    html: layout(ctx, { preheader: 'Your Free Welcome Pack is sealed and waiting. Rip it in one click.', eyebrow: 'Welcome Aboard', body, marketing: false }),
    text: [
      `Hey ${user.username},`,
      '',
      'Welcome to PokéMint — the home of the $750,000 pack.',
      'Your Free Welcome Pack is sealed and waiting in your account.',
      '',
      '1. Rip your free pack',
      '2. Top up with SOL (up to +30% bonus coins)',
      '3. Chase grails like Moonbreon, Shining Charizard & Gold Star Rayquaza',
      '',
      `Rip it now: ${cta}`,
      textFooter(ctx, false),
    ].join('\n'),
  };
}

export function freePackReminderEmail(user: TemplateUser, ctx: TemplateContext): EmailContent {
  const cta = link(ctx, '/', 'free_pack_reminder');
  const body = `
    ${greeting(user)}
    ${headline('Your free pack is still <span style="color:#CCFF00;">sealed</span>.')}
    ${heroImage(ctx, '/packs/pack-free-starter.jpg', 'Free Welcome Pack', cta)}
    ${para('You signed up but haven\u2019t opened your <strong style="color:#FFFFFF;">Free Welcome Pack</strong> yet. It costs nothing, takes about ten seconds, and every card you pull goes straight into your vault.')}
    ${para('Turn your sound on — the rip has its own soundtrack. 🔊')}
    <div style="text-align:center;margin:24px 0 6px 0;">${button(cta, 'Open My Free Pack')}</div>`;
  return {
    subject: `${user.username}, your free pack is still sealed 👀`,
    html: layout(ctx, { preheader: 'It takes 10 seconds and costs nothing. Every pull goes straight to your vault.', eyebrow: 'Free Pack Waiting', body, marketing: true }),
    text: `Hey ${user.username},\n\nYour Free Welcome Pack is still sealed. It's free, takes ~10 seconds, and every card goes straight into your vault.\n\nOpen it: ${cta}${textFooter(ctx, true)}`,
  };
}

export function firstDepositEmail(user: TemplateUser, ctx: TemplateContext): EmailContent {
  const cta = link(ctx, '/?store=open', 'first_deposit');
  const body = `
    ${greeting(user)}
    ${headline('Top up with SOL in <span style="color:#CCFF00;">under 60 seconds</span>.')}
    ${para('Ready for your first real rip? PokéMint runs on Solana, so deposits are fast, cheap, and verified on-chain automatically. Bigger bundles unlock more bonus coins:')}
    ${bonusTable()}
    ${solLine(ctx)}
    ${sectionTitle('How it works')}
    ${para('<strong style="color:#FFFFFF;">1.</strong> Open the Coin Store and pick a bundle.<br/><strong style="color:#FFFFFF;">2.</strong> Send SOL from Phantom, Solflare, or any Solana wallet — one click if your wallet is connected.<br/><strong style="color:#FFFFFF;">3.</strong> Your PokéCoins are credited as soon as the transaction is verified on-chain.')}
    ${sectionTitle('What you could rip next')}
    ${packFeature(ctx, FEATURED_PACKS[1], 'first_deposit')}
    <div style="text-align:center;margin:24px 0 6px 0;">${button(cta, 'Top Up With SOL')}</div>`;
  return {
    subject: 'Your first SOL top-up comes with bonus coins ◎',
    html: layout(ctx, { preheader: 'Fast on-chain deposits plus up to +30% bonus PokéCoins on bigger bundles.', eyebrow: 'Getting Started', body, marketing: true }),
    text: [
      `Hey ${user.username},`,
      '',
      'Top up with SOL in under 60 seconds. Bigger bundles unlock more bonus coins:',
      ...BONUS_LADDER.map((b) => `  ${b.usd} → ${b.bonus} bonus`),
      ctx.solPriceUsd ? `Live SOL price: ${fmtUsd(ctx.solPriceUsd)}` : '',
      '',
      '1. Open the Coin Store and pick a bundle',
      '2. Send SOL from Phantom/Solflare',
      '3. Coins are credited once verified on-chain',
      '',
      `Top up: ${cta}`,
      textFooter(ctx, true),
    ].join('\n'),
  };
}

export function sovereignShowcaseEmail(user: TemplateUser, ctx: TemplateContext): EmailContent {
  const cta = link(ctx, '/', 'sovereign_showcase');
  const ladder = FEATURED_PACKS.slice(0, 5)
    .map(
      (p) =>
        `<tr><td style="padding:9px 0;border-bottom:1px solid #161A28;color:#E2E8F0;font-size:13px;">${escapeHtml(p.name)}</td><td style="padding:9px 0;border-bottom:1px solid #161A28;color:#CCFF00;font-size:13px;font-weight:900;text-align:right;">${p.price}</td></tr>`
    )
    .join('');
  const body = `
    ${greeting(user)}
    ${headline('Inside the <span style="color:#CCFF00;">$750,000</span> Sovereign Vault.')}
    ${heroImage(ctx, '/packs/enterprise-hero-showcase.jpg', 'The $750,000 Sovereign Vault Pack', cta)}
    ${para('PokéMint is the only place on the internet with a <strong style="color:#FFFFFF;">$750,000 pack</strong>. Most collectors will never rip it, but everyone wants to see what\u2019s inside. These are the kinds of grails that live in the Sovereign pool:')}
    ${chaseGrid([CHASE.baseZard, CHASE.shiningZard, CHASE.goldStarRay])}
    ${sectionTitle('Find your tier')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${ladder}
      <tr><td style="padding:9px 0;color:#E2E8F0;font-size:13px;">Standard packs</td><td style="padding:9px 0;color:#CCFF00;font-size:13px;font-weight:900;text-align:right;">from $15</td></tr>
    </table>
    <div style="text-align:center;margin:26px 0 6px 0;">${button(cta, 'Explore The Vault')}</div>`;
  return {
    subject: 'Inside the $750,000 pack 👑',
    html: layout(ctx, { preheader: 'The only $750,000 pack on the internet — and the grails inside it.', eyebrow: 'Sovereign Vault', body, marketing: true }),
    text: `Hey ${user.username},\n\nPokéMint is the home of the $750,000 Sovereign Vault Pack — the biggest pack on the internet. Grails like Base Set Charizard, Shining Charizard and Gold Star Rayquaza live in the Sovereign pool.\n\nPacks range from $15 standard packs all the way to $750,000.\n\nExplore: ${cta}${textFooter(ctx, true)}`,
  };
}

export function lowBalanceEmail(user: TemplateUser, ctx: TemplateContext): EmailContent {
  const cta = link(ctx, '/?store=open', 'low_balance');
  const body = `
    ${greeting(user)}
    ${headline('Your coin balance is <span style="color:#CCFF00;">running low</span>.')}
    ${statRow([
      { label: 'PokéCoins', value: fmtCoins(user.coins) },
      { label: 'Packs Ripped', value: fmtCoins(user.packsOpened) },
      { label: 'Cards In Vault', value: fmtCoins(user.vaultCardCount) },
    ])}
    ${para('You\u2019re below the cost of a standard pack. Reload with SOL to keep the streak going — bigger bundles stack bonus coins on top:')}
    ${bonusTable()}
    ${solLine(ctx)}
    <div style="text-align:center;margin:24px 0 6px 0;">${button(cta, 'Reload With SOL')}</div>`;
  return {
    subject: `${user.username}, time to reload? Bonus coins are waiting ◎`,
    html: layout(ctx, { preheader: 'You are below the cost of a standard pack — reload and stack bonus coins.', eyebrow: 'Vault Balance', body, marketing: true }),
    text: `Hey ${user.username},\n\nYour PokéCoin balance (${fmtCoins(user.coins)}) is below the cost of a standard pack. Reload with SOL — bigger bundles get up to +30% bonus coins.\n\nReload: ${cta}${textFooter(ctx, true)}`,
  };
}

export function winbackEmail(user: TemplateUser, ctx: TemplateContext): EmailContent {
  const cta = link(ctx, '/', 'winback');
  const pack = FEATURED_PACKS[weekIndex(ctx.now) % FEATURED_PACKS.length];
  const body = `
    ${greeting(user)}
    ${headline('The vault <span style="color:#CCFF00;">missed you</span>.')}
    ${para('A lot has changed since your last visit: the <strong style="color:#FFFFFF;">$750,000 Sovereign Vault Pack</strong>, brand-new 3D pack art, a pack explorer with its own soundtrack, and a live pull feed that never sleeps.')}
    ${user.vaultCardCount > 0 ? statRow([
      { label: 'Cards In Your Vault', value: fmtCoins(user.vaultCardCount) },
      { label: 'PokéCoins', value: fmtCoins(user.coins) },
    ]) : ''}
    ${sectionTitle('This week\u2019s spotlight')}
    ${packFeature(ctx, pack, 'winback')}
    <div style="text-align:center;margin:24px 0 6px 0;">${button(cta, 'Come Back & Rip')}</div>`;
  return {
    subject: `${user.username}, a lot has changed in the vault 👀`,
    html: layout(ctx, { preheader: 'The $750,000 pack, new pack art, and a live pull feed — come see.', eyebrow: 'What\u2019s New', body, marketing: true }),
    text: `Hey ${user.username},\n\nA lot has changed since your last visit: the $750,000 Sovereign Vault Pack, new 3D pack art, the pack explorer soundtrack and a live pull feed.\n\nThis week's spotlight: ${pack.name} (${pack.price})\n\nCome back: ${cta}${textFooter(ctx, true)}`,
  };
}

// ---------------------------------------------------------------------------
// TRANSACTIONAL: DEPOSIT RECEIPT
// ---------------------------------------------------------------------------

export function depositReceiptEmail(
  user: TemplateUser,
  ctx: TemplateContext,
  d: { solAmount: number; usd: number; coins: number; bonusCoins: number; signature: string; solPriceUsd: number }
): EmailContent {
  const cta = link(ctx, '/', 'deposit_receipt');
  const tx = `https://solscan.io/tx/${d.signature}`;
  const row = (k: string, v: string) =>
    `<tr><td style="padding:9px 0;border-bottom:1px solid #161A28;color:#94A3B8;font-size:13px;">${k}</td><td style="padding:9px 0;border-bottom:1px solid #161A28;color:#FFFFFF;font-size:13px;font-weight:800;text-align:right;">${v}</td></tr>`;
  const body = `
    ${greeting(user)}
    ${headline('Deposit confirmed. <span style="color:#CCFF00;">You\u2019re loaded.</span>')}
    ${statRow([
      { label: 'PokéCoins Added', value: `+${fmtCoins(d.coins)}` },
      { label: 'New Balance', value: fmtCoins(user.coins) },
    ])}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:14px 0;">
      ${row('SOL received', `${d.solAmount.toFixed(4)} SOL`)}
      ${row('USD value', fmtUsd(d.usd))}
      ${row('SOL rate', `${fmtUsd(d.solPriceUsd)} / SOL`)}
      ${row('Bonus coins', d.bonusCoins > 0 ? `+${fmtCoins(d.bonusCoins)}` : '—')}
      ${row('Network', 'Solana Mainnet')}
    </table>
    <p style="margin:0 0 18px 0;font-size:12px;"><a href="${tx}" style="color:#CCFF00;text-decoration:none;font-weight:800;">View transaction on Solscan &rarr;</a></p>
    <div style="text-align:center;margin:20px 0 6px 0;">${button(cta, 'Start Ripping')}</div>`;
  return {
    subject: `Deposit confirmed: +${fmtCoins(d.coins)} PokéCoins ✅`,
    html: layout(ctx, { preheader: `${d.solAmount.toFixed(4)} SOL verified on-chain. Your coins are ready.`, eyebrow: 'Receipt', body, marketing: false }),
    text: [
      `Hey ${user.username},`,
      '',
      'Your SOL deposit was verified on-chain.',
      `SOL received: ${d.solAmount.toFixed(4)} SOL`,
      `USD value: ${fmtUsd(d.usd)} @ ${fmtUsd(d.solPriceUsd)}/SOL`,
      `PokéCoins added: +${fmtCoins(d.coins)}${d.bonusCoins > 0 ? ` (incl. +${fmtCoins(d.bonusCoins)} bonus)` : ''}`,
      `New balance: ${fmtCoins(user.coins)}`,
      `Transaction: ${tx}`,
      '',
      `Start ripping: ${cta}`,
      textFooter(ctx, false),
    ].join('\n'),
  };
}

// ---------------------------------------------------------------------------
// TWICE-WEEKLY NEWSLETTER (Tuesday Vault Report / Friday Night Rips)
// ---------------------------------------------------------------------------

export type NewsletterEdition = 'tuesday' | 'friday';

const TUESDAY_TIPS = [
  'Bigger SOL bundles stack bonus coins — a $500 top-up gets +20% extra PokéCoins.',
  'Every pack page lists its full odds. Check the pack explorer before you rip.',
  'Cards you pull live in your vault. Open the vault anytime to inspect your hits.',
  'Connect Phantom or Solflare once and future top-ups are a single click.',
];

export function newsletterEmail(
  user: TemplateUser,
  ctx: TemplateContext,
  edition: NewsletterEdition
): EmailContent {
  const wk = weekIndex(ctx.now);
  const campaign = `newsletter_${edition}`;
  const cta = link(ctx, '/', campaign, 'newsletter');
  const vaultStats =
    user.packsOpened > 0 || user.vaultCardCount > 0
      ? `${sectionTitle('Your vault')}${statRow([
          { label: 'PokéCoins', value: fmtCoins(user.coins) },
          { label: 'Packs Ripped', value: fmtCoins(user.packsOpened) },
          { label: 'Cards', value: fmtCoins(user.vaultCardCount) },
        ])}`
      : '';
  const freePackNudge = !user.hasClaimedFreePack
    ? `<div style="background:#12160A;border:1px solid #3A4A0A;border-radius:14px;padding:14px 16px;margin:16px 0;color:#E2E8F0;font-size:13px;">🎁 <strong>Reminder:</strong> your Free Welcome Pack is still unopened. <a href="${link(ctx, '/', `${campaign}_freepack`, 'newsletter')}" style="color:#CCFF00;font-weight:900;text-decoration:none;">Rip it free &rarr;</a></div>`
    : '';

  if (edition === 'tuesday') {
    const pack = FEATURED_PACKS[wk % FEATURED_PACKS.length];
    const tip = TUESDAY_TIPS[wk % TUESDAY_TIPS.length];
    const body = `
      ${greeting(user)}
      ${headline('The Tuesday <span style="color:#CCFF00;">Vault Report</span>')}
      ${para('Your twice-weekly look at what\u2019s hot in the PokéMint vault. Here\u2019s this week\u2019s spotlight:')}
      ${packFeature(ctx, pack, campaign)}
      ${sectionTitle('Chase cards this week')}
      ${chaseGrid(pack.chase)}
      ${freePackNudge}
      ${vaultStats}
      ${sectionTitle('Collector tip')}
      ${para(escapeHtml(tip))}
      ${solLine(ctx)}
      <div style="text-align:center;margin:26px 0 6px 0;">${button(cta, 'Open The Vault')}</div>`;
    return {
      subject: `Vault Report: this week's spotlight is ${pack.name} 🔥`,
      html: layout(ctx, { preheader: `This week: ${pack.name} (${pack.price}) and the chase cards inside.`, eyebrow: 'Tuesday Vault Report', body, marketing: true }),
      text: [
        `Hey ${user.username},`,
        '',
        'THE TUESDAY VAULT REPORT',
        `Spotlight: ${pack.name} (${pack.price})`,
        pack.blurb,
        `Chase cards: ${pack.chase.map((c) => c.name).join(', ')}`,
        '',
        `Collector tip: ${tip}`,
        ctx.solPriceUsd ? `Live SOL price: ${fmtUsd(ctx.solPriceUsd)}` : '',
        '',
        `Open the vault: ${cta}`,
        textFooter(ctx, true),
      ].join('\n'),
    };
  }

  // Friday Night Rips
  const pack = FEATURED_PACKS[(wk + 3) % FEATURED_PACKS.length];
  const body = `
    ${greeting(user)}
    ${headline('Friday Night <span style="color:#CCFF00;">Rips</span> 🔊')}
    ${heroImage(ctx, '/packs/hero-750k-showcase.jpg', 'Home of the $750,000 Pack', cta)}
    ${para('The weekend is here. Turn the sound up, open the pack explorer, and chase something legendary. This weekend\u2019s pick:')}
    ${packFeature(ctx, pack, campaign)}
    ${freePackNudge}
    ${sectionTitle('Weekend top-up bonus ladder')}
    ${bonusTable()}
    ${solLine(ctx)}
    ${vaultStats}
    <div style="text-align:center;margin:26px 0 6px 0;">${button(cta, 'Start Ripping')}</div>`;
  return {
    subject: `Friday Night Rips: ${pack.name} is calling 🎧`,
    html: layout(ctx, { preheader: 'Sound up. Pick a pack. Chase a grail this weekend.', eyebrow: 'Friday Night Rips', body, marketing: true }),
    text: [
      `Hey ${user.username},`,
      '',
      'FRIDAY NIGHT RIPS',
      `This weekend's pick: ${pack.name} (${pack.price})`,
      pack.blurb,
      '',
      'Top-up bonus ladder:',
      ...BONUS_LADDER.map((b) => `  ${b.usd} → ${b.bonus}`),
      ctx.solPriceUsd ? `Live SOL price: ${fmtUsd(ctx.solPriceUsd)}` : '',
      '',
      `Start ripping: ${cta}`,
      textFooter(ctx, true),
    ].join('\n'),
  };
}

// ---------------------------------------------------------------------------
// ADMIN CUSTOM BROADCAST TEMPLATE
// ---------------------------------------------------------------------------

export function customBroadcastEmail(
  user: TemplateUser,
  ctx: TemplateContext,
  opts: { subject: string; headline: string; message: string; ctaLabel?: string; ctaPath?: string }
): EmailContent {
  const cta = link(ctx, opts.ctaPath || '/', 'admin_broadcast', 'broadcast');
  const paragraphs = opts.message
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => para(escapeHtml(p).replace(/\n/g, '<br/>')))
    .join('');

  const body = `
    ${greeting(user)}
    ${headline(escapeHtml(opts.headline))}
    ${heroImage(ctx, '/packs/hero-750k-showcase.jpg', 'PokéMint Vault Update', cta)}
    ${paragraphs}
    ${solLine(ctx)}
    <div style="text-align:center;margin:26px 0 6px 0;">${button(cta, escapeHtml(opts.ctaLabel || 'Open PokéMint Vault'))}</div>`;

  return {
    subject: opts.subject.trim(),
    html: layout(ctx, {
      preheader: opts.headline.slice(0, 110),
      eyebrow: 'Vault Dispatch',
      body,
      marketing: true,
    }),
    text: `Hey ${user.username},\n\n${opts.headline}\n\n${opts.message}\n\n${opts.ctaLabel || 'Open PokéMint Vault'}: ${cta}${textFooter(ctx, true)}`,
  };
}
