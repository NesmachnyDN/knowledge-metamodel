# P0-D bounded remediation reproduction

Research only, synthetic data. Use a fresh disposable workspace and the [original protocol](protocol.md) (pinned locks, network namespace, expected vector, original Markdown generation). The original structural/graph/mapping fixtures remain historical; R1 qualification is a separate semantic witness, not normative schema. Save the snippets below at the indicated paths, copy all inputs into linkml and locks into workspace root. Author reused the unchanged independently hash-provisioned toolchain read-only in a separate workspace; fresh independent reproduction must provision exact locks. No private inputs.

## Execute and expected results

Run from the disposable workspace, after original protocol fixed vector and Markdown probes. Stop on any unexpected failure. Research-only generated artifacts are not published.

```bash
set -euo pipefail
# Use generate() from protocol.md for structural artifacts, including repeatability.
generate linkml/generated-v2.schema.json .venv/bin/gen-json-schema linkml/architecture-v2.yaml
generate linkml/generated-v2.again.json .venv/bin/gen-json-schema linkml/architecture-v2.yaml
cmp linkml/generated-v2.schema.json linkml/generated-v2.again.json
generate linkml/generated-local.schema.json .venv/bin/gen-json-schema -t LocalBundle linkml/extension-composed.yaml
generate linkml/generated-local.again.json .venv/bin/gen-json-schema -t LocalBundle linkml/extension-composed.yaml
cmp linkml/generated-local.schema.json linkml/generated-local.again.json
unshare -Urn .venv/bin/python package-probe.py
unshare -Urn .venv/bin/linkml validate -s linkml/extension-composed.yaml -C LocalBundle linkml/local-composed.json
unshare -Urn node package-probe.cjs
unshare -Urn .venv/bin/python qualification.py
mkdir -p native
cp linkml/core.yaml linkml/architecture.yaml native/
unshare -Urn .venv/bin/python native-setup.py
unshare -Urn .venv/bin/python native/probe.py
unshare -Urn .venv/bin/python mapping-boundary.py
unshare -Urn .venv/bin/python migration-probe.py
unshare -Urn .venv/bin/python generated-python-probe.py
node_modules/.bin/tsc --strict --noEmit --target es2022 linkml/generated.ts linkml/ts-negative.ts
```

Check exact package manifest digests, explicit top class, offline unresolved refs, 15 structural oracle cases and deterministic generation. Native graph 1 positive / 7 negative (including two pre-projection collisions); qualification 15 paired outcomes plus 4 immutable collision checks; mapping 2 positives / 5 negatives; migration 2 positives / 6 negatives plus direct strict negative control. Python type and TS enum loss are expected diagnostic findings, not conformance. All positive and negative outcomes are fixed in the snippets, not inferred from validator agreement. Original shapes are historical regression only; do not use them on native RDF or as current qualification policy.

### native-setup.py

```python
from pathlib import Path
import yaml
p=Path('native/core.yaml')
d=yaml.safe_load(p.read_text())
d['classes']['Entity']['attributes']['id']['pattern']='^kmm:[a-z][a-z0-9-]*$'
claim=d['classes']['Claim']
d['slots']={k:claim['attributes'].pop(k) for k in ('relation','source','target')}
claim['slots']=['relation','source','target']
p.write_text(yaml.safe_dump(d,sort_keys=False))
```

This disposable variant declares overridden slots globally, rather than relying on unsupported slot_usage on inherited inline attributes. Original structural hashes are unchanged. Expected conversion diagnostics: no undefined-slot errors in this variant; original generators may report errors and are not qualified.

### package-probe.py

