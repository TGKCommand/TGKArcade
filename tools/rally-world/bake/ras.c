// orthographic picture of a mesh: colour, normal, depth. gcc -O3 -march=native -ffast-math -shared -fPIC
#include <math.h>
#include <stdint.h>
// P: projected x,y (pixels), z (bigger = nearer); N rotated normals; T uv; tex RGB(A) tw*th*tc
void ras(const float*P,const float*N,const float*T,const uint32_t*I,int nt,const uint8_t*tex,int tw,int th,int tc,int W,int H,float*Z,uint8_t*C,float*NN,float shadeK,const float*V){
 for(int t=0;t<nt;t++){uint32_t a=I[3*t],b=I[3*t+1],c=I[3*t+2];
  float ax=P[3*a],ay=P[3*a+1],bx=P[3*b],by=P[3*b+1],cx=P[3*c],cy=P[3*c+1];
  float ar=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(fabsf(ar)<1e-9f)continue;float ia=1.f/ar;
  int x0=(int)floorf(fminf(ax,fminf(bx,cx))-.5f),x1=(int)ceilf(fmaxf(ax,fmaxf(bx,cx))),y0=(int)floorf(fminf(ay,fminf(by,cy))-.5f),y1=(int)ceilf(fmaxf(ay,fmaxf(by,cy)));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=W)x1=W-1;if(y1>=H)y1=H-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;
   float w0=((bx-px)*(cy-py)-(cx-px)*(by-py))*ia,w1=((cx-px)*(ay-py)-(ax-px)*(cy-py))*ia,w2=1-w0-w1;
   if(w0<0||w1<0||w2<0)continue;float z=w0*P[3*a+2]+w1*P[3*b+2]+w2*P[3*c+2];int o=y*W+x;if(z<=Z[o])continue;
   float u=w0*T[2*a]+w1*T[2*b]+w2*T[2*c],v=w0*T[2*a+1]+w1*T[2*b+1]+w2*T[2*c+1];u-=floorf(u);v-=floorf(v);
   int tx=(int)(u*tw),ty=(int)(v*th);if(tx>=tw)tx=tw-1;if(ty>=th)ty=th-1;const uint8_t*q=tex+(ty*tw+tx)*tc;if(tc==4&&q[3]<110)continue;
   float vv=V?w0*V[a]+w1*V[b]+w2*V[c]:1.f;Z[o]=z;
   for(int k=0;k<3;k++){float cc=q[k]*vv;C[4*o+k]=cc>255?255:(uint8_t)cc;}C[4*o+3]=255;
   float nx=w0*N[3*a]+w1*N[3*b]+w2*N[3*c],ny=w0*N[3*a+1]+w1*N[3*b+1]+w2*N[3*c+1],nz=w0*N[3*a+2]+w1*N[3*b+2]+w2*N[3*c+2];if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
   NN[3*o]=nx;NN[3*o+1]=ny;NN[3*o+2]=nz;}}}
