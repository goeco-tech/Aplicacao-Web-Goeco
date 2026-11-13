import React, { useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { CheckCircle2, Clock, Rocket } from "lucide-react";
import { SectionHeader } from "./parts";

const mvpFeatures = [
  "Cadastro e login",
  "Mapa com ecopontos",
  "QR Code pessoal",
  "Sistema de pontos e gamificação",
  "Perfil do usuário com histórico",
  "Comunidade com posts e interações",
  "Ranking e níveis",
  "Loja de recompensas",
];

const futureFeatures = [
  "Chat privado entre usuários",
  "Grupos temáticos de sustentabilidade",
  "Marketplace de negociação avançado",
  "Parceria com empresas e ecopontos",
  "Sensores IoT nas lixeiras",
  "Rotas inteligentes e ocupação em tempo real",
  "Dashboard para empresas e relatórios",
  "Desafios coletivos por cidade/bairro",
];

const linha = (i) => ({
  initial: { opacity: 0, x: -14 },
  whileInView: { opacity: 1, x: 0 },
  viewport: { once: true },
  transition: { delay: 0.15 + i * 0.05, duration: 0.45 },
});

export default function RoadmapSection() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 60%"] });
  const traco = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  return (
    <section className="relative py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeader
          chip="Roadmap"
          title={<>Do MVP ao <span className="text-gradient">futuro</span></>}
          subtitle="Desenvolvido de forma estratégica, com um núcleo sólido e uma visão de expansão clara."
        />

        <div ref={ref} className="relative grid md:grid-cols-2 gap-6 md:gap-16 max-w-5xl mx-auto">
          {/* linha central que se desenha conforme a rolagem */}
          <div className="hidden md:block absolute left-1/2 top-4 bottom-4 w-px -translate-x-1/2 bg-white/10">
            <motion.div style={{ scaleY: traco }} className="absolute inset-0 origin-top bg-gradient-to-b from-emerald-300 via-emerald-400 to-cyan-400 shadow-[0_0_14px_rgba(52,211,153,0.9)]" />
          </div>

          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="eco-panel eco-ring p-7 md:p-8"
          >
            <div className="flex items-center gap-4 mb-7">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-300 to-teal-500 flex items-center justify-center shadow-[0_0_26px_rgba(52,211,153,0.55)]">
                <CheckCircle2 className="w-6 h-6 text-[#03100c]" />
              </div>
              <div>
                <h3 className="font-outfit font-bold text-xl text-white">MVP — Versão Atual</h3>
                <p className="text-xs text-emerald-300 font-semibold uppercase tracking-widest mt-1">Implementado</p>
              </div>
            </div>
            <ul className="space-y-3.5">
              {mvpFeatures.map((texto, i) => (
                <motion.li key={texto} {...linha(i)} className="flex items-center gap-3 text-sm text-white/75">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                  {texto}
                </motion.li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            className="eco-panel p-7 md:p-8 md:mt-16"
          >
            <div className="flex items-center gap-4 mb-7">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-300 to-indigo-500 flex items-center justify-center shadow-[0_0_26px_rgba(56,189,248,0.5)]">
                <Rocket className="w-6 h-6 text-[#03100c]" />
              </div>
              <div>
                <h3 className="font-outfit font-bold text-xl text-white">Futuro do Projeto</h3>
                <p className="text-xs text-sky-300 font-semibold uppercase tracking-widest mt-1">Próximas versões</p>
              </div>
            </div>
            <ul className="space-y-3.5">
              {futureFeatures.map((texto, i) => (
                <motion.li key={texto} {...linha(i)} className="flex items-center gap-3 text-sm text-white/55">
                  <Clock className="w-4 h-4 text-white/35 flex-shrink-0" />
                  {texto}
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
