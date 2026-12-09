# P0 reproduction protocol (research only)

Historical structural and mapping probes. The qualification semantics in these original inputs are superseded as a proposal by [remediation](remediation.md); do not use their stale/L3 checks as current qualification policy.

Reproduce in a new disposable directory, not in a working Vault or product repo. Copy files from inputs to a directory named linkml, files from locks to the workspace root. No generated artifacts are checked in. The following snippets are actual exploratory commands/algorithms, not product tools. Running requires the pinned packages and Linux support for unshare -Urn. Install from public registries before network isolation. Use Python 3.12 and Node 22.

```bash
set -euo pipefail
uv venv --python 3.12 .venv
uv pip sync --python .venv/bin/python --require-hashes requirements.lock
npm ci --ignore-scripts --no-audit --no-fund
uv pip check --python .venv/bin/python
.venv/bin/linkml validate linkml/core.yaml linkml/architecture.yaml
# Structural artifact generation fails closed on nonzero exit or diagnostics.
generate() {
  local output="$1"
  shift
  if ! unshare -Urn "$@" > "$output.tmp" 2> "$output.stderr"; then
    cat "$output.stderr" >&2
    return 1
  fi
  if test -s "$output.stderr"; then
    cat "$output.stderr" >&2
    return 1
  fi
  mv "$output.tmp" "$output"
}
generate linkml/generated.schema.json .venv/bin/gen-json-schema linkml/architecture.yaml
generate linkml/generated.again.json .venv/bin/gen-json-schema linkml/architecture.yaml
# Diagnostic artifacts only: not published, even if exit zero.
unshare -Urn .venv/bin/gen-typescript linkml/architecture.yaml > linkml/generated.ts 2> linkml/gen-typescript.log
unshare -Urn .venv/bin/gen-python linkml/architecture.yaml > linkml/generated.py 2> linkml/gen-python.log
unshare -Urn .venv/bin/gen-shacl linkml/architecture.yaml > linkml/generated.shacl.ttl 2> linkml/gen-shacl.log
for log in linkml/gen-*.log; do
  if test -s "$log"; then cat "$log" >&2; fi
done
# Review diagnostics and record known loss; no generated graph/type contract accepted.
cmp linkml/generated.schema.json linkml/generated.again.json
echo '509dd4258e6baaaf6ae534b630bf417a92bb5967bf62bca93b0e0dcdc7c094ac  linkml/generated.schema.json' | sha256sum -c -
```

Dependency locks are a research snapshot, not accepted product dependencies. Generated artifacts are disposable. Check exit status of every command, and do not infer acceptance from generation. Save the code blocks in the last section as the indicated files in the disposable workspace; commands use their relative paths.

## Execute

```bash
unshare -Urn .venv/bin/python linkml/cases.py
unshare -Urn .venv/bin/python linkml/shacl-probe.py
unshare -Urn node linkml/ajv-probe.cjs
unshare -Urn .venv/bin/python - <<'PY'
import json, hashlib, pathlib
from referencing import Registry
from jsonschema.validators import validator_for
p=pathlib.Path('linkml')
raw=(p/'generated.schema.json').read_bytes()
schema=json.loads(raw)
v=validator_for(schema)(schema,registry=Registry())
assert hashlib.sha256(raw).hexdigest()=='509dd4258e6baaaf6ae534b630bf417a92bb5967bf62bca93b0e0dcdc7c094ac'
assert schema['$schema'].rstrip('#')=='https://json-schema.org/draft/2019-09/schema'
expected=json.loads((p/'expected-structural.json').read_text())
assert len(expected)==15
for name,outcome in expected.items():
    assert v.is_valid(json.loads((p/(name+'.json')).read_text()))==outcome,name
from referencing.exceptions import Unresolvable
try:
    validator_for(schema)({'$ref':'https://example.invalid/kmm-schema'},registry=Registry()).validate({})
except Unresolvable:
    pass
else:
    raise AssertionError('unresolved external reference accepted')
print('PYTHON PARITY PASS')
PY
.venv/bin/python linkml/markdown-probe.py
node_modules/.bin/tsc --strict --noEmit --target es2022 linkml/generated.ts
```

