// Brevo's automation emails can't be changed through the API. Its editor has a "developer mode"
// (YAML); this turns one of our emails (newsletter/templates.mjs) into that YAML, with the whole email
// in a single HTML block, so it can be pasted into the editor.
// Usage: node newsletter/brevo-yaml.mjs <welcome1|welcome2|welcome3> <yaml copied from Brevo> > out.yaml
import fs from "node:fs";
import { TEMPLATES } from "./templates.mjs";

const [key, sourceFile] = process.argv.slice(2);
const t = TEMPLATES.find((x) => x.key === key);
if (!t || !sourceFile) throw new Error("usage: brevo-yaml.mjs <key> <brevo.yaml>");

const source = fs.readFileSync(sourceFile, "utf8").replace(/\r\n/g, "\n").split("\n");
const bodyStart = source.findIndex((l) => l === "body:");
const bodyEnd = source.findIndex((l, i) => i > bodyStart && /^[a-zA-Z]/.test(l));
const head = source
  .slice(0, bodyStart)
  .map((l) => (l.startsWith("subject:") ? `subject: ${JSON.stringify(t.subject)}` : l));
const tail = source.slice(bodyEnd);

// Only what is inside <body>: the hidden preview line and the email table.
const inner = t.html.slice(t.html.indexOf(">", t.html.indexOf("<body")) + 1, t.html.lastIndexOf("</body>")).trim();
const id = () => crypto.randomUUID();

const body = `body:
  id: ${id()}
  type: body
  layout:
    320px:
      width: 320px
    default:
      direction: ltr
      wrapper-width: 600px
      background-color: '#fffdf8'
  content:
    -
      content-type: wrapper
      id: ${id()}
      title: Wrapper
      type: rows
      layout:
        320px:
          width: 320px
        default:
          align: center
          valign: top
      content:
        -
          align: top
          dist: '12'
          gutter: 0px
          id: ${id()}
          moduleName: grid-row12
          stylable: false
          thumbnail: /assets/img/editor/grid_12.svg
          title: Section
          type: grid-row
          layout:
            320px:
              display: rows
              width: 100%
            default:
              align: center
              padding-bottom: 0px
              padding-top: 0px
              valign: top
              width: 100%
          content:
            -
              id: ${id()}
              isEmpty: false
              stylable: false
              title: Column
              type: grid-column
              layout:
                320px: {}
                default:
                  padding-left: 0px
                  padding-right: 0px
                  valign: top
              content:
                -
                  id: ${id()}
                  title: HTML
                  type: raw-html
                  layout:
                    320px: {}
                    default:
                      padding-bottom: 0px
                      padding-top: 0px
                      width: 100%
                  content: ${JSON.stringify(inner)}`;

process.stdout.write([...head, body, ...tail].join("\n"));
