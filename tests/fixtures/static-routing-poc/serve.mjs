import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const entries = new Map([
  ["category/banh-ngot","Category after build"],
  ["product/san-pham-moi","Product after build"],
  ["article/bai-viet-moi","Article after build"],
  ["theme/123","Theme after build"],
  ["category/bánh ngọt","Encoded category after build"],
]);
const root = resolve("out");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".txt":"text/plain"};
const server = createServer(async (req,res)=>{
  let pathname;
  try {
    const url=new URL(req.url,"http://localhost");
    pathname=decodeURIComponent(url.pathname);
    if (pathname==="/fixture-api") {
      const id=url.searchParams.get("id");
      const title=entries.get(url.searchParams.get("kind")+"/"+id);
      res.writeHead(id==="outage"?503:title?200:404,{"Content-Type":"application/json"});
      return res.end(JSON.stringify({title}));
    }
    if (pathname==="/chi-tiet") {res.writeHead(308,{Location:"/chi-tiet/"+url.search});return res.end();}
    // Experimental rewrite: HTML only, no RSC alias or private Next assumptions.
    if (/^\/(?:danh-muc|tin-tuc|theme-preview)\//.test(pathname) && !extname(pathname)) pathname="/chi-tiet/";
    const file=resolve(root,"."+pathname+(pathname.endsWith("/")?"index.html":""));
    if (!file.startsWith(root+sep)) throw Error("invalid path");
    const body=await readFile(file);
    res.writeHead(200,{"Content-Type":mime[extname(file)]??"application/octet-stream"});
    res.end(body);
  } catch {
    res.writeHead(404,{"Content-Type":"text/plain"}).end("Not found");
  }
});
server.listen(Number(process.env.PORT??4176),"127.0.0.1",()=>{console.log(server.address().port);});