The graph probe assertions check graph failures and pre-projection collisions, not the truth of claims. The Markdown probe tests a deliberately restricted generated syntax, not arbitrary Markdown.

## Migration

```bash
.venv/bin/linkml validate linkml/architecture-v2.yaml
.venv/bin/linkml-map validate-spec --strict --source-schema linkml/architecture.yaml --target-schema linkml/architecture-v2.yaml linkml/forward.yaml
sha256sum linkml/fixture.json > linkml/source.sha256
unshare -Urn .venv/bin/linkml-map map-data --strict --source-type Bundle -T linkml/forward.yaml -s linkml/architecture.yaml --target-schema linkml/architecture-v2.yaml -o linkml/preview.json linkml/fixture.json
.venv/bin/linkml validate -s linkml/architecture-v2.yaml -C Bundle linkml/preview.json
.venv/bin/linkml-map validate-spec --strict --source-schema linkml/architecture-v2.yaml --target-schema linkml/architecture.yaml linkml/reverse.yaml
unshare -Urn .venv/bin/linkml-map map-data --strict --source-type Bundle -T linkml/reverse.yaml -s linkml/architecture-v2.yaml --target-schema linkml/architecture.yaml -o linkml/recovered.json linkml/preview.json
.venv/bin/linkml validate -s linkml/architecture.yaml -C Bundle linkml/recovered.json
sha256sum -c linkml/source.sha256
.venv/bin/python - <<'PY'
import json,pathlib
p=pathlib.Path('linkml')
a=json.loads((p/'fixture.json').read_text()); b=json.loads((p/'preview.json').read_text()); c=json.loads((p/'recovered.json').read_text())
assert a==c
assert [n['id'] for n in a['nodes']]==[n['id'] for n in b['nodes']]
PY
```

Expected negative commands: v1 validation of preview.json and v2 validation of fixture.json both exit nonzero. The probe does not replace source files or apply migration to a deployed system.

## Known negative findings

- Create a TypeScript file importing ArchitectureEntity from generated.ts with an object id 'bad', label 'Bad', kind 'Unknown'. Compilation succeeds (widening of enum type).
- Run linkml-convert -s linkml/architecture.yaml -C Bundle -t ttl -o linkml/data.ttl linkml/fixture.json. Conversion fails for unprefixed IDs; passing -P '@base=urn:kmm:poc:' also fails. Do not claim generated SHACL conformance from supplemental SHACL.
- For local extension, prepare fixture copies with profile_version set to extension URI; append LocalService node to nodes for extension.yaml (expected fail: inherited enum values absent), or add local_nodes list containing LocalService for extension-composed.yaml (expected pass; original profile rejects).
- To reproduce direct TGS architecture negative tests, see synthetic notes below. In app note change target api to cap (strict exit 1), to absent (strict exit 0), remove api label (exit 1), change api id to app (exit 0). Reset fixture between mutations.

Run `node_modules/.bin/tg validate --vault notes --strict --format json` and `node_modules/.bin/tg schema export tgs-shapes.ttl --vault notes`. Do not treat successful strict validation as referential integrity.

## Research snippets

### linkml/cases.py

