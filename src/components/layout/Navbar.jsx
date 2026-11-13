import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Bell, Menu, X, User, LogOut, ShieldCheck, Leaf, Zap, Map, MessageSquare, Trophy, Users, BarChart3, Home, QrCode, Recycle, ScanLine } from "lucide-react";
import { getLevelInfo } from "@/lib/levels";
import { motion, AnimatePresence } from "framer-motion";

const NAV_LINKS = [
  { label: "Início",      path: "/",            icon: Home },
  { label: "Comunidade",  path: "/comunidade",  icon: Users },
  { label: "Impacto",     path: "/impacto",     icon: BarChart3 },
  { label: "Mapa",        path: "/mapa",        icon: Map },
  { label: "Descarte",    path: "/descarte",    icon: Recycle },
  { label: "Gamificação", path: "/gamificacao", icon: Trophy },
  { label: "Assistente",  path: "/assistente",  icon: Zap },
  { label: "Mensagens",   path: "/mensagens",   icon: MessageSquare },
];

export default function Navbar() {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const carregar = () =>
      base44.auth.isAuthenticated().then(async (authed) => {
        if (authed) {
          const me = await base44.auth.me();
          setUser(me);
          const notifs = await base44.entities.Notification.filter({ user_email: me.email, read: false });
          setUnreadCount(notifs.length);
        }
      });
    carregar();
    // A aba Descarte avisa quando pontos/notificações mudam, sem trocar de rota.
    window.addEventListener("goeco:user-updated", carregar);
    return () => window.removeEventListener("goeco:user-updated", carregar);
  }, [location.pathname]);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const levelInfo = getLevelInfo(user?.points || 0);
  const displayName = user?.display_name || user?.full_name || "";

  return (
    <header className="sticky top-0 z-50 px-3 sm:px-5 pt-3">
      <motion.nav
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`max-w-7xl mx-auto rounded-[1.6rem] border transition-all duration-500 ${
          scrolled
            ? "bg-[#06140f]/75 border-white/15 shadow-[0_20px_60px_-25px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)]"
            : "bg-white/[0.04] border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
        } backdrop-blur-2xl backdrop-saturate-150`}
      >
        <div className="flex items-center justify-between h-16 px-3 sm:px-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <motion.div
              whileHover={{ scale: 1.08, rotate: 8 }}
              whileTap={{ scale: 0.94 }}
              className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-300 via-emerald-500 to-cyan-500 flex items-center justify-center shadow-[0_0_24px_rgba(52,211,153,0.6),inset_0_1px_0_rgba(255,255,255,0.5)]"
            >
              <Leaf className="w-5 h-5 text-[#03100c]" strokeWidth={2.4} />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-cyan-300 rounded-full border-2 border-[#06140f] animate-pulse" />
            </motion.div>
            <span className="font-outfit font-extrabold text-xl tracking-tight text-white">
              GO<span className="text-gradient">-ECO</span>
            </span>
          </Link>

          {/* Navegação (desktop) */}
          <div className="hidden lg:flex items-center gap-0.5 p-1 rounded-2xl bg-black/20 border border-white/[0.06]">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              const active = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative flex items-center gap-1.5 px-3 xl:px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors duration-200 ${
                    active ? "text-white" : "text-white/55 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-b from-emerald-400/25 to-emerald-500/10 border border-emerald-300/30 shadow-[0_0_20px_-4px_rgba(52,211,153,0.6),inset_0_1px_0_rgba(255,255,255,0.18)]"
                    />
                  )}
                  <Icon className={`relative w-3.5 h-3.5 hidden xl:block ${active ? "text-emerald-300" : ""}`} />
                  <span className="relative">{link.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Direita */}
          <div className="flex items-center gap-1.5">
            {user ? (
              <>
                <Link
                  to="/notificacoes"
                  aria-label="Notificações"
                  className="relative w-10 h-10 rounded-xl flex items-center justify-center text-white/70 hover:text-white bg-white/[0.04] hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-gradient-to-br from-rose-400 to-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-[0_0_12px_rgba(244,63,94,0.8)]"
                    >
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </motion.span>
                  )}
                </Link>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl">
                      <div className={`relative w-8 h-8 rounded-lg bg-gradient-to-br ${levelInfo.color} flex items-center justify-center text-white text-xs font-bold`}>
                        {user.avatar_url
                          ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover rounded-lg" />
                          : displayName[0]?.toUpperCase() || "U"
                        }
                        <span className="absolute -bottom-1 -right-1 text-[10px]">{levelInfo.badge}</span>
                      </div>
                      <div className="hidden sm:block text-left">
                        <p className="text-xs font-semibold leading-none text-white">{displayName.split(" ")[0]}</p>
                        <p className="text-[10px] text-emerald-300/90 mt-1 font-medium">{user.points || 0} pts</p>
                      </div>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" sideOffset={10} className="w-60 rounded-2xl p-1.5">
                    <div className="px-3 py-3 rounded-xl bg-gradient-to-br from-emerald-400/15 to-cyan-400/5 border border-white/10 mb-1">
                      <p className="font-outfit font-semibold text-sm">{displayName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{levelInfo.badge} {levelInfo.name} · {user.points || 0} pts</p>
                    </div>
                    <DropdownMenuItem asChild>
                      <Link to="/perfil" className="cursor-pointer rounded-xl flex items-center gap-2">
                        <User className="w-4 h-4" /> Meu Perfil
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/qrcode" className="cursor-pointer rounded-xl flex items-center gap-2">
                        <QrCode className="w-4 h-4" /> Conectar à lixeira
                      </Link>
                    </DropdownMenuItem>
                    {/* Fase de teste: a tela da lixeira simulada está aberta a qualquer conta. */}
                    <DropdownMenuItem asChild>
                      <Link to="/lixeira" className="cursor-pointer rounded-xl flex items-center gap-2">
                        <Recycle className="w-4 h-4" /> Simulador da lixeira
                      </Link>
                    </DropdownMenuItem>
                    {user.role === "admin" && (
                      <DropdownMenuItem asChild>
                        <Link to="/confirmar" className="cursor-pointer rounded-xl flex items-center gap-2">
                          <ScanLine className="w-4 h-4" /> Confirmar descartes
                        </Link>
                      </DropdownMenuItem>
                    )}
                    {user.role === "admin" && (
                      <DropdownMenuItem asChild>
                        <Link to="/admin" className="cursor-pointer rounded-xl flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4" /> Administração
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => base44.auth.logout()}
                      className="text-destructive cursor-pointer rounded-xl flex items-center gap-2 focus:bg-destructive/10"
                    >
                      <LogOut className="w-4 h-4" /> Sair
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <button
                className="bg-primary rounded-xl px-4 h-10 text-sm font-semibold"
                onClick={() => base44.auth.redirectToLogin()}
              >
                Entrar
              </button>
            )}

            {/* Menu (mobile) */}
            <button
              aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
              className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-white"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={mobileOpen ? "x" : "menu"}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Navegação (mobile) */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden overflow-hidden border-t border-white/10"
            >
              <div className="p-3 grid grid-cols-2 gap-1.5">
                {NAV_LINKS.map((link, i) => {
                  const Icon = link.icon;
                  const active = location.pathname === link.path;
                  return (
                    <motion.div
                      key={link.path}
                      initial={{ y: 12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: i * 0.04 }}
                    >
                      <Link
                        to={link.path}
                        className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-sm font-medium border transition-colors ${
                          active
                            ? "bg-emerald-400/15 border-emerald-300/30 text-white"
                            : "bg-white/[0.03] border-white/[0.06] text-white/65 hover:text-white hover:bg-white/[0.08]"
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? "text-emerald-300" : ""}`} />
                        {link.label}
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </header>
  );
}
