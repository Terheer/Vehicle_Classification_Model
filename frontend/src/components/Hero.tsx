import { Bike, Bus, Car, Cpu, Layers, Ruler, Server, Truck } from "lucide-react"
import type { ReactNode } from "react"

import type { HealthResponse } from "../types"

const SUPPORTED_CLASSES = [
  { name: "Bus", icon: <Bus size={15} strokeWidth={1.75} /> },
  { name: "Car", icon: <Car size={15} strokeWidth={1.75} /> },
  { name: "Truck", icon: <Truck size={15} strokeWidth={1.75} /> },
  { name: "Motorcycle", icon: <Bike size={15} strokeWidth={1.75} /> },
]

interface HeroProps {
  health: HealthResponse | null
  healthUnavailable: boolean
}

interface FactProps {
  icon: ReactNode
  label: string
  value: string
}

function Fact({ icon, label, value }: FactProps) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0">
      <span className="flex items-center gap-2 text-sm text-ink-2">
        <span className="text-ink-3">{icon}</span>
        {label}
      </span>
      <span className="font-mono text-sm text-ink">{value}</span>
    </div>
  )
}

export function Hero({ health, healthUnavailable }: HeroProps) {
  const modelLoaded = health?.model_loaded ?? false
  const device = health?.device ?? null

  const runtime = healthUnavailable
    ? "Offline"
    : !health
      ? "Checking"
      : modelLoaded
        ? (device?.toUpperCase() ?? "Ready")
        : "Unavailable"

  return (
    <section className="mx-auto grid w-full max-w-6xl gap-10 px-5 pt-12 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end lg:gap-16 lg:pt-16">
      <div className="animate-rise max-w-xl">
        <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
          Vehicle classification, measured
          <span className="text-highlight">.</span>
        </h1>

        <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-2">
          Upload a photo and a trained ResNet-50 returns the predicted category
          with the full probability distribution across all four classes. Every
          score comes from a real forward pass.
        </p>

        <ul className="mt-6 flex flex-wrap gap-2">
          {SUPPORTED_CLASSES.map((item) => (
            <li
              key={item.name}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
            >
              <span className="text-ink-3">{item.icon}</span>
              {item.name}
            </li>
          ))}
        </ul>
      </div>

      <div
        className="animate-rise rounded-card border border-line bg-surface p-5"
        style={{ animationDelay: "80ms" }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-ink">Model card</h2>
          <span className="font-mono text-xs text-ink-3">cnn_model.pth</span>
        </div>

        <div className="mt-4">
          <Fact
            icon={<Layers size={16} strokeWidth={1.75} />}
            label="Architecture"
            value="ResNet-50"
          />
          <Fact
            icon={<Cpu size={16} strokeWidth={1.75} />}
            label="Output classes"
            value="4"
          />
          <Fact
            icon={<Ruler size={16} strokeWidth={1.75} />}
            label="Input"
            value="224 × 224"
          />
          <Fact
            icon={<Server size={16} strokeWidth={1.75} />}
            label="Runtime"
            value={runtime}
          />
        </div>
      </div>
    </section>
  )
}
