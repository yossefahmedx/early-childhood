import os,re,json,glob
root=os.path.dirname(os.path.abspath(__file__))
html=open(os.path.join(root,'index.html'),encoding='utf-8').read()
css=open(os.path.join(root,'style.css'),encoding='utf-8').read()
html=html.replace('<link rel="stylesheet" href="style.css">','<style>\n'+css+'\n</style>')
data_files=['data/subjects.js']+sorted(glob.glob(os.path.join(root,'data','*.js')))
data_files=[f for f in data_files if os.path.basename(f)!='subjects.js']
inline=['<script>\n'+open(os.path.join(root,'data','subjects.js'),encoding='utf-8').read()+'\n</script>']
for f in sorted(glob.glob(os.path.join(root,'data','*.js'))):
    if os.path.basename(f)=='subjects.js': continue
    inline.append('<script>\n'+open(f,encoding='utf-8').read()+'\n</script>')
app=open(os.path.join(root,'app.js'),encoding='utf-8').read()
feat=open(os.path.join(root,'features.js'),encoding='utf-8').read()
inline.append('<script>\n'+app+'\n'+feat+'\n</script>')
html=re.sub(r'<script src="data/subjects\.js"></script>\s*<script src="app\.js"></script>','\n'.join(inline),html)
out=os.path.join(os.path.dirname(root),'ecdsite-preview.html')
open(out,'w',encoding='utf-8').write(html)
print(out, len(html))
