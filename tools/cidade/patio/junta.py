import sys
from PIL import Image
d,nx,nz,o=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4];T={(i,j):Image.open(f'{d}/{i}_{j}.png') for i in range(nx) for j in range(nz)};w=[T[i,0].width for i in range(nx)];h=[T[0,j].height for j in range(nz)];I=Image.new('RGB',(sum(w),sum(h)))
for (i,j),t in T.items():I.paste(t,(sum(w[:i]),sum(h[:j])))
I.save(o);print(I.size)
