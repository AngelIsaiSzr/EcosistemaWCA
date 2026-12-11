import fs from "fs";

const html = fs.readFileSync(
  "c:/Users/angel/Downloads/Generador de convenios WCA.html",
  "utf8",
);
const s1 = html.indexOf('<script id="T"');
const jsonStart = html.indexOf(">", s1) + 1;
const jsonEnd = html.indexOf("</script>", jsonStart);
const json = html.slice(jsonStart, jsonEnd);
const dir = "client/public/convenios";
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/templates.json`, json);

const jsStart = html.indexOf("<script>", jsonEnd) + 8;
const jsEnd = html.lastIndexOf("</script>");
const js = html.slice(jsStart, jsEnd);
const marker = ",BASE='";
const b0 = js.indexOf(marker);
if (b0 < 0) throw new Error("BASE marker not found");
const start = b0 + marker.length;
const b1 = js.indexOf("';", start);
const b64 = js.slice(start, b1);
if (!b64.startsWith("UEs")) throw new Error("BASE is not a docx zip");
fs.writeFileSync(`${dir}/docx-base.b64`, b64);

const keys = Object.keys(JSON.parse(json));
console.log("templates", json.length, "base", b64.length);
console.log("keys", keys.join(","));
console.log("baseStarts", b64.slice(0, 12));
