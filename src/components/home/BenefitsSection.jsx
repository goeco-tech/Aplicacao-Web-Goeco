import React from "react";
import { motion } from "framer-motion";
import { Leaf, Gift, Heart, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { SectionHeader, aoMoverSpot, entrada } from "./parts";

const benefits = [
  {
    icon: Leaf, title: "Sustentabilidade Real",
    desc: "Cada descarte correto contribui para um planeta mais limpo. Acompanhe seu impacto ambiental em CO₂, água e energia.",
    cor: "from-emerald-300 to-teal-500", stat: "25T CO₂", statLabel: "evitados por mês",
  },
  {
    icon: Gift, title: "Recompensas Reais",
    desc: "Ganhe pontos, suba de nível e troque por benefícios reais. Sustentabilidade que literalmente recompensa.",
    cor: "from-sky-300 to-cyan-500", stat: "10K+", statLabel: "pontos distribuídos",
  },
  {
    icon: Heart, title: "Comunidade Vibrante",
    desc: "Faça parte de uma rede de pessoas engajadas. Compartilhe conquistas, inspire e seja inspirado todos os dias.",
    cor: "from-fuchsia-300 to-purple-500", stat: "500+", statLabel: "membros ativos",
  },
];

export default function BenefitsSection() {
  return (
    <section className="relative py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeader
          chip="Por que participar?"
          title={<>Benefícios que <span className="text-gradient">fazem diferença</span></>}
          subtitle="Mais do que reciclar — é uma experiência completa de impacto, recompensa e comunidade."
        />

        <div className="grid md:grid-cols-3 gap-5 md:gap-6">
          {benefits.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: i * 0.12, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -10 }}
              onMouseMove={aoMoverSpot}
              className="eco-panel eco-spot group p-8 md:p-9"
            >
              <div className={`absolute -top-24 -right-24 w-64 h-64 rounded-full bg-gradient-to-br ${b.cor} opacity-10 group-hover:opacity-25 blur-3xl transition-opacity duration-700`} />

              <span className="font-outfit font-black text-7xl text-white/[0.06] absolute right-7 top-4 select-none">
                0{i + 1}
              </span>

              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4 + i, repeat: Infinity, ease: "easeInOut" }}
                className={`relative w-16 h-16 rounded-[1.3rem] bg-gradient-to-br ${b.cor} flex items-center justify-center mb-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_16px_36px_-14px_rgba(52,211,153,0.7)]`}
              >
                <b.icon className="w-8 h-8 text-[#03100c]" strokeWidth={2.2} />
              </motion.div>

              <h3 className="relative font-outfit font-bold text-2xl mb-3 text-white">{b.title}</h3>
              <p className="relative text-white/55 leading-relaxed text-sm mb-8">{b.desc}</p>

              <div className="relative flex items-baseline gap-2 pt-6 border-t border-white/10">
                <span className={`font-outfit font-black text-2xl text-transparent bg-clip-text bg-gradient-to-r ${b.cor}`}>{b.stat}</span>
                <span className="text-xs text-white/45">{b.statLabel}</span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* chamada final */}
        <motion.div {...entrada} className="eco-panel eco-ring mt-10 md:mt-12 p-10 md:p-16 text-center">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/25 via-teal-500/10 to-cyan-500/25" />
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[620px] h-[320px] bg-emerald-400/30 rounded-full blur-[110px] animate-float-slow" />
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "44px 44px",
            }}
          />
          <div className="relative">
            <h3 className="font-outfit font-black text-3xl md:text-5xl text-white leading-tight">
              Pronto para fazer parte<br className="hidden sm:block" /> da <span className="text-gradient">mudança</span>? 🌱
            </h3>
            <p className="mt-5 text-white/65 max-w-lg mx-auto">
              Junte-se a milhares de pessoas que já estão transformando o descarte de eletrônicos em impacto positivo.
            </p>
            <Link to="/comunidade" className="eco-btn text-base mt-9">
              Começar agora <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