```python
import copy, json, pathlib, subprocess
from jsonschema.validators import validator_for
p=pathlib.Path(__file__).parent
base=json.loads((p/'fixture.json').read_text())
cases={
'valid':lambda d:None,
'missing':lambda d:d['nodes'][0].pop('label'),
'datatype':lambda d:d['nodes'][0].update(label=5),
'enum':lambda d:d['nodes'][0].update(kind='Unknown'),
'cardinality':lambda d:d['claims'][0].update(evidence=[]),
'duplicate-id':lambda d:d['nodes'].append({'id':'app','kind':'Interface','label':'Other'}),
'cross-kind':lambda d:d['sources'][0].update(id='cap'),
'dangling':lambda d:d['claims'][0].update(target='absent'),
'wrong-target':lambda d:d['claims'][0].update(target='cap'),
'wrong-source':lambda d:d['claims'][0].update(source='api'),
'source-revision':lambda d:d['evidence'][0].update(source_revision='s2'),
'missing-evidence':lambda d:d['claims'][0].update(evidence=['absent']),
'stale':lambda d:d['assessments'][0].update(claim_revision='r0'),
'unqualified':lambda d:d['assessments'][0].update(maturity='L3'),
'wrong-pin':lambda d:d.update(profile_version='wrong'),
}
# Fixed oracle independent of both validators.
expected=json.loads((p/'expected-structural.json').read_text())
assert set(cases)==set(expected) and len(cases)==15
schema=json.loads((p/'generated.schema.json').read_text())
assert schema['$schema'].rstrip('#')=='https://json-schema.org/draft/2019-09/schema'
v=validator_for(schema)(schema)
print('generated dialect:',schema.get('$schema'))
out={}
for name,mut in cases.items():
 d=copy.deepcopy(base);mut(d);f=p/(name+'.json');f.write_text(json.dumps(d))
 r=subprocess.run(['.venv/bin/linkml','validate','-s',str(p/'architecture.yaml'),'-C','Bundle',str(f)],capture_output=True,text=True)
 out[name]={'linkml_exit':r.returncode,'json_schema':v.is_valid(d),'diagnostics':(r.stdout+r.stderr).strip()[:600]}
 assert r.returncode==int(not expected[name]),(name,r.stdout,r.stderr)
 assert v.is_valid(d)==expected[name],name
 assert ('No issues found' in r.stdout+r.stderr) if expected[name] else ('[ERROR]' in r.stdout+r.stderr),name
 assert not any(x in r.stdout+r.stderr for x in ('Traceback','CRITICAL','WARNING')),name
 print(name,out[name],flush=True)
(p/'cases-results.json').write_text(json.dumps(out,indent=2))
```

### linkml/shacl-probe.py

```python
import json,pathlib
from rdflib import Graph, Namespace, Literal, RDF, BNode, URIRef
from pyshacl import validate
p=pathlib.Path(__file__).parent
k=Namespace('urn:kmm:poc:')
def project(d):
    g=Graph()
    seen=set()
    duplicate=False
    for collection,kind in [('nodes',None),('sources','SourceRevision'),('evidence','Evidence'),('claims','Claim')]:
        for row in d[collection]:
            rid=row['id']; duplicate=duplicate or rid in seen; seen.add(rid)
            node=k[rid]
            g.add((node,RDF.type,k[kind or row['kind']]))
            for prop,value in row.items():
                if prop in ('id','kind'): continue
                for item in value if isinstance(value,list) else [value]:
                    g.add((node,k[prop],k[item] if prop in ('source','target','evidence') else Literal(item)))
    g.add((k.bundle,k.knowledge_revision,Literal(d['knowledge_revision'])))
    for row in d['assessments']:
        node=BNode()
        g.add((node,RDF.type,k.Assessment))
        for prop,value in row.items():
            g.add((node,k[prop],k[value] if prop=='claim' else Literal(value)))
    return g,duplicate
shapes=Graph().parse(p/'graph-shapes.ttl')
results=json.loads((p/'cases-results.json').read_text())
expected=json.loads((p/'expected-structural.json').read_text())
assert set(results)==set(expected) and len(results)==15
for name,r in results.items():
    assert r['json_schema']==expected[name]
    if not expected[name]: continue
    g,dup=project(json.loads((p/(name+'.json')).read_text()))
    conforms,_,report=validate(g,shacl_graph=shapes,meta_shacl=True)
    (p/(name+'.shacl.txt')).write_text(report)
    print(name,'shacl=',bool(conforms),'preprojection_duplicate=',dup,flush=True)
    r['shacl']=bool(conforms);r['preprojection_duplicate']=dup
    assert dup==(name in {'duplicate-id','cross-kind'}),name
    assert bool(conforms)==(name in {'valid','duplicate-id'}),name
(p/'cases-results.json').write_text(json.dumps(results,indent=2))
```

