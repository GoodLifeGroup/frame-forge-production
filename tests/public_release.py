"""Validate the reviewed source-only publication boundary, release manifest, and route registry."""
from pathlib import Path
import hashlib,json,re,subprocess,sys
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'manifest.json').read_text())
expected=manifest['files']
paths=set(subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().strip('\0').split('\0'))
assert paths==set(expected)|{'manifest.json'},(paths-set(expected)-{'manifest.json'},set(expected)-paths)
allowed={'.js','.cjs','.py','.json','.md','.html','.css','.srt','.csv'}
assert all(Path(s).suffix in allowed or s in {'.gitattributes','.gitignore'} for s in paths)
assert not any(s.split('/')[0] in {'private','out','evidence','references','node_modules','models'} or s.startswith('assets/') and s!='assets/README.md' for s in paths)
# General credential signatures; this is defense in depth, not proof of confidentiality.
secret=re.compile(r'(?:gh[pousr]_[a-zA-Z0-9]{20,}|github_pat_[a-zA-Z0-9_]{20,}|AKIA[A-Z0-9]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|sk-[a-zA-Z0-9_-]{20,})')
for s,e in expected.items():
 p=root/s
 assert p.is_file() and not p.is_symlink() and p.resolve()==p
 raw=p.read_bytes()
 assert len(raw)==e['bytes'] and hashlib.sha256(raw).hexdigest()==e['sha256'],s
 t=raw.decode('utf-8')
 assert '\0' not in t and not secret.search(t),s
 if p.suffix in {'.md','.html'}:
  for pair in re.findall(r'\]\(([^)\s]+)\)|(?:href|src)="([^"]+)"',t):
   u=(pair[0] or pair[1]).split('#')[0].split('?')[0]
   assert not u or ':' in u or (p.parent/u).exists(),(s,u)
styles=json.loads((root/'portable/styles.json').read_text())['profiles']
assert len(styles)==46 and len({s['id'] for s in styles})==46
for s in styles:assert (root/s['starter']['project']).is_file()
for name,n in [('format-recipes',26),('editorial-recipes',10)]:
 recipes=json.loads((root/f'portable/{name}.json').read_text())['recipes'];assert len(recipes)==n
print(json.dumps({'status':'PASS','tracked_files':len(paths),'source_bytes':sum(e['bytes'] for e in expected.values()),'styles':46,'formats':26,'editorial_routes':10,'binary_files':0}))
