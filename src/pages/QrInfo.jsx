import React from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QrCode, Recycle } from "lucide-react";

// Abre quando alguém escaneia o QR pessoal com um leitor comum (câmera do celular,
// Google Lens...). O QR só funciona na câmera da lixeira; o token fica depois do "#"
// do link, que o navegador nunca envia ao servidor.
export default function QrInfo() {
  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center">
            <QrCode className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-space font-bold text-xl">Esse QR Code é para a lixeira</h1>
          <p className="text-sm text-muted-foreground">
            Ele identifica a sua conta para a câmera da lixeira inteligente do GO-ECO. Não precisa abrir nem copiar nada:
            deixe esta tela aberta e <strong>mostre o QR Code à câmera da lixeira</strong>.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <Button asChild className="rounded-xl gap-2">
              <Link to="/qrcode"><QrCode className="w-4 h-4" /> Abrir meu QR Code</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-xl gap-2">
              <Link to="/descarte"><Recycle className="w-4 h-4" /> Ir para Descarte</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