```python
import copy,hashlib,json,pathlib,yaml
from jsonschema.validators import validator_for
from referencing import Registry
from referencing.exceptions import Unresolvable
p=pathlib.Path('linkml')
manifest=json.loads((p/'package-manifest.json').read_text())
def verify(item):
    raw=(p/item['path']).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==item['sha256'],item['path']
    return raw
releases={row['release']:row for row in [manifest['core'],*manifest['profiles']]}
for release,row in releases.items():
    doc=yaml.safe_load(verify(row))
    assert doc['id']==release and doc['version']==row['version']
    assert release==row['id']+':'+row['version']
    for dep in row.get('imports',[]):
        assert dep in releases
    local_imports=[x for x in doc.get('imports',[]) if x!='linkml:types']
    assert local_imports==[pathlib.Path(releases[x]['path']).stem for x in row.get('imports',[])]
for row in manifest['research_graph']+manifest['toolchain']:verify(row)
for row in manifest['mappings']:
    verify(row);assert row['source'] in releases and row['target'] in releases
for row in manifest['consumers']:
    assert row['profile'] in releases
    s=json.loads(verify(row));assert s['$schema']==row['dialect']
    validator_for(s).check_schema(s)
bad=copy.deepcopy(manifest['core']);bad['sha256']='0'*64
try:verify(bad)
except AssertionError:print('tampered digest REJECT')
else:raise AssertionError('digest bypass')
schema=json.loads(verify(manifest['consumers'][0]))
local=json.loads(verify(manifest['consumers'][2]))
v=validator_for(schema)(schema,registry=Registry())
lv=validator_for(local)(local,registry=Registry())
fixture=json.loads((p/'fixture.json').read_text())
ext=copy.deepcopy(fixture)
ext.update(profile_version=releases[manifest['profiles'][2]['release']]['release'],local_nodes=[{'id':'local-service','label':'Local','kind':'LocalService'}])
assert lv.is_valid(ext) and not v.is_valid(ext)
assert v.is_valid(fixture) and not lv.is_valid(fixture)
(p/'local-composed.json').write_text(json.dumps(ext))
try:
    validator_for(schema)({'$ref':'https://example.invalid/kmm-schema'},registry=Registry()).validate({})
except Unresolvable:print('external ref REJECT')
else:raise AssertionError('unresolved external reference accepted')
print('manifest and profile composition PASS')
```

### qualification.py

