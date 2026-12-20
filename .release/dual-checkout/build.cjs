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
            material: "export const Button=xu,CircularProgress=GC;",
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
  function options(anchor, course, details, contact) {
    const pos = at(anchor);
    const expression = acorn.parseExpressionAt(bundle, pos, {
      ecmaVersion: "latest",
    });
    const original =
      expression.type === "SequenceExpression"
        ? expression.expressions[0]
        : expression;
    assert.equal(original.type, "CallExpression");
    const view =
      "p.jsx(mpDual.Options,{course:" + course + ",details:" + details + "})";
    const replacement = contact
      ? 'p.jsxs("div",{children:[' +
        view +
        ',p.jsx("a",{className:"mp-program-link",href:r,children:"Consultar"})]})'
      : view;
    let legacy = bundle.slice(pos, original.end);
    if (details) {
      legacy =
        "p.jsxs(p.Fragment,{children:[" +
        legacy +
        "," +
        course +
        '.inscriptionEnabled&&p.jsx(It,{className:"mp-offer-action",to:"/checkout/"+encodeURIComponent(' +
        course +
        '.slug),children:"Inscribirme al curso"})]})';
    }
    bundle =
      bundle.slice(0, pos) +
      "(" +
      course +
      ".purchase?" +
      replacement +
      ":" +
      legacy +
      ")" +
      bundle.slice(original.end);
  }
  options(
    'p.jsxs("div",{className:"ap-mt-5 ap-flex ap-items-end ap-justify-between"',
    "r",
    true,
    false,
  );
  options('p.jsxs("div",{className:"ap-mt-auto ap-pt-8"', "e", true, false);
  options(
    'p.jsxs("div",{className:"ap-rounded-[24px] ap-border ap-border-black/10 ap-bg-white ap-p-5",children:[p.jsx("p",{className:"ap-text-xs ap-font-medium ap-uppercase ap-tracking-[.16em] ap-text-black/45",children:"Inversión"',
    "e",
    false,
    true,
  );
  // Reuse the published inscription form, summary and mobile consent controls
  // inside the same checkout frame as purchases. Keep their existing handlers.
  const frameStart = at(
    'p.jsxs("div",{className:"ap-min-h-screen ap-bg-[#F7F1E5] ap-px-5 ap-pb-44',
  );
  const original = acorn.parseExpressionAt(bundle, frameStart, {
    ecmaVersion: "latest",
  });
  const children = (node) =>
    node.arguments[1].properties.find((prop) => prop.key.name === "children")
      .value;
  const rootNodes = children(original).elements;
  const desktop = children(children(rootNodes[0]).elements[1]).elements;
  const fields = children(desktop[0]);
  const summary = children(desktop[1]).elements[0];
  const mobileConsent = children(rootNodes[1]).elements[1];
  const slice = (node) => bundle.slice(node.start, node.end);
  assert.ok(
    slice(fields).includes('label:"Nombres *"') &&
      slice(summary).startsWith("p.jsx(bB,") &&
      slice(mobileConsent).includes("WhatsApp"),
  );
  const frame =
    'p.jsx(mpDual.Frame,{slug:s.slug,heading:"Completá tu inscripción",courseTitle:s.title,amount:yi(u),fields:' +
    slice(fields) +
    ",summary:" +
    slice(summary) +
    ",action:p.jsx(mpDual.Action,{valid:!!N,loading:i,onClick:D}),mobileExtra:" +
    slice(mobileConsent) +
    ",feedback:" +
    slice(rootNodes[2]) +
    "})";
  bundle = bundle.slice(0, original.start) + frame + bundle.slice(original.end);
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
