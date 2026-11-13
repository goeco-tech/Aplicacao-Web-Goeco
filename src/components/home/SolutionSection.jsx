import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, Trophy, Users, Smartphone, Cpu, Sparkles, ArrowUpRight } from "lucide-react";
import { SectionHeader, aoMoverSpot } from "./parts";

// Grade "bento": os dois primeiros itens ocupam mais espaço.
const features = [
  {
    icon: MapPin, title: "Ecopontos Inteligentes", to: "/mapa",
    desc: "Pontos de coleta com sensores que monitoram capacidade em tempo real. Encontre o mais próximo no mapa e saiba se há espaço antes de sair de casa.",
    cor: "from-emerald-300 to-teal-500", span: "lg:col-span-2 lg:row-span-2", destaque: true,
  },
  {
    icon: Trophy, title: "Gamificação", to: "/gamificacao",
    desc: "Ganhe pontos e recompensas a cada descarte. Suba de nível e conquiste badges!",
    cor: "from-amber-300 to-orange-500", span: "lg:col-span-2",
  },
  {
    icon: Users, title: "Comunidade Ativa", to: "/comunidade",
    desc: "Conecte-se com pessoas que compartilham do mesmo propósito sustentável",
    cor: "from-sky-300 to-cyan-500", span: "",
  },
  {
    icon: Sparkles, title: "Assistente com IA", to: "/assistente",
    desc: "Diga qual é o item e receba a orientação de descarte, os riscos e os pontos",
    cor: "from-fuchsia-300 to-purple-500", span: "",
  },
  {
    icon: Smartphone, title: "QR Code Pessoal", to: "/qrcode",
    desc: "Escaneie nos ecopontos e receba seus pontos automaticamente no app",
    cor: "from-rose-300 to-red-500", span: "lg:col-span-2",
  },
  {
    icon: Cpu, title: "Sensores IoT", to: "/impacto",
    desc: "Tecnologia de ponta para monitoramento inteligente dos ecopontos",
    cor: "from-indigo-300 to-blue-500", span: "lg:col-span-2",
  },
];

export default function SolutionSection() {
  return (
    <section className="relative py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeader
          chip="A solução"
          title={<>Como o <span className="text-gradient">GO-ECO</span> funciona</>}
          subtitle="Uma plataforma completa que torna o descarte de eletrônicos fácil, divertido e recompensador."
        />

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[minmax(190px,auto)] gap-4 md:gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: i * 0.07, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className={f.span}
            >
              <Link
                to={f.to}
                onMouseMove={aoMoverSpot}
                className={`eco-panel eco-spot group h-full flex flex-col p-7 transition-transform duration-500 hover:-translate-y-1.5 ${f.destaque ? "eco-ring" : ""}`}
              >
                <div className={`absolute -bottom-20 -right-20 w-56 h-56 rounded-full bg-gradient-to-br ${f.cor} opacity-[0.12] group-hover:opacity-30 blur-3xl transition-opacity duration-700`} />

                <div className="relative flex items-start justify-between">
                  <div className={`w-[52px] h-[52px] rounded-2xl bg-gradient-to-br ${f.cor} flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500`}>
                    <f.icon className="w-6 h-6 text-[#03100c]" strokeWidth={2.2} />
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-white/25 group-hover:text-emerald-300 group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-300" />
                </div>

                <div className="relative mt-auto pt-8">
                  <h3 className={`font-outfit font-bold text-white ${f.destaque ? "text-3xl md:text-4xl" : "text-xl"}`}>{f.title}</h3>
                  <p className={`mt-2.5 text-white/55 leading-relaxed ${f.destaque ? "text-base max-w-md" : "text-sm"}`}>{f.desc}</p>
                </div>

                {/* radar decorativo no cartão em destaque */}
                {f.destaque && (
                  <div className="absolute right-8 top-8 hidden md:block w-40 h-40 opacity-70 pointer-events-none">
                    <span className="absolute inset-0 rounded-full border border-emerald-300/25" />
                    <span className="absolute inset-6 rounded-full border border-emerald-300/20" />
                    <span className="absolute inset-12 rounded-full border border-emerald-300/20" />
                    <span className="absolute inset-0 rounded-full animate-spin-slow" style={{ background: "conic-gradient(from 0deg, rgba(52,211,153,0.35), transparent 30%)" }} />
                    <span className="absolute left-[30%] top-[38%] w-2 h-2 rounded-full bg-emerald-300 animate-ping-slow" />
                    <span className="absolute left-[64%] top-[60%] w-2 h-2 rounded-full bg-cyan-300 animate-ping-slow delay-1000" />
                    <span className="absolute left-[55%] top-[22%] w-1.5 h-1.5 rounded-full bg-lime-300 animate-ping-slow delay-2000" />
                  </div>
                )}
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
