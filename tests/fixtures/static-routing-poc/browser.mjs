import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright-core";
import binary from "@sparticuz/chromium";
const host=spawn(process.execPath,["serve.mjs"],{env:{...process.env,PORT:"0"},stdio:["ignore","pipe","inherit"]});
let browser;
try {
  const [port]=await Promise.race([once(host.stdout,"data"),once(host,"exit").then(()=>{throw Error("Static fixture server did not start");})]);
  const origin="http://127.0.0.1:"+port.toString().trim();
  const assets=await fetch(origin+"/danh-muc/banh-ngot/index.txt");
  assert.equal(assets.status,404);
  browser=await chromium.launch({args:binary.args,executablePath:await binary.executablePath(),headless:true});
  const page=await browser.newPage();
  const responseFailures=[];
  page.on("response",r=>{if(r.status()>=400&&r.url().includes("_rsc"))responseFailures.push([new URL(r.url()).pathname,r.status()]);});
  const check=async text=>assert.equal(await page.getByRole("heading",{name:text}).waitFor({timeout:10000}).then(()=>true),true);
  for(const [url,title] of [
    ["/danh-muc/banh-ngot","Category after build"],["/danh-muc/banh-ngot/san-pham-moi","Product after build"],
    ["/tin-tuc/bai-viet-moi","Article after build"],["/theme-preview/123","Theme after build"],
    ["/danh-muc/b%C3%A1nh%20ng%E1%BB%8Dt?filter=hot","Encoded category after build"],
    ["/danh-muc/missing","Not found"],["/danh-muc/outage","Backend unavailable"],
    ["/chi-tiet?kind=category&id=banh-ngot&filter=all","Category after build"],
  ]) {
    await page.goto(origin+url);await check(title);
    if(url.includes("filter="))await page.getByText("Filter: "+(url.includes("hot")?"hot":"all"),{exact:true}).waitFor();
    await page.reload();await check(title);
    console.log("DIRECT+REFRESH PASS",url);
  }
  await page.goto(origin);
  await page.evaluate(()=>window.navigationProbe=73);
  await page.getByRole("link",{name:"Category",exact:true}).click();await check("Category after build");
  assert.equal(await page.evaluate(()=>window.navigationProbe),73);
  await page.getByRole("link",{name:"Product",exact:true}).click();await check("Product after build");
  await page.goBack();await check("Category after build");
  await page.goForward();await check("Product after build");
  console.log("Query shell Link+SPA+back+forward PASS");
  await page.goto(origin);await page.evaluate(()=>window.navigationProbe=73);
  await page.getByRole("link",{name:"Experimental legacy category"}).click();await check("Category after build");
  assert.equal(await page.evaluate(()=>window.navigationProbe===73),false);
  assert.ok(responseFailures.some(([path,status])=>path==="/danh-muc/banh-ngot/index.txt"&&status===404));
  console.log("Legacy Link preserved JS context: false (expected experimental failure)");
  console.log("Legacy RSC errors:",JSON.stringify(responseFailures));
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await mobile.goto(origin+"/chi-tiet/?kind=product&id=san-pham-moi");
  await mobile.getByRole("heading",{name:"Product after build"}).waitFor();
  await mobile.reload();
  await mobile.getByRole("heading",{name:"Product after build"}).waitFor();
  console.log("Mobile 390x844 query direct+refresh PASS");
} finally {try {await browser?.close();} finally {host.kill();}}
