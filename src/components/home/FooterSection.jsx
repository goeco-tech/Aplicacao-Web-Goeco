import React from "react";
import { Link } from "react-router-dom";
import { Leaf, Heart, Github, Instagram, Twitter, Linkedin } from "lucide-react";
import { motion } from "framer-motion";

const LINKS = [
  {
    title: "Plataforma",
    items: [
      { label: "Comunidade", to: "/comunidade" },
      { label: "Mapa de Ecopontos", to: "/mapa" },
      { label: "Gamificação", to: "/gamificacao" },
    ],
  },
  {
    title: "Recursos",
    items: [
      { label: "Assistente IA", to: "/assistente" },
      { label: "QR Code", to: "/qrcode" },
      { label: "Meu Perfil", to: "/perfil" },
      { label: "Mensagens", to: "/mensagens" },
    ],
  },
  {
    title: "Impacto",
    items: [
      { label: "Dashboard de Impacto", to: "/impacto" },
      { label: "Notificações", to: "/notificacoes" },
    ],
  },
];

const SOCIAL = [
  { icon: Instagram, label: "Instagram", href: "#" },
  { icon: Twitter, label: "Twitter / X", href: "#" },
  { icon: Linkedin, label: "LinkedIn", href: "#" },
  { icon: Github, label: "GitHub", href: "#" },
];

export default function FooterSection() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.08] bg-black/30 backdrop-blur-xl">
      <div className="absolute top-0 inset-x-0 eco-divider" />

      {/* marca d'água gigante */}
      <div className="absolute inset-x-0 -bottom-[4vw] text-center font-outfit font-black text-[24vw] leading-none tracking-[-0.05em] text-white/[0.03] select-none pointer-events-none">
        GO-ECO
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-10">
        <div className="grid md:grid-cols-5 gap-12 mb-14">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-300 via-emerald-500 to-cyan-500 flex items-center justify-center shadow-[0_0_24px_rgba(52,211,153,0.6)]">
                <Leaf className="w-5 h-5 text-[#03100c]" strokeWidth={2.4} />
              </div>
              <span className="font-outfit font-extrabold text-xl text-white">
                GO<span className="text-gradient">-ECO</span>
              </span>
            </div>
            <p className="text-white/55 text-sm leading-relaxed mb-5 max-w-xs">
              Vencer com sustentabilidade. Transformamos o descarte de eletrônicos em impacto ambiental positivo.
            </p>
            <p className="text-white/40 text-xs mb-6">Uma iniciativa do IFSP Campus Pirituba 🎓</p>

            <div className="flex items-center gap-2.5">
              {SOCIAL.map((s) => (
                <motion.a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  whileHover={{ scale: 1.12, y: -3 }}
                  whileTap={{ scale: 0.92 }}
                  className="eco-liquid w-10 h-10 rounded-xl flex items-center justify-center text-white/60 hover:text-emerald-300"
                >
                  <s.icon className="w-4 h-4" />
                </motion.a>
              ))}
            </div>
          </div>

          {LINKS.map((col) => (
            <div key={col.title}>
              <h4 className="font-outfit font-semibold text-sm text-white mb-5 uppercase tracking-widest">{col.title}</h4>
              <div className="space-y-3">
                {col.items.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex items-center gap-1.5 text-sm text-white/50 hover:text-emerald-300 transition-colors"
                  >
                    <span className="w-0 group-hover:w-3 h-px bg-emerald-300 transition-all duration-300" />
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-white/[0.08] pt-7 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-white/40">© 2026 GO-ECO. Todos os direitos reservados.</p>
          <div className="flex items-center gap-1.5 text-xs text-white/40">
            Feito com
            <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }}>
              <Heart className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
            </motion.span>
            por estudantes do IFSP
          </div>
        </div>
      </div>
    </footer>
  );
}