```python
# Non-normative executable truth table for the bounded synthetic scenario.
import copy, json
from datetime import datetime
from pathlib import Path
base=json.loads(Path('linkml/qualification-example.json').read_text())
def pairs(rows):
    keys=[(r['id'],r['revision']) for r in rows]
    assert len(keys)==len(set(keys))
    return set(keys)
def evaluate(d):
    try:
        entities=pairs(d['entity_revisions'])
        claims=pairs(d['claim_revisions'])
        sources=pairs(d['source_revisions'])
        evidence={r['id']:r for r in d['evidence']}
        assert len(evidence)==len(d['evidence'])
        for c in d['claim_revisions']:
            assert tuple(c['source']) in entities and tuple(c['target']) in entities
        for e in evidence.values():
            assert tuple(e['source']) in sources and e['locator'].strip()
        links=set()
        for link in d['evidence_links']:
            key=(tuple(link['claim']),link['evidence'])
            assert key not in links and key[0] in claims and key[1] in evidence
            assert link['stance'] in ('supports','contradicts')
            links.add(key)
        q,r=d['qualification'],d['review']
        assert tuple(q['claim']) in claims and q['scope'].strip()
        snapshots={row['id']:{tuple(c) for c in row['claims']} for row in d['snapshots']}
        assert len(snapshots)==len(d['snapshots'])
        for selection in snapshots.values():
            assert selection<=claims and len(selection)==len({c[0] for c in selection})
        assert tuple(q['claim']) in snapshots[q['snapshot']]
        current=snapshots[d['snapshot']]
        cov=q['coverage']; conf=q['confidence']; fresh=q['freshness']
        assert cov['total']>0 and 0<=cov['covered']<=cov['total'] and cov['basis'].strip()
        assert 0<=conf['value']<=1 and conf['basis'].strip()
        assert q['maturity'] in ('L1','L2','L3')
        assert q['lifecycle'] in ('draft','active','deprecated')
        assert fresh['status'] in ('current','stale','unknown') and fresh['basis'].strip()
        assert r['actor'].strip() and r['type'] in ('human-subject','automated-technical')
        assert r['independence'] in ('confirmed','not-confirmed')
        assert r['outcome'] in ('accepted','rejected','pending')
        assert r['qualification']==[q['id'],q['revision']]
        assert all(r[k]==q[k] for k in ('claim','scope','snapshot','policy'))
        assert datetime.fromisoformat(r['time']).tzinfo is not None
        assert datetime.fromisoformat(fresh['as_of']).tzinfo is not None
    except (AssertionError, KeyError, TypeError, ValueError):
        return False,False
    applicable=(q['snapshot']==d['snapshot'] and tuple(q['claim']) in current
                and q['lifecycle']=='active')
    if q['maturity']=='L1':
        return True,applicable
    eligible=(applicable and cov['covered']>0 and fresh['status']=='current'
              and any(key[0]==tuple(q['claim']) for key in links))
    if q['maturity']=='L3':
        eligible=(eligible and r['independence']=='confirmed'
                  and r['type']=='human-subject' and r['outcome']=='accepted'
                  and r['actor']!=q['author'])
    return True,eligible

def historic(d):
    d['qualification'].update(claim=['c1','c1-r1'],snapshot='snapshot-1')
    d['review'].update(claim=['c1','c1-r1'],snapshot='snapshot-1')
def revise(d):
    row=copy.deepcopy(d['claim_revisions'][1]);row['revision']='c1-r3'
    d['claim_revisions'].append(row)
    d['snapshots'].append({'id':'snapshot-3','claims':[['c1','c1-r3'],['c2','c2-r1']]})
    d['snapshot']='snapshot-3'
def immutable_violation(d):
    d['claim_revisions'][1]['relation']='supports'
cases=[
 ('valid-partial-L3',lambda d:None,(True,True)),
 ('historical',historic,(True,False)),
 ('new-current-revision',revise,(True,False)),
 ('wrong-snapshot-binding',lambda d:d['qualification'].update(snapshot='snapshot-1'),(False,False)),
 ('empty-scope',lambda d:d['qualification'].update(scope=''),(False,False)),
 ('unknown-claim-revision',lambda d:d['qualification'].update(claim=['c1','missing']),(False,False)),
 ('zero-coverage',lambda d:d['qualification']['coverage'].update(covered=0),(True,False)),
 ('stale',lambda d:d['qualification']['freshness'].update(status='stale'),(True,False)),
 ('technical-only',lambda d:d['review'].update(type='automated-technical'),(True,False)),
 ('non-independent',lambda d:d['review'].update(independence='not-confirmed'),(True,False)),
 ('rejected',lambda d:d['review'].update(outcome='rejected'),(True,False)),
 ('self-review',lambda d:d['review'].update(actor='agent-a'),(True,False)),
 ('wrong-reviewed-revision',lambda d:d['review'].update(qualification=['q1','q1-r0']),(False,False)),
 ('source-revision-missing',lambda d:d['evidence'][0].update(source=['report','missing']),(False,False)),
 ('deprecated',lambda d:d['qualification'].update(lifecycle='deprecated'),(True,False)),
]
for name,mutate,expected in cases:
    d=copy.deepcopy(base);mutate(d)
    actual=evaluate(d);assert actual==expected,(name,actual,expected)
    print(name,actual)
# Immutable revision collision: compare prior known content under exact same revision.
def revision_digest(row,links):
    from hashlib import sha256
    associations=sorted((l for l in links if l['claim']==[row['id'],row['revision']]),key=lambda l:l['evidence'])
    return sha256(json.dumps([row,associations],sort_keys=True,separators=(',',':')).encode()).hexdigest()
prior={(r['id'],r['revision']):revision_digest(r,base['evidence_links']) for r in base['claim_revisions']}
d=copy.deepcopy(base);immutable_violation(d)
assert any(prior[(r['id'],r['revision'])]!=revision_digest(r,d['evidence_links']) for r in d['claim_revisions'])
print('same-revision-content-mutation REJECT against prior immutable snapshot')
d=copy.deepcopy(base);d['evidence_links'][1]['stance']='contradicts'
assert any(prior[(r['id'],r['revision'])]!=revision_digest(r,d['evidence_links']) for r in d['claim_revisions'])
print('same-revision-evidence-mutation REJECT against prior immutable snapshot')

d=copy.deepcopy(base);d['qualification']['coverage']['covered']=2
assert revision_digest(base['qualification'],[])!=revision_digest(d['qualification'],[])
print('same-qualification-revision-mutation REJECT against prior immutable record')
d=copy.deepcopy(base);d['evidence'][1]['locator']='changed paragraph'
assert d['evidence'][1]['id']==base['evidence'][1]['id']
assert d['evidence'][1]!=base['evidence'][1]
print('same-evidence-id-mutation REJECT against prior immutable fragment')
```

