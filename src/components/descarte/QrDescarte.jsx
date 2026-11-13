import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

// QR gerado no próprio navegador: o código do descarte não vai para nenhum site externo.
export default function QrDescarte({ value, size = 224 }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let ativo = true;
    QRCode.toDataURL(value, { width: size * 2, margin: 1, errorCorrectionLevel: "M", color: { dark: "#064e3b", light: "#ffffff" } })
      .then((url) => ativo && setSrc(url))
      .catch(() => ativo && setSrc(""));
    return () => { ativo = false; };
  }, [value, size]);

  return (
    <div className="bg-white p-3 rounded-2xl inline-block" style={{ width: size + 24, height: size + 24 }}>
      {src && <img src={src} alt={`QR Code ${value}`} width={size} height={size} />}
    </div>
  );
}
