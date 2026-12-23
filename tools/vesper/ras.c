#include <stdlib.h>
#include <math.h>
/* orthographic z-buffer. V: n*3 (u right px, v down px, depth: larger = nearer), UV n*2, tex, out rgb float + normal shade */
void ras(double*V,double*UV,double*N,long*T,long nt,unsigned char*tex,int tw,int th,int W,int H,double*Z,double*O,double*NO){
 for(long t=0;t<nt;t++){long*i=T+3*t;double*a=V+3*i[0],*b=V+3*i[1],*c=V+3*i[2];double d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(fabs(d)<1e-12)continue;
  int x0=ceil(fmin(a[0],fmin(b[0],c[0]))),x1=floor(fmax(a[0],fmax(b[0],c[0]))),y0=ceil(fmin(a[1],fmin(b[1],c[1]))),y1=floor(fmax(a[1],fmax(b[1],c[1])));if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=W)x1=W-1;if(y1>=H)y1=H-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){double u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/d,v=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/d;if(u<-1e-9||v<-1e-9||u+v>1+1e-9)continue;double w=1-u-v,z=w*a[2]+u*b[2]+v*c[2];long k=(long)y*W+x;if(z<=Z[k])continue;Z[k]=z;
   double s=w*UV[2*i[0]]+u*UV[2*i[1]]+v*UV[2*i[2]],q=w*UV[2*i[0]+1]+u*UV[2*i[1]+1]+v*UV[2*i[2]+1];int X=s*tw,Y=q*th;if(X<0)X=0;if(Y<0)Y=0;if(X>=tw)X=tw-1;if(Y>=th)Y=th-1;for(int m=0;m<3;m++){O[3*k+m]=tex[3*((long)Y*tw+X)+m];NO[3*k+m]=w*N[3*i[0]+m]+u*N[3*i[1]+m]+v*N[3*i[2]+m];}}}}
