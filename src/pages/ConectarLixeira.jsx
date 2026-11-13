import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Camera, ScanLine, Loader2, CheckCircle2, AlertTriangle, RefreshCw, Leaf, Scale, Trophy, ArrowLeft, QrCode, Wifi, LogOut, Smartphone,
} from "lucide-react";

const ID_LEITOR = "leitor-qr-lixeira";
const RISCO = {
  Alto: "bg-red-100 text-red-700",
  Médio: "bg-yellow-100 text-yellow-700",
  Baixo: "bg-primary/10 text-primary",
};

// Foto do quadro atual do vídeo, reduzida (a rede e o Gemini não precisam de mais que ~800 px).
function capturarQuadro(video, larguraMax = 800) {
  if (!video?.videoWidth) return null;
  const escala = Math.min(1, larguraMax / video.videoWidth);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * escala);
  canvas.height = Math.round(video.videoHeight * escala);
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

/*
  Fluxo (tudo dentro do site da GO-ECO, no celular):
    inicio      → sem conexão: escanear o QR da lixeira (câmera do site ou do celular)
    scanner     → câmera do site procurando o QR da lixeira
    conectando  → valida o QR e liga a conta àquele dispositivo
    camera      → conectado: a câmera do site abre para identificar o item
    analisando  → o Gemini analisa a foto
    resultado   → informações do objeto; confirmar cadastra o descarte na conta
    registrado  → pontos entraram; outro item ou encerrar
*/
export default function ConectarLixeira() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const videoRef = useRef(null);
  const tokenLido = useRef(false);

  const [fase, setFase] = useState("inicio");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [tentativaCamera, setTentativaCamera] = useState(0);
  const [cameraPronta, setCameraPronta] = useState(false);
  const [erroCamera, setErroCamera] = useState("");
  const [foto, setFoto] = useState(null);
  const [analise, setAnalise] = useState(null);
  const [quantidade, setQuantidade] = useState("1");
  const [registrando, setRegistrando] = useState(false);
  const [ultimo, setUltimo] = useState(null);
  const [dispensada, setDispensada] = useState(null); // sessão encerrada cujo resumo o usuário fechou

  // Pergunta de tempos em tempos se a conta está conectada e o que já foi cadastrado.
  const { data: sessaoData } = useQuery({
    queryKey: ["bin-session"],
    queryFn: () => base44.discards.binSession(),
    refetchInterval: 2500,
  });
  const sessao = sessaoData?.session || null;
  const conectado = !!sessao?.active;
  const resumo = sessao && !sessao.active && sessao.items.length > 0 && sessao.id !== dispensada ? sessao : null;

  const atualizarTotais = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["me"] });
    queryClient.invalidateQueries({ queryKey: ["users"] });
    window.dispatchEvent(new Event("goeco:user-updated"));
  }, [queryClient]);

  // Conectado (por aqui ou por outro caminho) → abre a câmera. Sessão acabou → volta ao início.
  useEffect(() => {
    if (conectado && ["inicio", "scanner", "conectando"].includes(fase)) setFase("camera");
    if (!conectado && ["camera", "analisando", "resultado", "registrado"].includes(fase)) {
      setFase("inicio");
      setFoto(null);
      setAnalise(null);
      setUltimo(null);
      setAviso("A sessão com a lixeira terminou.");
    }
  }, [conectado, fase]);

  const conectar = useCallback(async (token) => {
    setFase("conectando");
    setErro("");
    setAviso("");
    try {
      await base44.discards.binConnect(token);
      await queryClient.invalidateQueries({ queryKey: ["bin-session"] });
      setFase("camera");
    } catch (e) {
      setErro(e.message || "Não foi possível conectar à lixeira.");
      setFase("inicio");
    }
  }, [queryClient]);

  // Chegou pelo link do QR (câmera comum do celular): /conectar#GOECO-L... → conecta e limpa a URL.
  useEffect(() => {
    const m = location.hash.match(/GOECO-L\.[A-Za-z0-9._-]+/);
    if (!m || tokenLido.current) return;
    tokenLido.current = true;
    navigate("/qrcode", { replace: true });
    conectar(m[0]);
  }, [location.hash, navigate, conectar]);

  // ── Escanear o QR da lixeira com a câmera do próprio site ──
  useEffect(() => {
    if (fase !== "scanner") return undefined;
    let ativo = true;
    const leitor = new Html5Qrcode(ID_LEITOR);
    setErroCamera("");
    leitor.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 240, height: 240 } },
      (texto) => {
        const m = texto.match(/GOECO-L\.[A-Za-z0-9._-]+/);
        if (!m) { setAviso("Esse QR Code não é de uma lixeira GO-ECO."); return; }
        if (!ativo) return;
        ativo = false;
        conectar(m[0]);
      },
      () => {}
    ).then(() => {
      if (!ativo) leitor.stop().then(() => leitor.clear()).catch(() => {});
    }).catch(() => {
      if (!ativo) return;
      setErroCamera("Não foi possível abrir a câmera. Permita o acesso à câmera no navegador, ou escaneie o QR com a câmera do celular.");
      setFase("inicio");
    });
    return () => {
      ativo = false;
      const parar = () => leitor.clear();
      leitor.isScanning ? leitor.stop().then(parar).catch(parar) : parar();
    };
  }, [fase, conectar]);

  // ── Câmera do site para identificar o item (só enquanto precisa) ──
  const precisaCamera = fase === "camera" || fase === "analisando";
  useEffect(() => {
    if (!precisaCamera) return undefined;
    if (!navigator.mediaDevices?.getUserMedia) {
      setErroCamera("O navegador não liberou a câmera. Abra o site por HTTPS em um navegador atual.");
      return undefined;
    }
    let ativo = true;
    let stream;
    setCameraPronta(false);
    setErroCamera("");
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then(async (s) => {
        if (!ativo) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          await videoRef.current.play().catch(() => {});
        }
        setCameraPronta(true);
      })
      .catch(() => ativo && setErroCamera("Não foi possível abrir a câmera. Permita o acesso à câmera no navegador e toque em \"Tentar de novo\"."));
    return () => { ativo = false; stream?.getTracks().forEach((t) => t.stop()); };
  }, [precisaCamera, tentativaCamera]);

  const sessaoPerdida = (mensagem) => {
    queryClient.invalidateQueries({ queryKey: ["bin-session"] });
    setFase("inicio");
    setAviso(mensagem);
  };

  const identificar = async () => {
    const imagem = capturarQuadro(videoRef.current);
    if (!imagem) { setErro("A câmera ainda não está pronta."); return; }
    setErro("");
    setFoto(imagem);
    setFase("analisando");
    try {
      const r = await base44.discards.binIdentify(imagem);
      setAnalise(r);
      setQuantidade(String(r.quantity || 1)); // começa pela quantidade que a câmera contou
      setFase("resultado");
    } catch (e) {
      if (/não está conectado/i.test(e.message)) return sessaoPerdida(e.message);
      setErro(e.message || "Falha ao identificar o objeto.");
      setFase("camera");
    }
  };

  // A quantidade não passa do que a câmera contou na foto (o servidor confere de novo).
  const maxQtd = analise?.max_quantity || 1;
  const qtd = Number(quantidade);
  const qtdValida = Number.isInteger(qtd) && qtd >= 1 && qtd <= maxQtd;

  const confirmar = async () => {
    if (!analise?.identification_token || !qtdValida || registrando) return;
    setRegistrando(true);
    setErro("");
    try {
      // O item vem da identificação assinada pelo servidor, não do navegador.
      const r = await base44.discards.binItem({ identification_token: analise.identification_token, quantity: qtd });
      setUltimo(r);
      setFase("registrado");
      queryClient.invalidateQueries({ queryKey: ["bin-session"] });
      atualizarTotais();
    } catch (e) {
      if (/Sessão encerrada|expirada/i.test(e.message)) sessaoPerdida(e.message);
      else setErro(e.message);
    } finally {
      setRegistrando(false);
    }
  };

  const outroItem = () => {
    setFase("camera");
    setFoto(null);
    setAnalise(null);
    setQuantidade("1");
    setUltimo(null);
    setErro("");
  };

  const desconectar = async () => {
    try {
      await base44.discards.endBinSession();
    } finally {
      queryClient.invalidateQueries({ queryKey: ["bin-session"] });
      setFase("inicio");
      setFoto(null);
      setAnalise(null);
      setUltimo(null);
      setAviso("");
    }
  };

  const pontosTotal = analise?.catalog && qtdValida ? analise.catalog.points * qtd : 0;

  return (
    <div className="max-w-lg mx-auto px-4 py-8 space-y-5">
      <div className="text-center">
        <h1 className="font-space font-bold text-2xl mb-1">Conectar à lixeira</h1>
        <p className="text-sm text-muted-foreground">Escaneie o QR Code da lixeira, mostre o item à câmera e ganhe pontos</p>
      </div>

      {/* Conectado: resumo da sessão */}
      {conectado && (
        <div className="flex items-center justify-between rounded-2xl bg-primary/10 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <Wifi className="w-5 h-5 text-primary flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Conectado à lixeira</p>
              <p className="font-semibold truncate">{sessao.eco_point_name || "GO-ECO"}</p>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-xs text-muted-foreground">{sessao.items.length} {sessao.items.length === 1 ? "item" : "itens"}</p>
            <p className="font-space font-bold text-primary">+{sessao.total_points} pts</p>
          </div>
        </div>
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {/* Vídeo da câmera do site (identificação do item) */}
          {precisaCamera && (
            <div className="relative bg-black">
              <video ref={videoRef} playsInline muted className="w-full aspect-[4/3] object-cover" />
              {!cameraPronta && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                  {erroCamera ? (
                    <>
                      <AlertTriangle className="w-8 h-8 text-yellow-400" />
                      <p className="text-sm">{erroCamera}</p>
                      <Button variant="outline" size="sm" onClick={() => setTentativaCamera((n) => n + 1)} className="gap-2 text-foreground">
                        <RefreshCw className="w-4 h-4" /> Tentar de novo
                      </Button>
                    </>
                  ) : (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  )}
                </div>
              )}
              {fase === "analisando" && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 text-white">
                  <Loader2 className="w-8 h-8 animate-spin" />
                  <p className="text-sm">Identificando o objeto...</p>
                </div>
              )}
            </div>
          )}

          {/* Leitor de QR (câmera do site) */}
          {fase === "scanner" && <div id={ID_LEITOR} className="w-full bg-black" />}

          <div className="p-6 space-y-4">
            {fase === "inicio" && (
              resumo ? (
                <div className="text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-primary mx-auto" />
                  <p className="font-space font-bold text-xl">Sessão encerrada</p>
                  <p className="text-sm text-muted-foreground">
                    {resumo.items.length} {resumo.items.length === 1 ? "item cadastrado" : "itens cadastrados"}:{" "}
                    <strong className="text-primary">+{resumo.total_points} pontos</strong> na sua conta.
                  </p>
                  <Button size="sm" className="rounded-xl" onClick={() => setDispensada(resumo.id)}>Conectar de novo</Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-center space-y-2">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center">
                      <QrCode className="w-7 h-7 text-primary" />
                    </div>
                    <p className="font-semibold">Escaneie o QR Code da lixeira</p>
                    <p className="text-xs text-muted-foreground">
                      Ele aparece na tela da lixeira. Ao escanear, sua conta é conectada àquele dispositivo e a câmera abre aqui mesmo, no site.
                    </p>
                  </div>
                  {(erro || erroCamera || aviso) && (
                    <p className={`flex items-start gap-2 text-sm ${erro || erroCamera ? "text-destructive" : "text-muted-foreground"}`}>
                      <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {erro || erroCamera || aviso}
                    </p>
                  )}
                  <Button className="w-full rounded-xl gap-2" onClick={() => { setErro(""); setAviso(""); setFase("scanner"); }}>
                    <ScanLine className="w-4 h-4" /> Escanear QR Code
                  </Button>
                  <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5" /> Também funciona com a câmera comum do celular
                  </p>
                </div>
              )
            )}

            {fase === "scanner" && (
              <div className="space-y-3">
                <p className="text-sm text-center">{aviso || "Aponte para o QR Code na tela da lixeira"}</p>
                <Button variant="outline" className="w-full rounded-xl" onClick={() => { setAviso(""); setFase("inicio"); }}>Cancelar</Button>
              </div>
            )}

            {fase === "conectando" && (
              <div className="flex flex-col items-center py-6 gap-3 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Conectando sua conta à lixeira...</p>
              </div>
            )}

            {fase === "camera" && (
              <div className="space-y-3">
                <div className="text-center">
                  <p className="font-space font-semibold text-lg">Mostre o item à câmera</p>
                  <p className="text-xs text-muted-foreground mt-1">Segure um eletrônico (celular, carregador, pilha...) bem visível e iluminado.</p>
                </div>
                {erro && <p className="flex items-start gap-2 text-sm text-destructive"><AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {erro}</p>}
                <Button className="w-full rounded-xl gap-2" disabled={!cameraPronta} onClick={identificar}>
                  <Camera className="w-4 h-4" /> Identificar objeto
                </Button>
                <Button variant="ghost" size="sm" className="w-full gap-2" onClick={desconectar}>
                  <LogOut className="w-4 h-4" /> Desconectar da lixeira
                </Button>
              </div>
            )}

            {fase === "resultado" && analise && (
              <>
                <div className="flex gap-3 items-start">
                  {foto && <img src={foto} alt="Foto analisada" className="w-24 h-24 rounded-xl object-cover flex-shrink-0" />}
                  <div className="min-w-0">
                    <h2 className="font-space font-semibold text-lg leading-tight">
                      {analise.is_electronic ? (analise.item_name || "Objeto eletrônico") : "Nenhum eletrônico identificado"}
                    </h2>
                    {analise.brand_model && <p className="text-xs text-muted-foreground">{analise.brand_model}</p>}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {analise.category && <Badge variant="secondary" className="text-xs">{analise.category}</Badge>}
                      {analise.confidence != null && <Badge variant="secondary" className="text-xs">{analise.confidence}% de confiança</Badge>}
                      {analise.risk_level && <Badge className={`${RISCO[analise.risk_level] || "bg-muted"} text-xs`}>Risco {analise.risk_level}</Badge>}
                    </div>
                  </div>
                </div>

                {!analise.accepted || !analise.identification_token ? (
                  <p className="flex items-start gap-2 text-sm text-yellow-600">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    {analise.is_electronic
                      ? "Esse tipo de item não é aceito por esta lixeira."
                      : "Não vi um objeto eletrônico na imagem. Aproxime o item e tente de novo."}
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { icon: Trophy, rotulo: "pontos", valor: pontosTotal },
                      { icon: Leaf, rotulo: "kg CO₂", valor: (analise.catalog.co2 * (qtdValida ? qtd : 1)).toFixed(2) },
                      { icon: Scale, rotulo: "kg", valor: (analise.catalog.weight_kg * (qtdValida ? qtd : 1)).toFixed(2) },
                    ].map(({ icon: Icon, rotulo, valor }) => (
                      <div key={rotulo} className="rounded-xl bg-primary/10 p-3">
                        <Icon className="w-4 h-4 text-primary mx-auto mb-1" />
                        <p className="font-space font-bold text-lg">{valor}</p>
                        <p className="text-[11px] text-muted-foreground">{rotulo}</p>
                      </div>
                    ))}
                  </div>
                )}

                {analise.is_electronic && (
                  <div className="space-y-3 text-sm max-h-60 overflow-y-auto pr-1">
                    {analise.condition && <p><span className="text-muted-foreground">Estado: </span>{analise.condition}</p>}
                    {analise.risk_description && <p><span className="text-muted-foreground">Risco ambiental: </span>{analise.risk_description}</p>}
                    {analise.materials.length > 0 && (
                      <div>
                        <p className="text-muted-foreground mb-1">Materiais</p>
                        <div className="flex flex-wrap gap-1.5">{analise.materials.map((m) => <Badge key={m} variant="secondary" className="text-xs">{m}</Badge>)}</div>
                      </div>
                    )}
                    {analise.how_to_discard.length > 0 && (
                      <div>
                        <p className="text-muted-foreground mb-1">Como descartar</p>
                        <ol className="list-decimal pl-5 space-y-0.5">{analise.how_to_discard.map((p) => <li key={p}>{p}</li>)}</ol>
                      </div>
                    )}
                    {analise.can_reuse && analise.reuse_suggestion && <p><span className="text-muted-foreground">Reutilização: </span>{analise.reuse_suggestion}</p>}
                    {analise.eco_tip && <p className="text-primary">{analise.eco_tip}</p>}
                  </div>
                )}

                {analise.accepted && analise.identification_token && (
                  <div className="space-y-1.5">
                    <Label htmlFor="qtd-item">Quantidade de itens</Label>
                    <Input id="qtd-item" type="number" inputMode="numeric" min={1} max={maxQtd} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} className="w-28" />
                    <p className="text-xs text-muted-foreground">A câmera contou {maxQtd} {maxQtd === 1 ? "unidade" : "unidades"} na foto.</p>
                    {!qtdValida && <p className="text-xs text-destructive">Informe um número inteiro de 1 a {maxQtd}.</p>}
                  </div>
                )}

                {erro && <p className="flex items-start gap-2 text-sm text-destructive"><AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {erro}</p>}

                <div className="flex gap-2">
                  <Button variant="outline" className="rounded-xl gap-2" disabled={registrando} onClick={outroItem}>
                    <ArrowLeft className="w-4 h-4" /> Refazer
                  </Button>
                  {analise.accepted && analise.identification_token && (
                    <Button className="flex-1 rounded-xl gap-2" disabled={!qtdValida || registrando} onClick={confirmar}>
                      {registrando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      Confirmar e cadastrar
                    </Button>
                  )}
                </div>
              </>
            )}

            {fase === "registrado" && ultimo && (
              <div className="text-center py-2 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-primary mx-auto" />
                <h2 className="font-space font-bold text-xl">Descarte cadastrado!</h2>
                <p className="text-sm">
                  <strong className="text-primary">+{ultimo.points} pontos</strong> por {ultimo.quantity}x {ultimo.item}.
                </p>
                {ultimo.user.total_points != null && (
                  <p className="text-xs text-muted-foreground">Você agora tem {ultimo.user.total_points} pontos</p>
                )}
                <div className="flex justify-center gap-2">
                  <Button className="rounded-xl gap-2" onClick={outroItem}><Camera className="w-4 h-4" /> Outro item</Button>
                  <Button variant="outline" className="rounded-xl gap-2" onClick={desconectar}><LogOut className="w-4 h-4" /> Encerrar</Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Itens já cadastrados nesta sessão */}
      {conectado && sessao.items.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-2">Cadastrados nesta sessão</p>
            <ul className="space-y-1.5">
              {sessao.items.map((i) => (
                <li key={i.id} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary" /> {i.quantity}x {i.item}</span>
                  <span className="font-space font-bold text-primary">+{i.points}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
