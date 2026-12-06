import { useAuth } from '../../auth/AuthProvider';
import { integrations } from '../../config/integrations';
import { useGmail } from '../../gmail/GmailProvider';
import { useI18n } from '../../i18n/LanguageProvider';
import type { Dict } from '../../i18n/translations';

// Wide screens: cards are 140px (70% of the mockup's 200px), 84px high, in a row. Narrow screens: stacked.

interface NodeDef {
  id: string;
  name: keyof Dict;
  desc: keyof Dict;
  icon: string;
  color: string;
  bg: string;
  hasOut: boolean;
  hasIn: boolean;
  telegram?: boolean;
  glow?: boolean;
}

// Processing sequence is unchanged: Gmail → Backend → AI → Supabase → Table (Telegram optional).
const NODES: NodeDef[] = [
  {
    id: 'gmail',
    name: 'nodeGmail',
    desc: 'nodeGmailDesc',
    icon: 'M3 6h18v12H3z M3 7l9 6 9-6',
    color: '#FF8A7A',
    bg: '#2A1412',
    hasOut: true,
    hasIn: false,
  },
  {
    id: 'backend',
    name: 'nodeBackend',
    desc: 'nodeBackendDesc',
    icon: 'M4 5h16v5H4z M4 14h16v5H4z',
    color: '#B7C0CF',
    bg: '#1A1F2A',
    hasOut: true,
    hasIn: true,
  },
  {
    id: 'ai',
    name: 'nodeAi',
    desc: 'nodeAiDesc',
    icon: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
    color: '#C4B5FD',
    bg: '#1E1838',
    hasOut: true,
    hasIn: true,
    glow: true,
  },
  {
    id: 'supabase',
    name: 'nodeSupabase',
    desc: 'nodeSupabaseDesc',
    icon: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6',
    color: '#5FE0A8',
    bg: '#0F2A1F',
    hasOut: true,
    hasIn: true,
    telegram: true,
  },
  {
    id: 'table',
    name: 'nodeTable',
    desc: 'nodeTableDesc',
    icon: 'M3 4h18v16H3z M3 10h18 M9 10v10',
    color: '#EDEDEF',
    bg: '#1A1F2A',
    hasOut: false,
    hasIn: true,
  },
];

const TELEGRAM_ICON = 'M21 4L3 11l6 2 2 6 3-4 5 4z';

export function WorkflowVisualization() {
  const { t } = useI18n();
  const { user } = useAuth();
  const gmail = useGmail();
  // Never claim a connection that does not exist: "connected" comes only from the database.
  const gmailOn = !!user && gmail.connection?.status === 'connected';
  const nothingConnected = Object.values(integrations).every((i) => i.status === 'not_configured');

  return (
    <section id="canvas" className="mx-auto max-w-[1240px] px-4 sm:px-8">
      <div className="overflow-hidden rounded-[18px] border border-edge bg-[#0A0C11F2] shadow-[0_40px_120px_#4A5CE024]">
        {/* Window chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1A1F2A] px-4 py-3">
          <div className="flex gap-[7px]" aria-hidden="true">
            <span className="size-[11px] rounded-full bg-edge-2" />
            <span className="size-[11px] rounded-full bg-edge-2" />
            <span className="size-[11px] rounded-full bg-edge-2" />
          </div>
          <span className="font-mono text-xs text-faint">linad / email-pipeline</span>
          {gmailOn ? (
            <span className="flex items-center gap-1.5 text-xs text-pos">
              <span className="size-1.5 rounded-full bg-pos" aria-hidden="true" />
              {t.windowGmail}
            </span>
          ) : nothingConnected ? (
            <span className="flex items-center gap-1.5 text-xs text-[#E8B65A]">
              <span className="size-1.5 rounded-full bg-[#E8B65A]" aria-hidden="true" />
              {t.windowStatus}
            </span>
          ) : (
            <span />
          )}
        </div>

        {/* Pipeline — clean graphite background, no dot pattern */}
        <div className="relative px-4 py-8 lg:overflow-x-auto lg:px-8 lg:pt-16 lg:pb-32">
          <ol className="m-0 flex list-none flex-col items-center p-0 lg:min-w-[820px] lg:flex-row">
            {NODES.map((n) => (
              <li
                key={n.id}
                className={`flex w-full flex-col items-center lg:w-auto lg:flex-row ${n.hasOut ? 'lg:flex-1' : 'lg:flex-none'}`}
              >
                <div className="relative flex w-full flex-col items-center lg:w-auto">
                  <Card node={n} />
                  {n.telegram && <TelegramBranch />}
                </div>
                {n.hasOut && <Connector />}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Card({ node }: { node: NodeDef }) {
  const { t } = useI18n();
  return (
    <div
      className={`relative box-border flex h-[84px] w-full max-w-[260px] flex-none lg:w-[140px] items-center gap-2.5 rounded-[14px] border border-edge-2 bg-card px-2.5 ${
        node.glow ? 'animate-[glow_2.6s_ease-in-out_infinite]' : ''
      }`}
    >
      <span
        className="flex size-[38px] flex-none items-center justify-center rounded-[10px]"
        style={{ background: node.bg, color: node.color }}
      >
        <Icon path={node.icon} />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm leading-tight font-semibold [overflow-wrap:anywhere]">{t[node.name]}</span>
        <span className="text-xs leading-[1.3] text-faint [overflow-wrap:anywhere]">{t[node.desc]}</span>
      </div>
      {node.hasOut && <Port side="right" />}
      {node.hasIn && <Port side="left" />}
    </div>
  );
}

function TelegramBranch() {
  const { t } = useI18n();
  return (
    <div className="flex w-full flex-col items-center lg:absolute lg:top-full lg:left-0 lg:w-[140px] lg:items-start">
      <div
        aria-hidden="true"
        className="h-5 w-0.5 lg:ml-[70px] lg:h-10"
        style={{
          backgroundImage: 'linear-gradient(#4A5468 50%, transparent 50%)',
          backgroundSize: '2px 8px',
        }}
      />
      <div
        className="box-border flex h-[84px] items-center gap-2.5 rounded-[14px] border border-dashed border-[#3A4458] bg-[#0C0F15] px-2.5 w-full max-w-[220px] lg:w-[140px]"
      >
        <span className="flex size-[38px] flex-none items-center justify-center rounded-[10px] bg-[#0F2233] text-[#5CC8FF]">
          <Icon path={TELEGRAM_ICON} />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm leading-tight font-semibold [overflow-wrap:anywhere]">{t.nodeTelegram}</span>
          <span className="text-xs leading-[1.3] text-faint [overflow-wrap:anywhere]">{t.nodeTelegramDesc}</span>
        </div>
      </div>
    </div>
  );
}

function Port({ side }: { side: 'left' | 'right' }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-1/2 -mt-1 hidden lg:block size-[9px] rounded-full border-2 border-[#4A5468] bg-panel ${
        side === 'right' ? '-right-[5px]' : '-left-[5px]'
      }`}
    />
  );
}

function Connector() {
  return (
    <div
      aria-hidden="true"
      className="relative h-6 w-0.5 bg-linear-to-b from-[#4A5468] to-[#6E56CF] lg:h-0.5 lg:w-auto lg:min-w-6 lg:flex-1 lg:bg-linear-to-r"
    >
      <span className="absolute -top-0.5 hidden lg:block size-1.5 animate-[run_1.8s_linear_infinite] rounded-full bg-lav shadow-[0_0_10px_#C4B5FD]" />
    </div>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
