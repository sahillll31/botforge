import { useState } from 'react'

type Step = {
  title: string
  desc: string
  code: string
}

const STEPS: Step[] = [
  {
    title: 'Clone and enter',
    desc: 'Python 3.12+ and Git. Node is only needed for this website.',
    code: 'git clone https://github.com/sahillll31/trainchat.git botforge\ncd botforge',
  },
  {
    title: 'Virtual environment + dependencies',
    desc: 'All runtime deps install into an isolated venv. Note: if your machine has NODE_ENV=production set globally (this one does), pass --include=dev when you install dev tools.',
    code: 'python -m venv .venv\n.venv\\Scripts\\activate          # Windows\npip install -e .',
  },
  {
    title: 'Get a free Gemini key',
    desc: 'One key runs the entire pipeline on the free tier. No card needed.',
    code: '# aistudio.google.com/apikey\ncopy .env.example .env\n# paste your key into GEMINI_API_KEY=',
  },
  {
    title: 'Ingest a business',
    desc: 'Point it at a menu PDF, a FAQ doc, and/or a website. The example restaurant ships in examples/pizza-corner.',
    code: 'botforge create --name "Pizza Corner" ^\n  --source examples\\pizza-corner\\menu.pdf --kind menu ^\n  --source examples\\pizza-corner\\faq.md --kind faq',
  },
  {
    title: 'Run the agent pipeline',
    desc: 'Designs the bot, writes the prompt, runs 21 adversarial tests, and revises until the gates pass. Watch the trace live in data/pizza-corner/trace/.',
    code: 'botforge build pizza-corner',
  },
  {
    title: 'Deploy locally',
    desc: 'Serves the streaming API and the embeddable widget. Then reload the Demo page on this site: it connects to this runtime automatically.',
    code: 'botforge serve',
  },
]

const WIDGET_SNIPPET = `<script src="http://localhost:8000/widget/pizza-corner/widget.js"><\\/script>`

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="code-block group relative mt-4 overflow-x-auto rounded-xl p-4 pr-14 font-mono text-[12.5px] leading-relaxed text-ink-2">
      <button
        onClick={() => {
          navigator.clipboard?.writeText(code)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
        aria-label="Copy command"
        className="absolute right-2.5 top-2.5 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-ink-3 transition-colors hover:text-ink"
      >
        {copied ? 'copied' : 'copy'}
      </button>
      <pre>{code}</pre>
    </div>
  )
}

export default function Setup() {
  return (
    <div className="mx-auto max-w-3xl px-6 pb-10 pt-36">
      <div className="text-center">
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-ember-soft">
          Setup
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Forge your own bot
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-[15.5px] text-ink-2">
          Six commands from clone to a deployed, self-tested chatbot. Everything runs on the Gemini
          free tier: no card, no subscription.
        </p>
      </div>

      <div className="mt-14 space-y-4">
        {STEPS.map((s, i) => (
          <div key={s.title} className="glass rounded-2xl p-6">
            <div className="flex items-baseline gap-4">
              <span className="font-mono text-sm text-ember-soft">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h2 className="font-display text-lg font-semibold">{s.title}</h2>
            </div>
            <p className="mt-2 pl-10 text-[14px] leading-relaxed text-ink-2">{s.desc}</p>
            <div className="pl-0 sm:pl-10">
              <CodeBlock code={s.code} />
            </div>
          </div>
        ))}
      </div>

      <div className="glass mt-10 rounded-2xl p-6">
        <h2 className="font-display text-lg font-semibold">Embed it on any site</h2>
        <p className="mt-2 text-[14px] text-ink-2">
          Once the runtime is serving, one script tag puts the bot on any web page:
        </p>
        <CodeBlock code={WIDGET_SNIPPET} />
        <p className="mt-3 text-[13px] text-ink-3">
          The loader injects a floating chat bubble wired to your bot, streaming answers with
          citation chips. Your API key never leaves the server.
        </p>
      </div>

      <div className="glass mt-6 rounded-2xl border-dashed p-6">
        <h2 className="font-display text-lg font-semibold">Troubleshooting</h2>
        <ul className="mt-3 space-y-2.5 text-[14px] text-ink-2">
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 flex-none rounded-sm bg-ember" />
            <span>
              <span className="font-mono text-[13px]">429 RESOURCE_EXHAUSTED</span> during builds:
              the free tier is pacing you. The wrapper retries with backoff automatically; builds
              just take a few minutes.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 flex-none rounded-sm bg-ember" />
            <span>
              <span className="font-mono text-[13px]">npm install skips vite/typescript</span>:{' '}
              NODE_ENV is production on your machine. Use{' '}
              <span className="font-mono text-[13px]">npm install --include=dev</span>.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 flex-none rounded-sm bg-ember" />
            <span>
              The demo page shows "offline": the FastAPI runtime is not running. Start{' '}
              <span className="font-mono text-[13px]">botforge serve</span> on port 8000.
            </span>
          </li>
        </ul>
      </div>
    </div>
  )
}