### linkml/ajv-probe.cjs

```javascript
const fs = require("node:fs");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");
const Ajv2019 = require("ajv/dist/2019").default;
const raw = fs.readFileSync("linkml/generated.schema.json");
const schema = JSON.parse(raw);
const ajv = new Ajv2019({ strict: true, allErrors: true });
ajv.addKeyword({ keyword: "metamodel_version", schemaType: "string" });
ajv.addKeyword({ keyword: "version", schemaType: "string" });
const valid = ajv.compile(schema);
const expected = JSON.parse(fs.readFileSync("linkml/expected-structural.json"));
const results = JSON.parse(fs.readFileSync("linkml/cases-results.json"));
assert.equal(Object.keys(expected).length, 15);
assert.deepEqual(Object.keys(results).sort(), Object.keys(expected).sort());
assert.equal(schema.$schema.replace(/#$/, ""), "https://json-schema.org/draft/2019-09/schema");
assert.equal(
  crypto.createHash("sha256").update(raw).digest("hex"),
  "509dd4258e6baaaf6ae534b630bf417a92bb5967bf62bca93b0e0dcdc7c094ac",
);
for (const [name, outcome] of Object.entries(expected)) {
  const d = JSON.parse(fs.readFileSync("linkml/" + name + ".json"));
  const actual = valid(d);
  assert.equal(actual, outcome, name);
  console.log(name, actual);
}
```

### linkml/markdown-probe.py

