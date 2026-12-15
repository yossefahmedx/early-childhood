import os,re,glob
root=os.path.dirname(os.path.abspath(__file__))
html=open(os.path.join(root,'index.html'),encoding='utf-8').read()
css=open(os.path.join(root,'style.css'),encoding='utf-8').read()
html=html.replace('<link rel="stylesheet" href="style.css">','<style>\n'+css+'\n</style>')
order=['data/subjects.js']+[f'data/{f}.js' for f in ['play','behavior','personality','ethics','socio','materials','diseases','counseling']]+['app.js','features.js']
inline=[]
for p in order:
    inline.append('<script>\n'+open(os.path.join(root,p),encoding='utf-8').read()+'\n</script>')
pat=r'(<script src="data/subjects\.js"></script>\s*(?:<script src="data/[^"]+"></script>\s*)*<script src="app\.js"></script>\s*<script src="features\.js"></script>)'
html,n=re.subn(pat,'\n'.join(inline).replace('\\','\\\\'),html,count=1)
out=os.path.join(os.path.dirname(root),'ecdsite-preview.html')
open(out,'w',encoding='utf-8').write(html)
print(out, len(html), 'replaced', n)
