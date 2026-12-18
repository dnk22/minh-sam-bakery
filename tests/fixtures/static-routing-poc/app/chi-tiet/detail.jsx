"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect,useState,useSyncExternalStore } from "react";
const subscribe=()=>()=>{};
const browserPath=()=>window.location.pathname;
const serverPath=()=>"";
export default function Detail(){
  const p=useSearchParams(), filter=p.get("filter");
  const path=useSyncExternalStore(subscribe,browserPath,serverPath);
  const parts=path.split("/").filter(Boolean);
  let legacyId=null;
  try {legacyId=decodeURIComponent(parts.at(-1)??"")||null;}catch{}
  const legacyKind=parts[0]==="danh-muc"?(parts.length===3?"product":"category"):parts[0]==="tin-tuc"?"article":parts[0]==="theme-preview"?"theme":null;
  const kind=p.get("kind")??legacyKind, id=p.get("id")??(legacyKind?legacyId:null);
  const [result,set]=useState(null); const key=JSON.stringify([kind,id]);
  useEffect(()=>{
    if (!kind||!id) return;
    const c=new AbortController();
    fetch("/fixture-api?"+new URLSearchParams({kind,id}),{signal:c.signal}).then(async (r)=> {
      set({key,text:r.status===404?"Not found":r.ok?(await r.json()).title:"Backend unavailable"});
    }).catch(()=>{if(!c.signal.aborted)set({key,text:"Backend unavailable"})});
    return ()=>c.abort();
  },[kind,id,key]);
  return <main><h1>{!kind||!id?"Invalid identifier":result?.key===key?result.text:"Loading"}</h1>
  <p>Filter: {filter}</p><Link href="/">Home</Link><br/><Link href="/chi-tiet/?kind=product&id=san-pham-moi">Product</Link></main>
}