### native/probe.py

```python
import copy,json,pathlib,subprocess
from rdflib import Graph
from pyshacl import validate
p=pathlib.Path('linkml')
n=pathlib.Path('native')
source=json.loads((p/'fixture.json').read_text())
cases={
 'valid':lambda d:None,
 'wrong-source':lambda d:d['claims'][0].update(source='api'),
 'wrong-target':lambda d:d['claims'][0].update(target='cap'),
 'dangling':lambda d:d['claims'][0].update(target='absent'),
 'missing-evidence':lambda d:d['claims'][0].update(evidence=['absent']),
 'source-revision':lambda d:d['evidence'][0].update(source_revision='s2'),
 'duplicate-id':lambda d:d['nodes'].append(copy.deepcopy(d['nodes'][0])),
 'cross-kind':lambda d:d['sources'][0].update(id='cap'),
}
def run_cli(args):
 result=subprocess.run(args,check=True,capture_output=True,text=True)
 assert not result.stderr.strip(),result.stderr
 assert not any(term in result.stdout for term in ('ERROR','CRITICAL','Traceback','undefined slot')),result.stdout
for name,mutate in cases.items():
 d=copy.deepcopy(source); mutate(d)
 ids=[r['id'] for c in ('nodes','sources','evidence','claims') for r in d[c]]
 duplicate=len(ids)!=len(set(ids))
 assert duplicate==(name in ('duplicate-id','cross-kind')),name
 if duplicate:
  print(name,'REJECT before projection');continue
 for c in ('nodes','sources','evidence','claims','assessments'):
  for r in d[c]:
   for key in ('id','source','target','claim'):
    if key in r:r[key]='kmm:'+r[key]
   if c=='claims':r['evidence']=['kmm:'+x for x in r['evidence']]
 f=n/(name+'.json');f.write_text(json.dumps(d))
 run_cli(['.venv/bin/linkml','validate','-s',str(n/'architecture.yaml'),'-C','Bundle',str(f)])
 ttl=n/(name+'.ttl')
 run_cli(['.venv/bin/linkml-convert','-s',str(n/'architecture.yaml'),'-C','Bundle','-t','ttl','-o',str(ttl),str(f)])
 conforms,_,report=validate(Graph().parse(ttl),shacl_graph=Graph().parse(p/'native-graph-shapes.ttl'),meta_shacl=True)
 assert bool(conforms)==(name=='valid'),(name,report)
 print(name,'native SHACL',bool(conforms),flush=True)
```

### mapping-boundary.py

