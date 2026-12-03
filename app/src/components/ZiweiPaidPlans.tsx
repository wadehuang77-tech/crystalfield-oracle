import { useEffect, useState } from "react";
import { checkoutApi, ziweiApi } from "../lib/api";
import { submitToEcpay } from "../lib/ecpayRedirect";

const plans = [
  ["ziwei_natal", "本命深解", "NT$399", "查看本命方案"],
  ["ziwei_decade", "十年大限深解", "NT$499", "選擇 10 年期間"],
  ["ziwei_annual", "年度流年攻略", "NT$399", "選擇流年年份"],
  ["ziwei_full", "紫微全套", "NT$999", "選擇 10 年期間與年份"],
] as const;
type Product = (typeof plans)[number][0];

export default function ZiweiPaidPlans() {
  const [snapshots, setSnapshots] = useState<
    Array<{ id: string; created_at: string; chart_json: string }>
  >([]);
  const [snapshot, setSnapshot] = useState("");
  const [product, setProduct] = useState<Product>("ziwei_natal");

  const [decade, setDecade] = useState("");
  const [year, setYear] = useState("");
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const refresh = (event?: Event) => ziweiApi.snapshots().then(r => {
      setSnapshots(r.snapshots);
      setSnapshot(previous => (event as CustomEvent<string> | undefined)?.detail ?? (r.snapshots.some(s => s.id === previous) ? previous : r.snapshots[0]?.id ?? ''));
    }).catch(() => {});
    void refresh();
    window.addEventListener('ziwei-saved', refresh);
    return () => window.removeEventListener('ziwei-saved', refresh);
  }, []);
  const decadeOptions: string[] = (() => { try { return JSON.parse(snapshots.find(s => s.id === snapshot)?.chart_json ?? '{}').limits?.map((l: {label:string}) => l.label) ?? []; } catch { return []; } })();
  const selected =
    product === "ziwei_full"
      ? `${decade}|${year}`
      : product === "ziwei_natal"
        ? "natal"
        : product === "ziwei_decade" ? decade : year;
  const choose = (p: Product) => {
    setProduct(p);
    setDecade("");
    setYear("");
    setPreview(null);
    if (p === "ziwei_natal") {

      setOpen(true);
    } else setOpen(true);
  };
  const close = () => setOpen(false);
  const previewCheckout = async () => {
    if (!snapshot || !selected || missing) return;
    setLoading(true);
    try {
      const p = await ziweiApi.checkoutPreview({
        product_code: product,
        snapshot_id: snapshot,
        period_key: selected,
      });
      if (!p.can_checkout) {
        setLoading(false);
        alert(p.reason || "目前無法解鎖");
        return;
      }
      setPreview(p);
      setLoading(false);
    } catch (e) {
      setLoading(false);
      alert(e instanceof Error ? e.message : "建立訂單失敗");
    }
  };
  const pay = async () => {
    if (!preview?.can_checkout) return;
    setLoading(true);
    try {
      const r = await checkoutApi.createOrder(product, undefined, undefined, {
        ziwei_snapshot_id: snapshot,
        ziwei_period_key: selected,
      });
      if (r.ecpay) submitToEcpay(r.ecpay, () => setLoading(false));
      else {
        setLoading(false);
        if (r.admin_unlocked) window.location.assign("/ziwei-doushu?unlocked=1");
        else alert("未取得綠界付款表單");
      }
    } catch (e) {
      setLoading(false);
      alert(e instanceof Error ? e.message : "建立訂單失敗");
    }
  };
  const missing =
    product === "ziwei_full"
      ? !decade
        ? "請選擇大限歲段"
        : !year
          ? "請選擇流年年份"
          : ""
      : product === "ziwei_decade" && !decade
        ? "請選擇大限歲段"
        : product === "ziwei_annual" && !year
          ? "請選擇流年年份"
          : "";
  return (
    <section className="mx-auto mt-8 max-w-6xl rounded-3xl border border-amber-300/20 bg-amber-950/20 p-5 text-white sm:p-8">
      <h2 className="text-2xl text-amber-100">紫微斗數深度報告</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map(([code, title, price, action]) => (
          <article
            key={code}
            className="rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <h3 className="text-lg text-amber-100">{title}</h3>
            <p className="mt-3 text-xl font-semibold">{price}</p>
            <p className="mt-2 text-sm text-purple-100/70">
              {code === "ziwei_natal"
                ? "期間：本命"
                : code === "ziwei_full"
                  ? "本命＋指定大限與流年"
                  : "請先選擇期間"}
            </p>
            <button
              type="button"
              onClick={() => choose(code)}
              className="mt-4 rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950"
            >
              {action}
            </button>
          </article>
        ))}
      </div>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-slate-900 p-6 text-white">
            <div className="flex items-center justify-between">
              <h3 className="text-xl text-amber-100">
                {plans.find((p) => p[0] === product)?.[1]}
              </h3>
              <button type="button" onClick={close} aria-label="關閉">
                ×
              </button>
            </div>
            <p className="mt-3 text-sm text-purple-100/70">
              {product === "ziwei_full" && "已包含本命深解。"}
            </p>
            <label className="mt-5 block text-sm">
              命盤
              <select
                value={snapshot}
                onChange={(e) => {
                  setSnapshot(e.target.value);
                  setDecade("");
                  setYear("");
                  setPreview(null);
                }}
                className="mt-2 w-full rounded-xl bg-slate-800 p-3"
              >
                <option value="">
                  {snapshots.length
                    ? "選擇已保存命盤"
                    : "請先登入或前往免費排盤"}
                </option>
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id.slice(0, 8)}｜
                    {new Date(s.created_at).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </label>
            {product === "ziwei_decade" || product === "ziwei_full" ? (
              <label className="mt-4 block text-sm">
                你想看哪一段 10 年？
                <select
                  value={decade}
                  onChange={(e) => { setDecade(e.target.value); setPreview(null); }}
                  className="mt-2 w-full rounded-xl bg-slate-800 p-3"
                >
                  <option value="">請選擇大限歲段</option>
                  {decadeOptions.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ) : null}
            {product === "ziwei_annual" || product === "ziwei_full" ? (
              <label className="mt-4 block text-sm">
                你想看哪一年？
                <select
                  value={year}
                  onChange={(e) => { setYear(e.target.value); setPreview(null); }}
                  className="mt-2 w-full rounded-xl bg-slate-800 p-3"
                >
                  <option value="">請選擇流年年份</option>
                  {[new Date().getFullYear(), new Date().getFullYear() + 1].map(
                    (v) => (
                      <option key={v}>{v}</option>
                    ),
                  )}
                </select>
              </label>
            ) : null}
            {missing && (
              <p className="mt-3 text-sm text-amber-300">{missing}</p>
            )}
      {preview && (
        <div className="mt-5 rounded-2xl border border-amber-300/30 p-5">
          <p>
            {preview.product.name}｜{preview.product.currency}{" "}
            {preview.product.amount}
          </p>
          <p className="mt-2 text-sm">{preview.authorization_scope}｜期間：{selected === "natal" ? "本命" : selected}</p>
          {preview.can_checkout && (
            <button
              type="button"
              onClick={pay}
              disabled={loading}
              className="mt-4 rounded-xl bg-amber-500 px-5 py-3 font-semibold text-slate-950"
            >
              {loading ? "前往綠界…" : "前往綠界付款"}
            </button>
          )}
        </div>
      )}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={close}
                className="rounded-xl border border-white/20 px-4 py-3"
              >
                返回修改
              </button>
              <button
                type="button"
                onClick={
                  product === "ziwei_natal" ? previewCheckout : previewCheckout
                }
                disabled={loading || !snapshot || Boolean(missing)}
                className="rounded-xl bg-amber-500 px-4 py-3 font-semibold text-slate-950 disabled:opacity-40"
              >
                {loading ? "確認中…" : "確認方案與期間"}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="mt-6">
        <label className="block text-sm">
          目前命盤
          <select
            value={snapshot}
            onChange={(e) => {
              setSnapshot(e.target.value);
                  setDecade("");
                  setYear("");
              setPreview(null);
            }}
            className="mt-2 w-full max-w-md rounded-xl bg-slate-900 p-3"
          >
            <option value="">
              {snapshots.length ? "選擇已保存命盤" : "請先登入並完成免費排盤"}
            </option>
            {snapshots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id.slice(0, 8)}
              </option>
            ))}
          </select>
        </label>
      </div>

    </section>
  );
}
