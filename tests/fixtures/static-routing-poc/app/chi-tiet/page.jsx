import { Suspense } from "react";
import Detail from "./detail";
export default function Page(){return <Suspense fallback={<p>Loading</p>}><Detail/></Suspense>}
