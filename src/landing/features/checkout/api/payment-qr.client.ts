import { qrPaymentSchema } from "../../../../lib/contracts/qr-payment/qr-payment.schema.ts";
import { QR_PAYMENT_KEY, readQrPaymentValue } from "../../../../lib/contracts/qr-payment/qr-payment-data.ts";
import { browserAssetBase, publicApi } from "../../../../lib/api/browser-public.ts";
import { resolveBackendAssetUrl } from "../../../../lib/api/asset-url.ts";

function isQrRecord(value: unknown): value is { key: string; value: string } {
  return !!value && typeof value === "object" && "key" in value && value.key === QR_PAYMENT_KEY && "value" in value && typeof value.value === "string";
}

export async function getPaymentQr(signal: AbortSignal) {
  const response = await publicApi({ path: "/api/v1/public/p-con/qr", cache: "no-store", signal, timeoutMs: 15_000, validate: isQrRecord });
  if (response.code !== 200) throw new Error("Payment QR unavailable");
  const parsed = qrPaymentSchema.parse(readQrPaymentValue(response.data.value));
  const qrImageUrl = resolveBackendAssetUrl(parsed.qrImageUrl, browserAssetBase() ?? "");
  if (!qrImageUrl || (globalThis.location?.protocol === "https:" && !qrImageUrl.startsWith("https:"))) throw new Error("Invalid payment QR URL");
  return { ...parsed, qrImageUrl };
}
