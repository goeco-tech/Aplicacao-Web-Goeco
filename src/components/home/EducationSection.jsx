import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, AlertTriangle, CheckCircle2, XCircle, Recycle, Zap } from "lucide-react";
import { SectionHeader } from "./parts";

const canDiscard = [
  "Celulares e smartphones",
  "Computadores e notebooks",
  "Tablets e e-readers",
  "Baterias e pilhas",
  "Cabos e carregadores",
  "Monitores e TVs",
  "Impressoras e scanners",
  "Placas e componentes",
];

const cannotDiscard = [
  "Lâmpadas fluorescentes (ponto específico)",
  "Pilhas de lítio danificadas (risco de explosão)",
  "Equipamentos médicos (descarte especial)",
  "Resíduos radioativos",
];

const risks = [
  { icon: "☠️", title: "Chumbo e Mercúrio", desc: "Contamina solo e lençóis freáticos por décadas" },
  { icon: "🔥", title: "Cádmio", desc: "Cancerígeno, presente em baterias e monitores" },
  { icon: "💀", title: "Arsênio", desc: "Altamente tóxico, encontrado em placas de circuito" },
  { icon: "🌊", title: "Contaminação", desc: "Um único celular pode contaminar até 500L de água" },
];

const beneficios = [
  { emoji: "🌍", title: "Ambiental", items: ["Reduz contaminação do solo", "Preserva lençóis freáticos", "Diminui emissão de CO₂", "Protege a biodiversidade"] },
  { emoji: "♻️", title: "Econômico", items: ["Recupera metais preciosos", "Gera empregos verdes", "Reduz custos de extração", "Incentiva economia circular"] },
  { emoji: "🧠", title: "Social", items: ["Conscientização ambiental", "Educação sustentável", "Saúde pública protegida", "Comunidades mais limpas"] },
];

const tabs = [
  { id: "what", label: "O que é?", icon: BookOpen },
  { id: "risks", label: "Riscos", icon: AlertTriangle },
  { id: "can", label: "Pode descartar", icon: CheckCircle2 },
  { id: "benefits", label: "Benefícios", icon: Recycle },
];

const item = (i) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: i * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
});

export default function EducationSection() {
  const [activeTab, setActiveTab] = useState("what");

  return (
    <section className="relative py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeader
          chip="Educação ambiental"
          title={<>Entenda o <span className="text-gradient">lixo eletrônico</span></>}
          subtitle="Conhecimento é o primeiro passo para a mudança. Saiba como agir de forma responsável."
        />

        {/* abas: a pílula ativa desliza de uma para a outra */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex flex-wrap justify-center gap-1 p-1.5 rounded-2xl bg-black/25 border border-white/[0.08] backdrop-blur-xl">
            {tabs.map((tab) => {
              const ativa = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${ativa ? "text-white" : "text-white/50 hover:text-white"}`}
                >
                  {ativa && (
                    <motion.span
                      layoutId="edu-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-b from-emerald-400/30 to-emerald-500/10 border border-emerald-300/35 shadow-[0_0_22px_-4px_rgba(52,211,153,0.65),inset_0_1px_0_rgba(255,255,255,0.2)]"
                    />
                  )}
                  <tab.icon className="relative w-4 h-4" />
                  <span className="relative">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === "what" && (
              <div className="eco-panel max-w-3xl mx-auto p-8 md:p-10">
                <h3 className="font-outfit font-bold text-2xl mb-4 text-white">O que é lixo eletrônico (e-lixo)?</h3>
                <p className="text-white/60 leading-relaxed mb-4">
                  Lixo eletrônico, ou <strong className="text-white">REEE (Resíduos de Equipamentos Elétricos e Eletrônicos)</strong>,
                  são todos os dispositivos que chegaram ao fim de sua vida útil — desde celulares e computadores
                  até eletrodomésticos e baterias.
                </p>
                <p className="text-white/60 leading-relaxed">
                  O Brasil é o <strong className="text-white">maior gerador de lixo eletrônico da América Latina</strong>,
                  produzindo mais de 2,1 milhões de toneladas por ano. Apenas uma pequena fração é descartada corretamente.
                </p>
                <div className="mt-6 rounded-2xl p-5 bg-emerald-400/10 border border-emerald-300/25">
                  <p className="text-sm font-semibold text-emerald-300 flex items-center gap-2">
                    <Zap className="w-4 h-4" /> Você sabia?
                  </p>
                  <p className="text-sm text-white/65 mt-1.5 leading-relaxed">
                    Reciclar 1 milhão de celulares recupera cerca de 16 toneladas de cobre, 350 kg de prata, 34 kg de ouro e 15 kg de paládio.
                  </p>
                </div>
              </div>
            )}

            {activeTab === "risks" && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
                {risks.map((r, i) => (
                  <motion.div key={r.title} {...item(i)} whileHover={{ y: -6 }} className="eco-panel p-6 text-center border-rose-400/20">
                    <div className="text-4xl mb-4">{r.icon}</div>
                    <h4 className="font-outfit font-semibold mb-2 text-white">{r.title}</h4>
                    <p className="text-sm text-white/55 leading-relaxed">{r.desc}</p>
                  </motion.div>
                ))}
              </div>
            )}

            {activeTab === "can" && (
              <div className="grid md:grid-cols-2 gap-5 max-w-4xl mx-auto">
                <motion.div {...item(0)} className="eco-panel p-7">
                  <div className="flex items-center gap-2.5 mb-5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                    <h3 className="font-outfit font-semibold text-white">Pode descartar nos Ecopontos</h3>
                  </div>
                  <ul className="space-y-2.5">
                    {canDiscard.map((texto) => (
                      <li key={texto} className="flex items-center gap-2.5 text-sm text-white/65">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] flex-shrink-0" />
                        {texto}
                      </li>
                    ))}
                  </ul>
                </motion.div>
                <motion.div {...item(1)} className="eco-panel p-7 border-rose-400/20">
                  <div className="flex items-center gap-2.5 mb-5">
                    <XCircle className="w-5 h-5 text-rose-400" />
                    <h3 className="font-outfit font-semibold text-white">Requer descarte especial</h3>
                  </div>
                  <ul className="space-y-2.5">
                    {cannotDiscard.map((texto) => (
                      <li key={texto} className="flex items-center gap-2.5 text-sm text-white/65">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)] flex-shrink-0" />
                        {texto}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-white/45 mt-5 border-t border-white/10 pt-4">
                    Esses itens possuem pontos de coleta específicos. Consulte a prefeitura da sua cidade.
                  </p>
                </motion.div>
              </div>
            )}

            {activeTab === "benefits" && (
              <div className="grid sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
                {beneficios.map((b, i) => (
                  <motion.div key={b.title} {...item(i)} whileHover={{ y: -6 }} className="eco-panel p-7">
                    <div className="text-3xl mb-4">{b.emoji}</div>
                    <h4 className="font-outfit font-semibold mb-4 text-white">{b.title}</h4>
                    <ul className="space-y-2">
                      {b.items.map((texto) => (
                        <li key={texto} className="flex items-center gap-2 text-sm text-white/60">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
                          {texto}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
