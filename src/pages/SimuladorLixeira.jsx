import React, { useCallback, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import jsQR from "jsqr";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Camera, ScanLine, Loader2, CheckCircle2, AlertTriangle, RefreshCw, Leaf, Scale, Trophy, ArrowLeft, QrCode, Recycle,
} from "lucide-react";

const PREFIXO_QR = "GOECO-U.";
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

export default function SimuladorLixeira() {
  const { user } = useAuth();
  const videoRef = useRef(null);
  const [tentativaCamera, setTentativaCamera] = useState(0);
  const [cameraPronta, setCameraPronta] = useState(false);
  const [erroCamera, setErroCamera] = useState("");

  const [etapa, setEtapa] = useState("camera"); // camera | analisando | resultado | qr | concluido
  const [ecoponto, setEcoponto] = useState("");
  const [foto, setFoto] = useState(null);
  const [analise, setAnalise] = useState(null);
  const [quantidade, setQuantidade] = useState("1");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState(""); // mensagem durante a leitura do QR
  const [concluido, setConcluido] = useState(null);

  const { data: ecopontos = [] } = useQuery({
    queryKey: ["ecopoints-ativos"],
    queryFn: () => base44.entities.EcoPoint.filter({ active: true }, null, 100),
  });
  useEffect(() => {
    if (!ecoponto && ecopontos.length) setEcoponto(ecopontos[0].id);
  }, [ecopontos, ecoponto]);

  // Uma única webcam para as duas etapas (objeto e QR): liga ao abrir, desliga ao sair.
  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setErroCamera("O navegador não liberou a câmera. Use HTTPS (ou localhost) e um navegador atual.");
      return undefined;
    }
    let ativo = true;
    let stream;
    setCameraPronta(false);
    setErroCamera("");
    navigator.mediaDevices
      .getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then(async (s) => {
        if (!ativo) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        videoRef.current.srcObject = s;
        await videoRef.current.play().catch(() => {});
        setCameraPronta(true);
      })
      .catch(() => ativo && setErroCamera("Não foi possível abrir a webcam. Permita o acesso à câmera no navegador e tente de novo."));
    return () => { ativo = false; stream?.getTracks().forEach((t) => t.stop()); };
  }, [tentativaCamera]);

  const recomecar = useCallback(() => {
    setEtapa("camera");
    setFoto(null);
    setAnalise(null);
    setQuantidade("1");
    setErro("");
    setAviso("");
    setConcluido(null);
  }, []);

  const identificar = async () => {
    const imagem = capturarQuadro(videoRef.current);
    if (!imagem) { setErro("A câmera ainda não está pronta."); return; }
    setErro("");
    setFoto(imagem);
    setEtapa("analisando");
    try {
      const r = await base44.bin.identify({ image: imagem, eco_point_id: ecoponto || undefined });
      setAnalise(r);
      setEtapa("resultado");
    } catch (e) {
      setErro(e.message || "Falha ao identificar o objeto.");
      setEtapa("camera");
    }
  };

  const qtd = Number(quantidade);
  const qtdValida = Number.isInteger(qtd) && qtd >= 1 && qtd <= 20;

  // Etapa do QR: procura o QR pessoal nos quadros da mesma webcam e, ao achar, registra o descarte.
  useEffect(() => {
    if (etapa !== "qr" || !analise?.item_code) return undefined;
    let ativo = true;
    let ocupado = false;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    const id = setInterval(async () => {
      const v = videoRef.current;
      if (ocupado || !ativo || !v?.videoWidth) return;
      const escala = Math.min(1, 800 / v.videoWidth);
      canvas.width = Math.round(v.videoWidth * escala);
      canvas.height = Math.round(v.videoHeight * escala);
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const achado = jsQR(img.data, canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
      if (!achado?.data) return;
      if (!achado.data.startsWith(PREFIXO_QR)) { setAviso("Esse QR Code não é do GO-ECO. Use o QR da página \"QR Code\"."); return; }

      ocupado = true;
      setAviso("QR Code lido. Registrando descarte...");
      try {
        const r = await base44.bin.checkin({
          qr: achado.data,
          item_code: analise.item_code,
          quantity: qtd,
          eco_point_id: ecoponto || undefined,
        });
        if (!ativo) return;
        setConcluido(r);
        setEtapa("concluido");
      } catch (e) {
        if (!ativo) return;
        setAviso(e.message);
        await new Promise((ok) => setTimeout(ok, 2500)); // dá tempo de ler o erro antes de tentar de novo
      } finally {
        ocupado = false;
      }
    }, 250);
    return () => { ativo = false; clearInterval(id); };
  }, [etapa, analise, qtd, ecoponto]);

  // Depois de concluído, a lixeira volta sozinha para o próximo usuário.
  useEffect(() => {
    if (etapa !== "concluido") return undefined;
    const t = setTimeout(recomecar, 12000);
    return () => clearTimeout(t);
  }, [etapa, recomecar]);

  if (user && user.role !== "admin") return <Navigate to="/" replace />;

  const pontosTotal = analise?.catalog && qtdValida ? analise.catalog.points * qtd : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="font-space font-bold text-2xl flex items-center gap-2">
          <Recycle className="w-6 h-6 text-primary" /> Simulador da lixeira
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Usa a webcam como a câmera da lixeira: identifica o objeto, mostra as informações e, depois da confirmação, lê o QR Code do usuário para registrar o descarte.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Câmera */}
        <Card className="overflow-hidden">
          <CardContent className="p-0 relative bg-black">
            <video ref={videoRef} playsInline muted className="w-full aspect-video object-cover" />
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
            {etapa === "qr" && cameraPronta && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-1/2 aspect-square rounded-2xl border-4 border-emerald-400/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
              </div>
            )}
            {etapa === "analisando" && (
              <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 text-white">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="text-sm">Identificando o objeto...</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Painel da etapa */}
        <Card>
          <CardContent className="p-6 space-y-4">
            {etapa === "camera" && (
              <>
                <div>
                  <h2 className="font-space font-semibold text-lg">1. Mostre o objeto à câmera</h2>
                  <p className="text-xs text-muted-foreground mt-1">Segure um eletrônico (celular, carregador, pilha...) bem visível e iluminado e clique em identificar.</p>
                </div>
                <div className="space-y-1.5">
                  <Label>Lixeira simulada</Label>
                  <Select value={ecoponto} onValueChange={setEcoponto}>
                    <SelectTrigger><SelectValue placeholder="Escolha o ecoponto" /></SelectTrigger>
                    <SelectContent>
                      {ecopontos.map((ep) => <SelectItem key={ep.id} value={ep.id}>{ep.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {erro && <p className="flex items-start gap-2 text-sm text-destructive"><AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {erro}</p>}
                <Button className="w-full rounded-xl gap-2" disabled={!cameraPronta} onClick={identificar}>
                  <Camera className="w-4 h-4" /> Identificar objeto
                </Button>
              </>
            )}

            {etapa === "analisando" && (
              <div className="flex flex-col items-center py-10 gap-3 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Analisando a imagem...</p>
              </div>
            )}

            {etapa === "resultado" && analise && (
              <>
                <div className="flex gap-3 items-start">
                  {foto && <img src={foto} alt="Quadro analisado" className="w-24 h-24 rounded-xl object-cover flex-shrink-0" />}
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

                {!analise.accepted ? (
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
                  <div className="space-y-3 text-sm max-h-64 overflow-y-auto pr-1">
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
                    {analise.catalog && <p className="text-xs text-muted-foreground">Categoria de pontuação: {analise.catalog.item}</p>}
                  </div>
                )}

                {analise.accepted && (
                  <div className="space-y-1.5">
                    <Label htmlFor="qtd-lixeira">Quantidade de itens</Label>
                    <Input id="qtd-lixeira" type="number" min={1} max={20} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} className="w-28" />
                    {!qtdValida && <p className="text-xs text-destructive">Informe um número inteiro de 1 a 20.</p>}
                  </div>
                )}

                <div className="flex gap-2">
                  <Button variant="outline" className="rounded-xl gap-2" onClick={recomecar}>
                    <ArrowLeft className="w-4 h-4" /> Refazer
                  </Button>
                  {analise.accepted && (
                    <Button className="flex-1 rounded-xl gap-2" disabled={!qtdValida} onClick={() => { setAviso(""); setEtapa("qr"); }}>
                      <CheckCircle2 className="w-4 h-4" /> Confirmar objeto
                    </Button>
                  )}
                </div>
              </>
            )}

            {etapa === "qr" && analise && (
              <>
                <div>
                  <h2 className="font-space font-semibold text-lg flex items-center gap-2"><QrCode className="w-5 h-5 text-primary" /> 2. Mostre o QR Code</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Objeto confirmado: {qtd}x {analise.item_name || analise.catalog.item} (+{pontosTotal} pontos). Peça para o usuário abrir a página <strong>QR Code</strong> do GO-ECO no celular e mostrar à câmera.
                  </p>
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-primary/10 p-4">
                  <ScanLine className="w-5 h-5 text-primary animate-pulse" />
                  <p className="text-sm">{aviso || "Procurando QR Code..."}</p>
                </div>
                <Button variant="outline" className="rounded-xl gap-2" onClick={() => { setAviso(""); setEtapa("resultado"); }}>
                  <ArrowLeft className="w-4 h-4" /> Voltar
                </Button>
              </>
            )}

            {etapa === "concluido" && concluido && (
              <div className="text-center py-4 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-primary mx-auto" />
                <h2 className="font-space font-bold text-xl">Descarte registrado!</h2>
                <p className="text-sm">
                  <strong>{concluido.user.name}</strong> recebeu <strong className="text-primary">+{concluido.points} pontos</strong> por {concluido.quantity}x {concluido.item}.
                </p>
                {concluido.user.total_points != null && (
                  <p className="text-xs text-muted-foreground">Total do usuário: {concluido.user.total_points} pontos</p>
                )}
                <Button className="rounded-xl gap-2" onClick={recomecar}>
                  <RefreshCw className="w-4 h-4" /> Próximo descarte
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
