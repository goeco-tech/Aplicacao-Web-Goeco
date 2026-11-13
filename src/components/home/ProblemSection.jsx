import React from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Trash2, Globe, TrendingUp } from "lucide-react";
import { Counter, SectionHeader, aoMoverSpot, entrada } from "./parts";

const stats = [
  { icon: Trash2,        value: 62, suffix: "M", unit: "toneladas",   desc: "de lixo eletrônico por ano no mundo",          cor: "from-rose-400 to-red-600",     brilho: "rgba(244,63,94,0.35)" },
  { icon: TrendingUp,    value: 21, suffix: "%", unit: "crescimento", desc: "nos últimos 5 anos",                          cor: "from-orange-300 to-amber-500", brilho: "rgba(245,158,11,0.35)" },
  { icon: Globe,         value: 17, suffix: "%", unit: "reciclado",   desc: "apenas uma fração é descartada corretamente", cor: "from-yellow-300 to-lime-500",  brilho: "rgba(163,230,53,0.3)" },
  { icon: AlertTriangle, value: 50, suffix: "+", unit: "substâncias", desc: "tóxicas presentes em eletrônicos",            cor: "from-fuchsia-400 to-purple-600", brilho: "rgba(192,132,252,0.35)" },
];

export default function ProblemSection() {
  return (
    <section className="relative py-24 md:py-32">
      {/* tom de alerta só nesta seção */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-10 left-[8%] w-[420px] h-[420px] bg-rose-600/15 rounded-full blur-[130px]" />
        <div className="absolute bottom-0 right-[6%] w-[420px] h-[420px] bg-purple-600/15 rounded-full blur-[130px]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeader
          chip="O problema"
          title={<>O lixo eletrônico é uma <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-orange-300 to-amber-300">crise silenciosa</span></>}
          subtitle="Celulares, computadores, baterias — bilhões de dispositivos são descartados incorretamente todos os anos, contaminando solo, água e ar."
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {stats.map((s, i) => (
            <motion.div
              key={s.unit}
              initial={{ opacity: 0, y: 50, rotateX: -18 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: i * 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -8 }}
              onMouseMove={aoMoverSpot}
              style={{ transformPerspective: 900 }}
              className="eco-panel eco-spot group p-6 md:p-7"
            >
              <div
                className="absolute -top-16 -right-16 w-44 h-44 rounded-full blur-3xl opacity-60 group-hover:opacity-100 transition-opacity duration-500"
                style={{ background: s.brilho }}
              />
              <div className={`relative w-12 h-12 rounded-2xl bg-gradient-to-br ${s.cor} flex items-center justify-center mb-6 group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-500`}>
                <s.icon className="w-6 h-6 text-white" />
              </div>
              <p className={`relative font-outfit font-black text-5xl md:text-6xl tabular-nums text-transparent bg-clip-text bg-gradient-to-br ${s.cor}`}>
                <Counter to={s.value} suffix={s.suffix} />
              </p>
              <p className="relative mt-2 text-sm font-semibold uppercase tracking-widest text-white/80">{s.unit}</p>
              <p className="relative mt-2 text-sm text-white/45 leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>

        <motion.p {...entrada} className="mt-12 text-center text-sm text-white/45">
          🌍 Juntos podemos mudar esse cenário — uma ação sustentável de cada vez.
        </motion.p>
      </div>
    </section>
  );
}