```python
import json,pathlib,subprocess,re,shutil,yaml
from jsonschema.validators import validator_for
p=pathlib.Path('linkml')
source=json.loads((p/'fixture.json').read_text())
vault=pathlib.Path('full-notes'); vault.mkdir(exist_ok=True); (vault/'Types').mkdir(exist_ok=True)
def properties(*keys): return {k:{'kind':'text','required':True} for k in keys}
def edge(t,many=False): return {'target':t,'required':True,'many':many}
schemas={
 'Entity':{'abstract':True,'properties':properties('id','label')},
 'Application':{'is':'Entity'},'Interface':{'is':'Entity'},'Capability':{'is':'Entity'},
 'SourceRevision':{'properties':properties('id','revision')},
 'Evidence':{'properties':{**properties('id','source_revision','locator'),'stance':{'kind':'text','required':True,'values':['supports','contradicts']}},'edges':{'source':edge('SourceRevision')}},
 'Claim':{'abstract':True,'properties':properties('id'),'edges':{'source':edge('Application'),'evidence':edge('Evidence',True)}},
 'ExposesClaim':{'is':'Claim','edges':{'target':edge('Interface')}},
 'SupportsClaim':{'is':'Claim','edges':{'target':edge('Capability')}},
 'Assessment':{'properties':{**properties('claim_revision','scope','maturity','freshness','review','lifecycle'), 'coverage':{'kind':'number','required':True},'confidence':{'kind':'number','required':True}},'edges':{'claim':edge(['ExposesClaim','SupportsClaim'])}},
 'Bundle':{'properties':properties('core_version','profile_version','knowledge_revision')},
}
def note(path,meta,links):
 path.write_text('---\n'+yaml.safe_dump(meta,sort_keys=False)+'---\n'+''.join('- '+k+':: [['+target+']]\n' for k,target in links))
note(vault/'Types'/'Schema.md',{'tgs':'0.7','schemas':schemas},[])
rows=[]
for collection in ['nodes','sources','evidence','claims','assessments']:
 for i,row in enumerate(source[collection]):
  name=f'{collection}-{i:02d}-{row.get("id","assessment")}'
  rows.append((collection,row,name))
by_id={row['id']:name for _,row,name in rows if 'id' in row}
note(vault/'bundle.md',{'type':'Bundle',**{k:source[k] for k in ['core_version','profile_version','knowledge_revision']}},[])
for collection,row,name in rows:
 data=dict(row); links=[]
 if collection=='nodes': kind=data.pop('kind')
 elif collection=='sources': kind='SourceRevision'
 elif collection=='evidence':
  kind='Evidence'; links.append(('source',by_id[data.pop('source')]))
 elif collection=='claims':
  kind={'exposes':'ExposesClaim','supports':'SupportsClaim'}[data.pop('relation')]
  links.extend((k,by_id[data.pop(k)]) for k in ['source','target'])
  links.extend(('evidence',by_id[x]) for x in data.pop('evidence'))
 else:
  kind='Assessment'; links.append(('claim',by_id[data.pop('claim')]))
 note(vault/(name+'.md'),{'type':kind,**data},links)
def run(*args):
 r=subprocess.run(['unshare','-Urn','node_modules/.bin/tg',*args],capture_output=True,text=True)
 print(r.stdout,r.stderr,flush=True)
 assert r.returncode==0
run('validate','--vault',str(vault),'--strict','--format','json')
out=pathlib.Path('full-okf')
if out.exists(): shutil.rmtree(out)
run('export',str(out),'--format','okf','--vault',str(vault),'--json')
# Decode only the deliberately generated restricted mapping. No generic Markdown parser/production adapter.
parsed={}
for f in sorted(out.glob('*.md')):
 if f.name=='index.md': continue
 _,fm,body=f.read_text().split('---\n',2)
 meta=yaml.safe_load(fm)
 meta.pop('title',None)
 parsed[f.name]=(meta,body)
recovered={k:[] for k in ['nodes','sources','evidence','claims','assessments']}
for filename,(row,body) in parsed.items():
 row=dict(row); typ=row.pop('type')
 if typ=='Bundle': recovered.update(row); continue
 for line in body.splitlines():
  if not line.strip(): continue
  match=re.fullmatch(r'- (\w+):: \[[^\]]+\]\((/[^)]+\.md)\)',line)
  assert match,line
  key,target=match.groups(); rid=parsed[target[1:]][0]['id']
  if key=='evidence': row.setdefault(key,[]).append(rid)
  else: row[key]=rid
 if typ in ['Application','Interface','Capability']: row['kind']=typ; collection='nodes'
 elif typ=='SourceRevision': collection='sources'
 elif typ=='Evidence': collection='evidence'
 elif typ in ['ExposesClaim','SupportsClaim']: row['relation']={'ExposesClaim':'exposes','SupportsClaim':'supports'}[typ]; collection='claims'
 else: assert typ=='Assessment'; collection='assessments'
 recovered[collection].append(row)
assert recovered==source,(recovered,source)
schema=json.loads((p/'generated.schema.json').read_text())
assert validator_for(schema)(schema).is_valid(recovered)
print('FULL BUNDLE NATIVE TYPED MARKDOWN -> OKF EXPORT -> JSON SEMANTIC EQUALITY PASS')
```

### notes/Types/Architecture.md

```text
---
tgs: "0.7"
schemas:
  Entity:
    abstract: true
    properties:
      id: {kind: text, required: true}
      label: {kind: text, required: true}
  Application:
    is: Entity
    edges:
      exposes: {target: Interface, required: true}
      supports: {target: Capability, required: true}
  Interface:
    is: Entity
  Capability:
    is: Entity
edgeTypes:
  exposes:
    from: Application
    to: Interface
    properties:
      claim_id: {kind: text, required: true}
  supports:
    from: Application
    to: Capability
    properties:
      claim_id: {kind: text, required: true}
---
```

### notes/app.md

```text
---
type: Application
id: app
label: Demo app
---
- exposes:: [[api]] {claim_id: "c1"}
- supports:: [[cap]] {claim_id: "c2"}
```

### notes/api.md

```text
---
type: Interface
id: api
label: Demo API
---
```

### notes/cap.md

```text
---
type: Capability
id: cap
label: Demo capability
---
```
