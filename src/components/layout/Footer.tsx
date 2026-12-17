import React from 'react'
import { Flame, Code2, Terminal } from 'lucide-react'
import { Container, Kbd, Badge } from '../ui'


const CURRENT_YEAR = new Date().getFullYear()

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#1e2638] bg-[#090c12] text-slate-400 py-12 mt-20">
      <Container size="lg" className="space-y-8">
        {/* Top row */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-[#18202e]">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-amber-500 flex items-center justify-center text-neutral-950 font-bold">
                <Flame className="w-3.5 h-3.5 fill-neutral-950 stroke-neutral-950" />
              </div>
              <span className="font-bold text-white tracking-tight">TypeForge</span>
              <span className="text-xs text-slate-500">· Speed & Precision</span>
            </div>
            <p className="text-xs text-slate-500 max-w-sm">
              Practice typing. Improve your speed. Track your progress. Crafted for software engineers and mechanical keyboard enthusiasts.
            </p>
          </div>

          {/* Quick shortcuts guide */}
          <div className="flex flex-wrap items-center gap-3 text-xs bg-[#111622] border border-[#1b2333] px-3.5 py-2 rounded-lg">
            <span className="text-slate-400 font-medium">Global Shortcuts:</span>
            <div className="inline-flex items-center gap-1 text-slate-300">
              <Kbd>tab</Kbd>
              <span>+</span>
              <Kbd>enter</Kbd>
              <span className="text-[11px] text-slate-400 ml-1">restart</span>
            </div>
            <div className="inline-flex items-center gap-1 text-slate-300">
              <Kbd>esc</Kbd>
              <span className="text-[11px] text-slate-400 ml-1">command menu</span>
            </div>
          </div>
        </div>

        {/* Bottom row */}
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center gap-2">
            <span>© {CURRENT_YEAR} TypeForge. All rights reserved.</span>
            <span>·</span>
            <Badge variant="outline" size="sm">
              Production Ready
            </Badge>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-200 transition-colors flex items-center gap-1"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Source</span>
            </a>
            <span className="text-slate-600">·</span>
            <span className="flex items-center gap-1">
              Built with <Terminal className="w-3 h-3 text-amber-400 inline" /> and precision
            </span>
          </div>
        </div>
      </Container>
    </footer>
  )
}
