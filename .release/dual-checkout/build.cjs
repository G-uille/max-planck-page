// Build against the restored animated site. Its complete original sources
// are unavailable; retain the published gallery, certificates and enrollment form.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");
const acorn = require("acorn");
const esbuild = require("esbuild");
const root = path.resolve(__dirname, "../..");
const [base, out] = process.argv.slice(2);
const hash = (data) => crypto.createHash("sha256").update(data).digest("hex");
async function build() {
  const oldAsset = "assets/index-5ynKhJp_.js";
  let bundle = fs.readFileSync(path.join(base, oldAsset), "utf8");
  assert.equal(
    hash(bundle),
    "cd35e3812cde281993f3b101b4e179d831ac03226771fed8172a7e63e4d62d5e",
  );
  const component = await esbuild.build({
    absWorkingDir: root,
    stdin: {
      contents: `export { default as Options } from "./src/components/courses/CourseOptions";
      export { CheckoutFrame as Frame, CheckoutAction as Action } from "./src/components/courses/CheckoutFrame";
      export { default as Page } from "./src/pages/cursos/[slugCurso]/PurchasePage";`,
      resolveDir: root,
    },
    bundle: true,
    write: false,
    format: "iife",
    globalName: "mpDual",
    tsconfigRaw: { compilerOptions: { jsx: "react-jsx" } },
    jsx: "automatic",
    target: "es2020",
    plugins: [
      {
        name: "published-bindings",
        setup(build) {
          const bindings = {
            react:
              "export default b; export const useState=b.useState,useEffect=b.useEffect;",
            "react/jsx-runtime":
              "export const jsx=p.jsx,jsxs=p.jsxs,Fragment=p.Fragment;",
            "react-router-dom": "export const Link=It,useParams=US;",
            material: "export const Button=xu,CircularProgress=GC,Checkbox=Z1;",
            MUIInput: "export default Ks;",
            "use-public-courses": "export default fl;",
            global: "export const global=jg;",
          };
          build.onResolve(
            {
              filter:
                /^(react|react\/jsx-runtime|react-router-dom)$|\/use-public-courses$|\/config\/global$|@mui\/material$|\/common\/MUIInput$/,
            },
            (args) => ({
              path:
                args.path.split("/").slice(-1)[0] === "jsx-runtime"
                  ? args.path
                  : args.path.split("/").pop(),
              namespace: "published",
            }),
          );
          build.onLoad({ filter: /.*/, namespace: "published" }, (args) => ({
            contents: bindings[args.path],
          }));
        },
      },
    ],
    loader: { ".css": "empty" },
  });
  function at(anchor) {
    assert.equal(bundle.split(anchor).length, 2, anchor);
    return bundle.indexOf(anchor);
  }
  // The original mobile and desktop enrollment controls share one state.
  const consent = "Acepto recibir notificaciones sobre mi curso por WhatsApp y SMS.";
  for (const [from,to] of [
    ['className:"ap-mt-8 ap-flex ap-items-start ap-gap-3 ap-rounded-2xl ap-bg-[#F7F1E5] ap-p-4"', 'className:"mp-enrollment-contact ap-mt-8 ap-flex ap-items-start ap-gap-3 ap-rounded-2xl ap-bg-[#F7F1E5] ap-p-4"'],
    ["whatsappOptIn:o.whatsappOptIn}", "whatsappOptIn:o.whatsappOptIn,smsOptIn:o.smsOptIn}"],
    ["whatsappOptIn:g}", "whatsappOptIn:g,smsOptIn:g}"],
    ["&&Object.values(v).every(j=>j.trim())&&g,D=", "&&Object.values(v).every(j=>j.trim()),D="],
    ["Acepto recibir por WhatsApp confirmaciones e información relacionada con mi inscripción, horarios y materiales.",consent],
    ["Acepto recibir información por WhatsApp.",consent],
  ]) { at(from); bundle=bundle.replace(from,to); }
  // Drop the price summaries while keeping each existing navigation action.
  function replaceBetween(start, end, replacement) {
    const from = at(start);
    const to = at(end);
    assert.ok(to > from);
    bundle = bundle.slice(0, from) + replacement + bundle.slice(to);
  }
  replaceBetween(
    'p.jsxs("div",{children:[p.jsx("span",{className:"ap-text-xs ap-text-black/45",children:"Inversión"})',
    'p.jsx(It,{to:`/cursos/${o.slug}`',
    "",
  );
  replaceBetween(
    't.price>0?p.jsxs("div",{children:[r.hasDiscount',
    'p.jsx(It,{to:`/cursos/${t.slug}`,className:"ap-mt-5',
    "",
  );
  replaceBetween(
    'n.hasDiscount&&p.jsxs("div",{className:"ap-mt-4 ap-flex ap-items-center ap-gap-2"',
    'uu(e)?p.jsx(It,{to:`/checkout/${t.slug}`',
    'p.jsx("p",{className:"ap-mt-3 ap-text-sm ap-leading-5 ap-text-black/60",children:uu(e)||e.purchase?"Vas a ver el importe antes de confirmar el pago.":"Consultá las opciones de pago para este curso."}),',
  );
  function addCardLinks(anchor, course) {
    const pos = at(anchor);
    const parsed = acorn.parseExpressionAt(bundle, pos, {
      ecmaVersion: "latest",
    });
    const node =
      parsed.type === "SequenceExpression" ? parsed.expressions[0] : parsed;
    assert.equal(node.type, "CallExpression");
    bundle =
      bundle.slice(0, node.end) +
      ",p.jsx(mpDual.Options,{card:true,course:" +
      course +
      "})" +
      bundle.slice(node.end);
  }
  addCardLinks(
    'p.jsxs("div",{className:"ap-mt-5 ap-flex ap-items-end ap-justify-between"',
    "r",
  );
  addCardLinks('p.jsxs("div",{className:"ap-mt-auto ap-pt-8"', "e");
  const contact =
    'p.jsx("a",{href:r,target:"_blank",rel:"noreferrer",className:"ap-mt-3 ap-flex ap-justify-center ap-rounded-full ap-border ap-border-black/10 ap-px-5 ap-py-3 ap-text-sm ap-font-medium ap-text-black ap-no-underline",children:"Consultar"})';
  const contactPos = at(contact);
  bundle =
    bundle.slice(0, contactPos) +
    "p.jsx(mpDual.Options,{course:e})," +
    bundle.slice(contactPos);
  const route = 'p.jsx(xr,{path:"/checkout"';
  const pos = at(route);
  bundle =
    bundle.slice(0, pos) +
    'p.jsx(xr,{element:p.jsx(wB,{}),children:p.jsx(xr,{path:"/comprar/:slugCurso",element:p.jsx(mpDual.Page,{})})}),' +
    bundle.slice(pos);
  const header = 'children:"Inscripción segura"';
  at(header);
  bundle = bundle.replace(
    header,
    'children:location.pathname.startsWith("/comprar/")?"Compra segura":"Inscripción segura"',
  );
  const router = at("const EB=()=>");
  bundle =
    bundle.slice(0, router) +
    component.outputFiles[0].text +
    "\n" +
    bundle.slice(router);
  acorn.parse(bundle, { ecmaVersion: "latest", sourceType: "module" });
  const styles = fs.readFileSync(
    path.join(root, "src/components/courses/course-options.css"),
  );
  const js = "assets/index-" + hash(bundle).slice(0, 12) + ".js";
  const css = "assets/course-options-" + hash(styles).slice(0, 12) + ".css";
  const index = fs.readFileSync(path.join(base, "index.html"), "utf8");
  assert.equal(
    hash(index),
    "701684198fe8375319bca3e8bf7fe9142c44739e130f6f9a874cf81469893cb8",
  );
  fs.mkdirSync(path.join(out, "assets"), { recursive: true });
  fs.writeFileSync(path.join(out, js), bundle);
  fs.writeFileSync(path.join(out, css), styles);
  fs.writeFileSync(
    path.join(out, "index.html"),
    index
      .replace(oldAsset, js)
      .replace("</head>", '<link rel="stylesheet" href="/' + css + '"></head>'),
  );
}
build().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
