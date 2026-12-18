import { RefreshCw, ShieldX } from "lucide-react";
import Link from "next/link";

export function CmsSessionState({ kind, onRetry }: { kind: "forbidden" | "unavailable"; onRetry?: () => void }) {
  const forbidden = kind === "forbidden";
  return (
    <main className="cms-auth-layout">
      <section className="cms-session-card">
        {forbidden ? <ShieldX aria-hidden="true" size={30} /> : <RefreshCw aria-hidden="true" size={30} />}
        <h1>{forbidden ? "Không có quyền truy cập" : "Hệ thống xác thực đang gián đoạn"}</h1>
        <p>{forbidden ? "Bạn đã đăng nhập nhưng không có quyền truy cập CMS. Vui lòng liên hệ quản trị viên." : "Không thể xác minh phiên lúc này. Hãy thử lại hoặc đăng nhập lại nếu phiên không khôi phục được."}</p>
        {forbidden ? <Link className="cms-button cms-button--default cms-button--size-default" href="/">Về trang chủ</Link> : <button className="cms-button cms-button--default cms-button--size-default" type="button" onClick={onRetry}>Thử lại</button>}
      </section>
    </main>
  );
}
