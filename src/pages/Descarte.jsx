import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Recycle, MapPin, QrCode, AlertTriangle, CheckCircle2, Loader2, Trophy, Leaf, Scale, Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import QrDescarte from "@/components/descarte/QrDescarte";
import { getLevelInfo } from "@/lib/levels";
import { motion, AnimatePresence } from "framer-motion";

const PASSOS = [
  "Separe o equipamento e apague seus dados pessoais",
  "Registre aqui o que vai descartar: será gerado um QR Code",
  "Leve o item a um ecoponto e mostre o QR Code ao responsável",
  "Após a confirmação, seus pontos e seu impacto são atualizados",
];

const STATUS = {
  pendente: { texto: "Aguardando confirmação", classe: "bg-yellow-100 text-yellow-700" },
  confirmado: { texto: "Confirmado", classe: "bg-primary/10 text-primary" },
  expirado: { texto: "Expirado", classe: "bg-muted text-muted-foreground" },
};

const EVITAR = [
  "Jogar eletrônicos no lixo comum",
  "Abrir ou queimar baterias e pilhas",
  "Deixar equipamentos em calçadas ou terrenos",
];

const SEM_ECOPONTO = "nenhum";

const formatarData = (iso) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });

export default function Descarte() {
  const queryClient = useQueryClient();
  const [itemCode, setItemCode] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const [ecoponto, setEcoponto] = useState(SEM_ECOPONTO);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [qrAberto, setQrAberto] = useState(null); // descarte pendente cujo QR está na tela

  const { data: me } = useQuery({ queryKey: ["me"], queryFn: () => base44.auth.me() });
  const { data: catalogo = [] } = useQuery({ queryKey: ["descarte-catalogo"], queryFn: () => base44.discards.catalog() });
  const { data: ecopontos = [] } = useQuery({
    queryKey: ["ecopoints-ativos"],
    queryFn: () => base44.entities.EcoPoint.filter({ active: true }, null, 100),
  });
  const { data: historico = [] } = useQuery({
    queryKey: ["descartes"],
    queryFn: () => base44.discards.list(10),
    // Enquanto houver descarte aguardando, confere se o ecoponto já confirmou.
    refetchInterval: (query) => (query.state.data?.some((d) => d.status === "pendente") ? 10000 : false),
  });

  const item = catalogo.find((c) => c.code === itemCode);
  const qtd = Number(quantidade);
  const qtdValida = Number.isInteger(qtd) && qtd >= 1 && qtd <= 20;
  const previa = item && qtdValida ? item.points * qtd : 0;
  const nivel = getLevelInfo(me?.points || 0);
  const pontosPendentes = historico.filter((d) => d.status === "pendente").reduce((s, d) => s + d.points, 0);

  const atualizarTotais = () => {
    queryClient.invalidateQueries({ queryKey: ["me"] });
    // Navbar, ranking e painéis de impacto leem os totais do usuário
    queryClient.invalidateQueries({ queryKey: ["users"] });
    window.dispatchEvent(new Event("goeco:user-updated"));
  };

  // Quando um descarte pendente vira confirmado (pelo admin, em outro aparelho),
  // atualiza pontos e totais sem o usuário precisar recarregar a página.
  const confirmadosAntes = useRef(null);
  useEffect(() => {
    const n = historico.filter((d) => d.status === "confirmado").length;
    if (confirmadosAntes.current !== null && n > confirmadosAntes.current) {
      atualizarTotais();
      setQrAberto((aberto) => (aberto && historico.find((d) => d.id === aberto.id)?.status !== "pendente" ? null : aberto));
    }
    confirmadosAntes.current = n;
  }, [historico]);

  const registrar = async (e) => {
    e.preventDefault();
    if (!item || !qtdValida || enviando) return;
    setEnviando(true);
    setErro("");
    setQrAberto(null);
    try {
      const { discard } = await base44.discards.create({
        item_code: item.code,
        quantity: qtd,
        eco_point_id: ecoponto === SEM_ECOPONTO ? undefined : ecoponto,
      });
      setQrAberto(discard);
      queryClient.invalidateQueries({ queryKey: ["descartes"] });
      setItemCode("");
      setQuantidade("1");
      setEcoponto(SEM_ECOPONTO);
    } catch (err) {
      setErro(err.message || "Não foi possível registrar o descarte. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  };

  const cancelar = async (d) => {
    try {
      await base44.discards.cancel(d.id);
      if (qrAberto?.id === d.id) setQrAberto(null);
      queryClient.invalidateQueries({ queryKey: ["descartes"] });
    } catch (err) {
      setErro(err.message || "Não foi possível cancelar o descarte.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Recycle className="w-7 h-7 text-primary" />
        </div>
        <h1 className="font-space font-bold text-3xl mb-2">Descarte</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Registre o lixo eletrônico que você descartou, ganhe pontos e acompanhe seu impacto.
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-6">
          <Button asChild variant="outline" className="rounded-xl gap-2">
            <Link to="/mapa"><MapPin className="w-4 h-4" /> Ver ecopontos</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-xl gap-2">
            <Link to="/qrcode"><QrCode className="w-4 h-4" /> Meu QR Code</Link>
          </Button>
        </div>
      </motion.div>

      {/* Resumo do usuário */}
      {me && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              icon: Trophy, rotulo: "Pontos", valor: `${me.points || 0}`,
              extra: pontosPendentes > 0 ? `+${pontosPendentes} aguardando confirmação` : `${nivel.badge} ${nivel.name}`,
            },
            { icon: Recycle, rotulo: "Descartes", valor: `${me.total_discards || 0}` },
            { icon: Scale, rotulo: "Peso (kg)", valor: (Number(me.total_weight_kg) || 0).toFixed(1) },
            { icon: Leaf, rotulo: "CO₂ evitado (kg)", valor: (Number(me.co2_saved_kg) || 0).toFixed(1) },
          ].map(({ icon: Icon, rotulo, valor, extra }) => (
            <Card key={rotulo}>
              <CardContent className="p-4">
                <Icon className="w-4 h-4 text-primary mb-2" />
                <p className="font-space font-bold text-2xl">{valor}</p>
                <p className="text-xs text-muted-foreground">{rotulo}</p>
                {extra && <p className="text-xs text-primary mt-1">{extra}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Registrar descarte */}
      <section className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardContent className="p-6">
            <h2 className="font-space font-semibold text-xl mb-1">Registrar descarte</h2>
            <p className="text-xs text-muted-foreground mb-5">
              Informe o que vai descartar. Você recebe um QR Code para mostrar no ecoponto, e os pontos entram quando o descarte for confirmado.
            </p>

            <form onSubmit={registrar} className="space-y-4">
              <div className="space-y-1.5">
                <Label>O que você descartou?</Label>
                <Select value={itemCode} onValueChange={setItemCode}>
                  <SelectTrigger><SelectValue placeholder="Escolha o tipo de item" /></SelectTrigger>
                  <SelectContent>
                    {catalogo.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.item} — {c.points} pts</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="quantidade">Quantidade</Label>
                  <Input
                    id="quantidade"
                    type="number"
                    min={1}
                    max={20}
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Ecoponto (opcional)</Label>
                  <Select value={ecoponto} onValueChange={setEcoponto}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SEM_ECOPONTO}>Não informar</SelectItem>
                      {ecopontos.map((ep) => (
                        <SelectItem key={ep.id} value={ep.id}>{ep.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {!qtdValida && quantidade !== "" && (
                <p className="text-xs text-destructive">A quantidade deve ser um número inteiro de 1 a 20.</p>
              )}

              {previa > 0 && (
                <div className="flex items-center justify-between rounded-xl bg-primary/10 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Você ganha após a confirmação</span>
                  <span className="font-space font-bold text-primary text-lg">+{previa} pts</span>
                </div>
              )}

              {erro && (
                <p className="flex items-start gap-2 text-sm text-destructive">
                  <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {erro}
                </p>
              )}

              <Button type="submit" className="w-full rounded-xl gap-2" disabled={!item || !qtdValida || enviando}>
                {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {enviando ? "Registrando..." : "Gerar QR Code do descarte"}
              </Button>
            </form>

            <AnimatePresence>
              {qrAberto && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-5 rounded-xl border border-primary/30 bg-primary/5 p-5 text-center"
                >
                  <p className="font-semibold text-sm flex items-center justify-center gap-2">
                    <QrCode className="w-4 h-4 text-primary" /> Mostre este QR Code no ecoponto
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 mb-4">
                    {qrAberto.quantity}x {qrAberto.item} · +{qrAberto.points} pontos após a confirmação
                  </p>
                  <QrDescarte value={qrAberto.code} />
                  <p className="font-mono text-sm tracking-wider mt-3">{qrAberto.code}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Se a câmera não ler, informe este código ao responsável. Válido por 7 dias.
                  </p>
                  <Button variant="ghost" size="sm" className="mt-3" onClick={() => setQrAberto(null)}>Fechar</Button>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Histórico */}
        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            <h2 className="font-space font-semibold text-xl mb-4">Seus últimos descartes</h2>
            {historico.length === 0 ? (
              <p className="text-sm text-muted-foreground">Você ainda não registrou nenhum descarte.</p>
            ) : (
              <div className="space-y-3">
                {historico.map((d) => {
                  const st = STATUS[d.status] || STATUS.pendente;
                  return (
                    <div key={d.id} className="border-b last:border-0 pb-3 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{d.quantity}x {d.item}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatarData(d.created_date)}{d.eco_point_name ? ` · ${d.eco_point_name}` : ""}
                          </p>
                        </div>
                        <span className={`font-space font-bold text-sm flex-shrink-0 ${d.status === "confirmado" ? "text-primary" : "text-muted-foreground"}`}>
                          +{d.points}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <Badge className={`${st.classe} text-xs`}>{st.texto}</Badge>
                        {d.status === "pendente" && (
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setQrAberto(d)}>Ver QR</Button>
                            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive" onClick={() => cancelar(d)}>Cancelar</Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Guia */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="font-space font-semibold text-xl mb-4">Como funciona</h2>
          <div className="space-y-3">
            {PASSOS.map((texto, i) => (
              <div key={texto} className="flex items-center gap-4 bg-card border rounded-xl p-4">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                  {i + 1}
                </div>
                <p className="text-sm font-medium">{texto}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-space font-semibold text-xl mb-4">O que evitar</h2>
          <Card>
            <CardContent className="p-5 space-y-3">
              {EVITAR.map((texto) => (
                <div key={texto} className="flex items-start gap-3">
                  <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <p className="text-sm">{texto}</p>
                </div>
              ))}
              <div className="flex items-start gap-3 pt-3 border-t">
                <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <p className="text-sm text-muted-foreground">
                  Descartando no ecoponto, os materiais são encaminhados para reciclagem e você ainda acumula pontos.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