```python
# Research-only, restricted generated TGS input, no arbitrary Markdown parsing.
import json,pathlib,re,shutil,subprocess,tempfile,yaml
from jsonschema.validators import validator_for
from rdflib import Graph
from pyshacl import validate
p=pathlib.Path('linkml')
source=json.loads((p/'fixture.json').read_text())
schema=json.loads((p/'generated.schema.json').read_text())
v=validator_for(schema)(schema)
original=pathlib.Path('full-notes')
schema_note=(original/'Types/Schema.md').read_bytes()
spec={
 'Bundle':({'core_version','profile_version','knowledge_revision'},set(),'bundle'),
 'Application':({'id','label'},set(),'nodes'),
 'Interface':({'id','label'},set(),'nodes'),
 'Capability':({'id','label'},set(),'nodes'),
 'SourceRevision':({'id','revision'},set(),'sources'),
 'Evidence':({'id','source_revision','locator','stance'},{'source'},'evidence'),
 'ExposesClaim':({'id'},{'source','target','evidence'},'claims'),
 'SupportsClaim':({'id'},{'source','target','evidence'},'claims'),
 'Assessment':({'claim_revision','scope','maturity','freshness','review','lifecycle','coverage','confidence'},{'claim'},'assessments'),
}
def canonical(d):
    # Ordering of collections is not semantic in this specific mapping.
    return {k:sorted(x,key=lambda row:json.dumps(row,sort_keys=True)) if isinstance(x,list) else x for k,x in d.items()}
def decode(vault, exported=False):
    parsed={}
    if not exported:
        assert (vault/'Types/Schema.md').read_bytes()==schema_note
        assert set(vault.rglob('*'))=={*vault.glob('*.md'),vault/'Types',vault/'Types/Schema.md'}
    for f in sorted(vault.glob('*.md')):
        if exported and f.name=='index.md': continue
        assert re.fullmatch(r'[a-z0-9-]+\.md',f.name)
        start,fm,body=f.read_text().split('---\n',2);assert start==''
        meta=yaml.safe_load(fm)
        if exported:
            meta.pop('title',None)
        else:
            assert yaml.safe_dump(meta,sort_keys=False)==fm
        parsed[f.stem]=(meta,body)
    ids=[m['id'] for m,_ in parsed.values() if 'id' in m]
    assert len(ids)==len(set(ids))
    recovered={k:[] for k in ('nodes','sources','evidence','claims','assessments')}
    bundle_count=0
    for _,(meta,body) in parsed.items():
        row=dict(meta);typ=row.pop('type')
        assert typ in spec
        fields,edges,collection=spec[typ]
        assert set(row)==fields
        if typ=='Bundle':
            bundle_count+=1;recovered.update(row)
        actual=set()
        for line in body.splitlines():
            if not line.strip():continue
            pattern=r'- (\w+):: \[[^\]]+\]\(/([a-z0-9-]+)\.md\)' if exported else r'- (\w+):: \[\[([a-z0-9-]+)\]\]'
            match=re.fullmatch(pattern,line);assert match,line
            key,target=match.groups()
            assert key in edges and target in parsed and 'id' in parsed[target][0]
            rid=parsed[target][0]['id']
            if key=='evidence':
                assert rid not in row.setdefault(key,[])
                row[key].append(rid)
            else:
                assert key not in actual
                row[key]=rid
            actual.add(key)
        assert actual==edges
        if collection=='nodes':row['kind']=typ
        if collection=='claims':row['relation']={'ExposesClaim':'exposes','SupportsClaim':'supports'}[typ]
        if collection!='bundle':recovered[collection].append(row)
    assert bundle_count==1 and v.is_valid(recovered)
    return canonical(recovered)
# Original projection helper is historical research, not a normative mapping.
# Execute only definitions, not its case runner.
namespace={}
code=(p/'shacl-probe.py').read_text().split('shapes=Graph().parse',1)[0].replace('pathlib.Path(__file__).parent',"pathlib.Path('linkml')")
exec(code,namespace)
def checked(vault):
    before=decode(vault)
    graph,dup=namespace['project'](before)
    assert not dup and validate(graph,shacl_graph=Graph().parse(p/'graph-shapes.ttl'))[0]
    with tempfile.TemporaryDirectory(dir='.') as tmp:
        out=pathlib.Path(tmp)/'okf'
        subprocess.run(['node_modules/.bin/tg','validate','--vault',str(vault),'--strict','--format','json'],check=True,capture_output=True)
        subprocess.run(['node_modules/.bin/tg','export',str(out),'--format','okf','--vault',str(vault),'--json'],check=True,capture_output=True)
        after=decode(out,True)
        assert before==after==canonical(source)
def rename(vault,update):
    old=vault/'nodes-01-api.md';old.rename(vault/'nodes-01-api-renamed.md')
    if update:
        for f in vault.glob('*.md'):
            f.write_text(f.read_text().replace('[[nodes-01-api]]','[[nodes-01-api-renamed]]'))
def change(vault,name,old,new):
    f=vault/name;f.write_text(f.read_text().replace(old,new))
cases=[
 ('valid',lambda v:None,True),
 ('rename-with-links',lambda v:rename(v,True),True),
 ('dangling-rename',lambda v:rename(v,False),False),
 ('duplicate-id',lambda v:change(v,'nodes-01-api.md','id: api','id: app'),False),
 ('unsupported-edge',lambda v:change(v,'claims-00-c1.md','- target::','- other::'),False),
 ('unsupported-body',lambda v:change(v,'nodes-01-api.md','label: Demo API','label: Demo API\nunknown: lost'),False),
 ('wrong-target',lambda v:change(v,'claims-00-c1.md','[[nodes-01-api]]','[[nodes-02-cap]]'),False),
]
for name,mutate,expected in cases:
    with tempfile.TemporaryDirectory(dir='.') as tmp:
        vault=pathlib.Path(tmp)/'notes';shutil.copytree(original,vault);mutate(vault)
        try:
            checked(vault)
        except (AssertionError, KeyError, ValueError):
            actual=False
        else:
            actual=True
        assert actual==expected,(name,actual,expected)
        print(name,actual,flush=True)
```

