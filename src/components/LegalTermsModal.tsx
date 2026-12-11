import React from 'react';
import { X, Scale, ShieldCheck } from 'lucide-react';

interface LegalTermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LegalTermsModal: React.FC<LegalTermsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl obsidian-modal-shell rounded-3xl overflow-hidden max-h-[88vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-black/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/[0.05] border border-white/10 text-slate-300">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-white uppercase tracking-tight font-display">
                Terms of Service, Risk Disclosures &amp; Legal Notice
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                Effective Date: January 1, 2026 · pokeymint.com / PokéMint Platform
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Close Legal Terms"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Legal Text */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-[11px] leading-relaxed text-slate-300">
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-slate-300">
            <strong className="text-white uppercase tracking-wide block mb-1">
              IMPORTANT LEGAL NOTICE — PLEASE READ CAREFULLY
            </strong>
            By accessing, browsing, registering an account, interacting with any digital pack, or
            transmitting Solana (SOL) through pokeymint.com (&ldquo;PokéMint&rdquo;, the
            &ldquo;Platform&rdquo;, or the &ldquo;Operator&rdquo;), you irrevocably acknowledge,
            accept, and agree to be legally bound by all provisions, waivers, disclaimers, and
            limitations set forth below. If you do not agree to every provision herein, you must
            immediately discontinue all use of the Platform.
          </div>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              1. Digital Entertainment Platform &amp; Virtual Collectibles Only
            </h3>
            <p className="text-slate-400">
              PokéMint is operated strictly as an interactive digital entertainment and virtual
              collectible experience. All PokéCoins, virtual booster packs, digital cards, vault
              entries, and leaderboard balances (&ldquo;Virtual Items&rdquo;) are revocable,
              non-transferable, non-monetary digital entertainment licenses with{' '}
              <strong className="text-slate-200">zero real-world cash or fiat monetary value</strong>.
              No physical trading cards are sold, stored, graded, insured, or shipped by the
              Platform. Virtual Items and PokéCoins cannot be withdrawn, exchanged, redeemed, or
              converted into fiat currency, cryptocurrency, securities, or physical merchandise.
              The &ldquo;100% Instant Sell-Back&rdquo; feature exclusively recycles virtual digital
              cards into virtual in-platform PokéCoins for continued entertainment use inside the
              Platform.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              2. Finality of On-Chain Solana (SOL) Transfers &amp; No Refunds
            </h3>
            <p className="text-slate-400">
              All Solana (SOL) transfers sent to the Platform&apos;s designated deposit address are
              voluntary, irreversible on-chain blockchain transactions used solely to acquire
              consumable in-platform virtual PokéCoin entertainment credits. Because blockchain
              settlements are immutable and digital entertainment credits are delivered immediately
              upon confirmation,{' '}
              <strong className="text-slate-200">
                all deposits, transfers, and virtual pack openings are strictly final and
                non-refundable
              </strong>
              . You are solely responsible for verifying wallet addresses, network selection
              (Solana Mainnet-Beta only), transaction fees, private-key security, and market price
              fluctuations of SOL. The Operator bears zero liability for misplaced funds, unsupported
              tokens, failed third-party wallets, RPC outages, or blockchain congestion.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              3. Reference Market Valuations, Leaderboards &amp; Algorithmic Odds
            </h3>
            <p className="text-slate-400">
              Any USD market prices, &ldquo;TCG Funds,&rdquo; payout caps, or card valuations
              displayed on PokéMint are historical or third-party catalog reference estimates used
              strictly for entertainment theming, virtual coin-credit ratios, and competitive
              leaderboard scoring. Displayed reference figures do{' '}
              <strong className="text-slate-200">not</strong> constitute an appraisal, warranty of
              value, buyback guarantee in cash or crypto, or promise of financial return. Virtual
              drop rates and pack pools are algorithmically determined and may be modified,
              rebalanced, or discontinued by the Operator at any time without prior notice.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              4. Non-Affiliation &amp; Third-Party Intellectual Property Disclaimer
            </h3>
            <p className="text-slate-400">
              PokéMint is an independent third-party web platform and is{' '}
              <strong className="text-slate-200">
                not affiliated with, endorsed by, sponsored by, licensed by, or officially connected
                to
              </strong>{' '}
              Nintendo Co., Ltd., The Pokémon Company, The Pokémon Company International, Inc.,
              Creatures Inc., GAME FREAK Inc., PSA, BGS, CGC, Solana Foundation, Jupiter, or
              Moonshot. All product names, logos, card imagery references, and trademarks are the
              exclusive property of their respective owners and are referenced solely for
              descriptive, nominative, and informational identification.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              5. No Financial, Investment, Legal, or Tax Advice; External Links
            </h3>
            <p className="text-slate-400">
              Nothing published on this Platform—including live SOL spot prices, references to
              POKEY Coin, or external links to third-party decentralized exchanges or launchpads
              (such as Jupiter or Moonshot)—constitutes investment advice, financial solicitation,
              an offer of securities, or a guarantee of profit. Digital assets and memecoins carry
              extreme volatility and risk of total loss. Any interaction with third-party websites,
              smart contracts, or wallets is performed entirely at your own risk.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              6. Eligibility &amp; Local Jurisdictional Compliance
            </h3>
            <p className="text-slate-400">
              You represent and warrant that you are at least eighteen (18) years of age (or the
              legal age of majority in your jurisdiction, whichever is greater), possess full legal
              capacity to enter into this agreement, and are not located in, or a resident of, any
              sanctioned territory or jurisdiction where digital collectible platforms or
              cryptocurrency transactions are restricted or prohibited. You are solely responsible
              for complying with all local, state, federal, and international laws applicable to
              your access and participation.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              7. Disclaimer of Warranties (&ldquo;AS-IS&rdquo; &amp; &ldquo;AS-AVAILABLE&rdquo;)
            </h3>
            <p className="text-slate-400">
              TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, THE PLATFORM, ALL CONTENT, VIRTUAL
              ITEMS, APIS, AND SERVICES ARE PROVIDED STRICTLY ON AN &ldquo;AS-IS&rdquo; AND
              &ldquo;AS-AVAILABLE&rdquo; BASIS WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS,
              IMPLIED, OR STATUTORY, INCLUDING WITHOUT LIMITATION IMPLIED WARRANTIES OF
              MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, ACCURACY, NON-INFRINGEMENT,
              OR UNINTERRUPTED AVAILABILITY. THE OPERATOR DOES NOT WARRANT THAT THE SITE WILL BE
              ERROR-FREE, SECURE, OR CONTINUOUSLY OPERATIONAL.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              8. Limitation of Liability &amp; Complete Release of Claims
            </h3>
            <p className="text-slate-400">
              TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL THE PLATFORM
              OWNER, OPERATOR, FOUNDERS, DEVELOPERS, CONTRACTORS, AFFILIATES, OR AGENTS BE LIABLE
              FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY, OR PUNITIVE
              DAMAGES—INCLUDING LOSS OF CRYPTOCURRENCY, LOSS OF DATA, LOSS OF PROFITS, OR EMOTIONAL
              DISTRESS—ARISING OUT OF OR RELATING TO YOUR ACCESS TO, USE OF, OR INABILITY TO USE
              THE PLATFORM, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES. TO THE EXTENT ANY
              LIABILITY CANNOT BE LEGALLY EXCLUDED, THE OPERATOR&apos;S TOTAL AGGREGATE LIABILITY
              FOR ALL CLAIMS COMBINED SHALL STRICTLY NOT EXCEED FIFTY U.S. DOLLARS ($50.00 USD).
              YOU HEREBY VOLUNTARILY ASSUME ALL RISKS AND UNCONDITIONALLY RELEASE AND FOREVER
              DISCHARGE THE OPERATOR FROM ANY AND ALL CLAIMS, DEMANDS, AND CAUSES OF ACTION ARISING
              FROM YOUR USE OF THE PLATFORM.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              9. Indemnification
            </h3>
            <p className="text-slate-400">
              You agree to defend, indemnify, and hold harmless the Platform owner, Operator,
              officers, contributors, and affiliates from and against any and all claims, lawsuits,
              damages, liabilities, regulatory inquiries, fines, and reasonable attorneys&apos; fees
              arising from or related to: (a) your use or misuse of the Platform; (b) your violation
              of these Terms; (c) your breach of any applicable law or third-party right; or (d) any
              cryptocurrency transaction initiated by you.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              10. Binding Individual Arbitration, Class-Action Waiver &amp; Severability
            </h3>
            <p className="text-slate-400">
              Any dispute, claim, or controversy arising out of or relating to the Platform or
              these Terms shall be resolved exclusively through final and binding individual
              arbitration, and{' '}
              <strong className="text-slate-200">
                you expressly waive any right to participate in a jury trial, class action,
                collective action, or representative proceeding
              </strong>
              . If any provision of these Terms is held invalid or unenforceable by a competent
              tribunal, that provision shall be enforced to the maximum permissible extent and all
              remaining provisions shall remain in full force and effect. The Operator reserves the
              right to modify, suspend, or terminate the Platform or update these Terms at any time,
              and continued use constitutes acceptance of any updates.
            </p>
          </section>

          <div className="pt-2 border-t border-white/10 flex items-center gap-2 text-[10px] text-slate-500 font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>
              Inquiries regarding these terms or compliance may be sent to support@pokeymint.com.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-black/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Acknowledge &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
};
