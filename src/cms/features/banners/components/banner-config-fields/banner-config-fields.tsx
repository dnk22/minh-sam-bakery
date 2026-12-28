"use client";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { BANNER_TRANSITIONS, normalizeBannerConfig, type BannerConfig, type BannerTransition } from "@/lib/banner/banner-config";
import type { BannerFormValues } from "../../types";
export function BannerConfigFields({ form }: { form: UseFormReturn<BannerFormValues> }) {
  const position = useWatch({ control: form.control, name: "position" });
  const raw = useWatch({ control: form.control, name: "bannerConfig" });
  if (!position || position === "products_hero") return null;
  const config = normalizeBannerConfig(position, raw);
  const update = (patch: Partial<BannerConfig>) => form.setValue("bannerConfig", normalizeBannerConfig(position, { ...config, ...patch }), { shouldDirty: true, shouldValidate: true });
  const hero = position === "home_hero";
  return <section><h3>Cài đặt hiển thị</h3>
    {hero ? <><label>Độ hiển thị ảnh: {Math.round((config.opacity ?? 1)*100)}% <input type="range" min={20} max={100} step={5} value={(config.opacity ?? 1)*100} onChange={e => update({opacity: Number(e.target.value)/100})}/></label>
    <label><input type="checkbox" checked={config.showContent} onChange={e => update(e.target.checked ? {showContent:true} : {showContent:false,opacity:1,overlayOpacity:0})}/> Hiển thị text và CTA</label></> :
    <label><input type="checkbox" checked={config.showCaption} onChange={e => update({showCaption:e.target.checked})}/> Hiển thị chú thích ảnh</label>}
    {(hero || config.showCaption) && <label>Độ tối lớp phủ: {Math.round(config.overlayOpacity*100)}% <input type="range" min={0} max={100} step={5} value={config.overlayOpacity*100} onChange={e => update({overlayOpacity:Number(e.target.value)/100})}/></label>}
    <label>Hiệu ứng <select value={config.transition} onChange={e => update({transition:e.target.value as BannerTransition,transitionDurationMs:800})}>{BANNER_TRANSITIONS.map(effect => <option key={effect} value={effect}>{effect}</option>)}</select></label>
    <label>Thời gian hiển thị (giây) <input type="range" min={2} max={15} step={1} value={config.intervalMs/1000} onChange={e => update({intervalMs:Number(e.target.value)*1000})}/> {config.intervalMs/1000}s</label>
    {config.transition !== "none" && <label>Thời gian chuyển cảnh <input type="range" min={200} max={2000} step={100} value={config.transitionDurationMs} onChange={e => update({transitionDurationMs:Number(e.target.value)})}/> {config.transitionDurationMs}ms</label>}
    <p>Hiệu ứng carousel chỉ áp dụng khi có ít nhất hai banner tại cùng vị trí.</p>
  </section>;
}