### migration-probe.py

```python
# Research-only publication test; no deployed data or production migrator.
import copy,hashlib,json,pathlib,subprocess,tempfile
from rdflib import Graph
from pyshacl import validate
from jsonschema.validators import validator_for
from referencing import Registry
p=pathlib.Path('linkml')
manifest=json.loads((p/'package-manifest.json').read_text())
versions=manifest['profiles'][:2]
contracts=manifest['consumers'][:2]
def verify(row):
    f=p/row['path']
    assert hashlib.sha256(f.read_bytes()).hexdigest()==row['sha256']
    return f
verify(manifest['core'])
for row in [*versions,*contracts,*manifest['mappings'],*manifest['research_graph'],*manifest['toolchain']]:verify(row)
namespace={}
code=(p/'shacl-probe.py').read_text().split('shapes=Graph().parse',1)[0].replace('pathlib.Path(__file__).parent',"pathlib.Path('linkml')")
exec(code,namespace)
def checked(file,version):
    data=json.loads(file.read_text())
    contract=json.loads(verify(contracts[version]).read_text())
    if not validator_for(contract)(contract,registry=Registry()).is_valid(data):return False
    # The historical v2 fixture changes only the spelling of kind.
    normalized=copy.deepcopy(data)
    if version==1:
        for node in normalized['nodes']:node['kind']=node.pop('category')
    graph,dup=namespace['project'](normalized)
    return not dup and bool(validate(graph,shacl_graph=Graph().parse(p/'graph-shapes.ttl'))[0])
def identity_set(data):
    return {c:{r['id'] for r in data[c]} for c in ('nodes','sources','evidence','claims')}
def change_identity(data):
    data['nodes'][1]['id']='api-new'
    data['claims'][0]['target']='api-new'
def run(src,dst,direction,mutation=None):
    before=src.read_bytes()
    i,j=(0,1) if direction=='forward' else (1,0)
    mapping=manifest['mappings'][i]
    assert mapping['source']==versions[i]['release'] and mapping['target']==versions[j]['release']
    assert not dst.exists()
    with tempfile.TemporaryDirectory(dir=dst.parent) as tmp:
        stage=pathlib.Path(tmp)/'preview.json'
        try:
            if not checked(src,i):return False
            args=['.venv/bin/linkml-map','map-data','--strict','--source-type','Bundle','-T',str(verify(mapping)),'-s',str(verify(versions[i])),'--target-schema',str(verify(versions[j])),'-o',str(stage),str(src)]
            subprocess.run(args,check=True,capture_output=True)
            if mutation:
                data=json.loads(stage.read_text());mutation(data);stage.write_text(json.dumps(data))
            if not checked(stage,j):return False
            if identity_set(json.loads(before))!=identity_set(json.loads(stage.read_text())):return False
            # Synthetic local publication only; same filesystem, no existing destination.
            stage.rename(dst)
            return True
        finally:
            assert src.read_bytes()==before
def case(name,source,direction,expected,mutate=None):
    dst=pathlib.Path('migration-results')/(name+'.json')
    assert run(source,dst,direction,mutate)==expected,name
    assert dst.exists()==expected,name
    print(name,expected,flush=True)
    return dst
pathlib.Path('migration-results').mkdir()
src=p/'fixture.json'
original=src.read_bytes()
forward=case('forward',src,'forward',True)
reverse=case('reverse',forward,'reverse',True)
assert json.loads(reverse.read_text())==json.loads(original)
assert [n['id'] for n in json.loads(forward.read_text())['nodes']]==[n['id'] for n in json.loads(original)['nodes']]
case('wrong-direction',src,'reverse',False)
case('invalid-source',p/'missing.json','forward',False)
case('invalid-source-graph',p/'wrong-target.json','forward',False)
case('invalid-target',src,'forward',False,lambda d:d['nodes'][0].pop('label'))
case('invalid-target-graph',src,'forward',False,lambda d:d['claims'][0].update(target='cap'))
case('unexpected-identity-change',src,'forward',False,change_identity)
assert src.read_bytes()==original
# Direct negative control: strict transform of an invalid input can produce invalid output with exit zero.
with tempfile.TemporaryDirectory(dir='.') as tmp:
    stage=pathlib.Path(tmp)/'invalid-preview.json'
    result=subprocess.run(['.venv/bin/linkml-map','map-data','--strict','--source-type','Bundle','-T',str(p/'forward.yaml'),'-s',str(p/'architecture.yaml'),'--target-schema',str(p/'architecture-v2.yaml'),'-o',str(stage),str(p/'missing.json')],capture_output=True)
    assert result.returncode==0 and stage.exists() and not checked(stage,1)
    print('strict-transform-invalid-output confirmed')
```

### package-probe.cjs

```javascript
const assert = require("node:assert/strict");
const fs = require("node:fs");
const Ajv = require("ajv/dist/2019").default;
const a = new Ajv({ strict: true });
a.addKeyword({ keyword: "metamodel_version", schemaType: "string" });
a.addKeyword({ keyword: "version", schemaType: "string" });
assert.throws(
  () => a.compile({ $ref: "https://example.invalid/kmm-schema" }),
  /can't resolve reference/,
);
const v = a.compile(JSON.parse(fs.readFileSync("linkml/generated-local.schema.json")));
assert(v(JSON.parse(fs.readFileSync("linkml/local-composed.json"))));
assert(!v(JSON.parse(fs.readFileSync("linkml/fixture.json"))));
console.log("Ajv profile and unresolved reference PASS");
```

### generated-python-probe.py

```python
import sys
sys.path.insert(0,'linkml')
from generated import ArchitectureEntity, ArchitectureClaim
assert ArchitectureEntity(id='app',label=5,kind='Application').label=='5'
assert str(ArchitectureEntity(id='BAD!',label='x',kind='Application').id)=='BAD!'
try:
    ArchitectureEntity(id='app',label='x',kind='Unknown')
except ValueError:
    pass
else:
    raise AssertionError('unexpected generated Python enum behavior')
assert str(ArchitectureClaim(id='c',source='absent',target='absent',relation='exposes',evidence=['absent']).target)=='absent'
print('generated Python diagnostic loss confirmed')
```

### linkml/ts-negative.ts

```typescript
import type { ArchitectureEntity } from "./generated";
const invalid: ArchitectureEntity = { id: "bad", label: "Bad", kind: "Unknown" };
void invalid;
```

The Python and TypeScript probes deliberately demonstrate loss/coercion, not a product runtime. An accepted generated contract would require separate output rights and conformance checks.
